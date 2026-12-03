import { kv } from "./db";
import { getKiosk } from "./kiosks";
import { seedProfile } from "./seed";
import type { FieldKey, Profile, Session, SessionView, Visit } from "./types";

const DAY = 60 * 60 * 24;
const PROFILE_TTL = 30 * DAY;
const SESSION_TTL = 60 * 15;

const kProfile = (t: string) => `profile:${t}`;
const kStation = (s: string) => `station:${s}`;
const kSession = (s: string) => `session:${s}`;
const kVisits = (t: string) => `visits:${t}`;

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function randomId(prefix: string, len = 12) {
  const chars = "abcdefghijkmnpqrstuvwxyz23456789";
  let out = "";
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  for (const b of bytes) out += chars[b % chars.length];
  return `${prefix}_${out}`;
}

export function validStation(s: unknown): s is string {
  return typeof s === "string" && /^[A-Z0-9]{4,8}$/.test(s);
}

// ---------------- Profiles ----------------

export async function createProfile(): Promise<Profile> {
  const profile = seedProfile(randomId("at"));
  await kv.set(kProfile(profile.token), profile, PROFILE_TTL);
  return profile;
}

export async function getProfile(token: string): Promise<Profile> {
  const p = await kv.get<Profile>(kProfile(token));
  if (!p) throw new ApiError(404, "Profile not found");
  return p;
}

const EDITABLE: (keyof Profile)[] = [
  "name",
  "preferredName",
  "dob",
  "phone",
  "address",
  "insurance",
  "dietary",
  "loyalty",
  "emergency",
  "prefs",
  "shareRules",
  "trustedStores",
];

export async function updateProfile(token: string, patch: Partial<Profile>): Promise<Profile> {
  const current = await getProfile(token);
  const next = { ...current } as Record<string, unknown>;
  for (const key of EDITABLE) {
    if (patch[key] !== undefined) {
      const val = patch[key];
      next[key] =
        val && typeof val === "object" && !Array.isArray(val)
          ? { ...(current[key] as object), ...(val as object) }
          : val;
    }
  }
  // trustedStores is replaced wholesale so stores can be removed
  if (patch.trustedStores !== undefined) next.trustedStores = patch.trustedStores;
  await kv.set(kProfile(token), next, PROFILE_TTL);
  return next as unknown as Profile;
}

export async function resetProfile(token: string): Promise<Profile> {
  const profile = seedProfile(token);
  await kv.set(kProfile(token), profile, PROFILE_TTL);
  await kv.del(kVisits(token));
  return profile;
}

// ---------------- Stations & sessions ----------------
// A "station" is the spot where a kiosk stands. The kiosk registers which store it is showing;
// a phone or card tap at that station starts a session with that kiosk.

export async function setStationKiosk(station: string, kioskId: string) {
  if (!getKiosk(kioskId)) throw new ApiError(400, "Unknown kiosk");
  const prev = await kv.get<{ kioskId: string }>(kStation(station));
  await kv.set(kStation(station), { kioskId, seenAt: Date.now() }, DAY);
  if (prev && prev.kioskId !== kioskId) await kv.del(kSession(station));
}

export async function tap(station: string, token: string, via: "phone" | "card"): Promise<SessionView> {
  const stationInfo = await kv.get<{ kioskId: string }>(kStation(station));
  if (!stationInfo) throw new ApiError(404, "No kiosk found. Open the kiosk screen first.");
  const kiosk = getKiosk(stationInfo.kioskId)!;
  const profile = await getProfile(token);

  const requested = kiosk.requests;
  let approved: FieldKey[] = [];
  let status: Session["status"] = "active";

  if (requested.length > 0) {
    const trusted = profile.trustedStores?.[kiosk.id];
    if (via === "card") {
      // No phone screen to ask on: use the sharing rules the user set up in advance.
      approved = requested.filter((f) => profile.shareRules[kiosk.type]?.includes(f));
    } else if (trusted) {
      approved = requested.filter((f) => trusted.includes(f));
    } else {
      status = "awaiting_approval";
    }
  }

  const now = Date.now();
  const session: Session = { station, kioskId: kiosk.id, token, via, status, requested, approved, startedAt: now, updatedAt: now };
  await kv.set(kSession(station), session, SESSION_TTL);
  return buildView(session, profile);
}

export async function approve(
  station: string,
  token: string,
  decision: "once" | "always" | "deny",
  fields: FieldKey[],
): Promise<SessionView> {
  const session = await kv.get<Session>(kSession(station));
  if (!session || session.token !== token) throw new ApiError(404, "No session waiting for you");
  const kiosk = getKiosk(session.kioskId)!;
  const allowed = decision === "deny" ? [] : session.requested.filter((f) => fields.includes(f));

  let profile = await getProfile(token);
  if (decision === "always") {
    profile = await updateProfile(token, { trustedStores: { ...profile.trustedStores, [kiosk.id]: allowed } });
  }

  const next: Session = { ...session, approved: allowed, status: "active", updatedAt: Date.now() };
  await kv.set(kSession(station), next, SESSION_TTL);
  return buildView(next, profile);
}

export async function getSessionView(station: string): Promise<SessionView | null> {
  const session = await kv.get<Session>(kSession(station));
  if (!session) return null;
  const profile = await kv.get<Profile>(kProfile(session.token));
  if (!profile) return null;
  return buildView(session, profile);
}

export async function completeSession(station: string, summary: string): Promise<Visit> {
  const session = await kv.get<Session>(kSession(station));
  if (!session || session.status !== "active") throw new ApiError(404, "No active session");
  const kiosk = getKiosk(session.kioskId)!;
  const visit: Visit = {
    id: randomId("v", 8),
    token: session.token,
    kioskId: kiosk.id,
    kioskName: kiosk.name,
    kioskType: kiosk.type,
    place: kiosk.place,
    via: session.via,
    time: Date.now(),
    fieldsShared: session.approved,
    summary: summary.slice(0, 200),
  };
  const visits = (await kv.get<Visit[]>(kVisits(session.token))) ?? [];
  await kv.set(kVisits(session.token), [visit, ...visits].slice(0, 50), PROFILE_TTL);
  // Keep the finished session briefly so the phone can show the confirmation, then it expires.
  await kv.set(kSession(station), { ...session, status: "done", summary: visit.summary, updatedAt: Date.now() }, 20);
  return visit;
}

export async function cancelSession(station: string) {
  const session = await kv.get<Session>(kSession(station));
  if (!session) return;
  await kv.set(kSession(station), { ...session, status: "cancelled", updatedAt: Date.now() }, 10);
}

export async function getVisits(token: string): Promise<Visit[]> {
  return (await kv.get<Visit[]>(kVisits(token))) ?? [];
}

// Only the fields the user approved ever leave the server.
function buildView(session: Session, profile: Profile): SessionView {
  const kiosk = getKiosk(session.kioskId)!;
  const shared: SessionView["shared"] = {};
  for (const f of session.approved) {
    if (f === "loyalty") shared.loyalty = profile.loyalty.find((l) => l.store === kiosk.id)?.number;
    else (shared as Record<string, unknown>)[f] = profile[f];
  }
  return {
    session,
    kiosk: { id: kiosk.id, name: kiosk.name, type: kiosk.type },
    prefs: profile.prefs,
    greetingName: profile.preferredName || profile.name.split(" ")[0],
    shared,
  };
}
