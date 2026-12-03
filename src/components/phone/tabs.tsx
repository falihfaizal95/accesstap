"use client";

import { useState } from "react";
import { FIELD_LABELS, getKiosk, KIOSK_TYPES } from "@/lib/kiosks";
import { formatDob, mask, speak, timeAgo } from "@/lib/client";
import type { FieldKey, Prefs, Profile, Visit } from "@/lib/types";
import { Button, Field, LargeTitle, NavBar, Row, Section, Segmented, Toggle, ToggleRow } from "./ios";
import { WalletCard } from "./WalletCard";

export const TEXT_SIZE_LABEL = { default: "Default", large: "Large", xlarge: "Extra large" } as const;
export const LANG_LABEL = { en: "English", es: "Español" } as const;

export function prefsSummary(p: Prefs): string[] {
  const out: string[] = [];
  if (p.voiceGuidance) out.push("Voice guidance");
  if (p.textSize !== "default") out.push(`${TEXT_SIZE_LABEL[p.textSize]} text`);
  if (p.highContrast) out.push("High contrast");
  if (p.captions) out.push("Captions");
  if (p.extraTime) out.push("Extra time");
  out.push(LANG_LABEL[p.language]);
  return out;
}

// ---------------------------------------------------------------- Wallet (home)

export function WalletTab({ profile, visits, onTap, onQuickTap, onEditSettings, onSeeActivity }: { profile: Profile; visits: Visit[]; onTap: () => void; onQuickTap: () => void; onEditSettings: () => void; onSeeActivity: () => void }) {
  return (
    <div className="pb-6">
      <LargeTitle title="AccessTap" subtitle={`Hi ${profile.preferredName}. Ready when you are.`} />
      <div className="px-5" onDoubleClick={onQuickTap}>
        <WalletCard name={profile.name} token={profile.token} />
      </div>

      <div className="px-5 pt-5">
        <button
          onClick={onTap}
          className="flex min-h-[64px] w-full items-center justify-center gap-3 rounded-[18px] bg-ios-blue text-[19px] font-semibold text-white shadow-[0_8px_20px_rgba(10,102,214,0.35)] active:scale-[0.99] active:bg-[#0858b8]"
        >
          <svg aria-hidden width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M8.5 16.5a6 6 0 0 0 0-9" />
            <path d="M12 19a10 10 0 0 0 0-14" />
            <path d="M15.5 21.5a13.5 13.5 0 0 0 0-19" />
          </svg>
          Tap to a kiosk
        </button>
        <p className="mt-2.5 px-1 text-center text-[14px] leading-5 text-ios-secondary">
          Hold the top of your phone near the kiosk&apos;s reader. Your AccessTap card works the same way: both load this profile.
        </p>
        <p className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-white px-3 py-2.5 text-[14px] leading-5">
          <span aria-hidden className="text-[18px]">⚡️</span>
          <span>
            <strong>Shortcut:</strong> double-click the side button, like Apple Pay, to bring up AccessTap from anywhere.
          </span>
        </p>
      </div>

      <div className="mt-6">
        <Section title="Every kiosk will use" footer="Settings are shared with every kiosk automatically. Personal details are only shared when you approve.">
          <div className="flex flex-wrap gap-2 px-4 py-3">
            {prefsSummary(profile.prefs).map((s) => (
              <span key={s} className="rounded-full bg-[#eeecff] px-3 py-1.5 text-[14px] font-medium text-brand">
                {s}
              </span>
            ))}
          </div>
          <Row label="Change accessibility settings" onClick={onEditSettings} chevron />
        </Section>

        <Section title="Recent">
          {visits.length === 0 ? (
            <p className="px-4 py-4 text-[15px] text-ios-secondary">No kiosk visits yet. Tap your phone at a kiosk to get started.</p>
          ) : (
            <>
              {visits.slice(0, 3).map((v) => (
                <VisitRow key={v.id} v={v} />
              ))}
              <Row label="See all activity" onClick={onSeeActivity} chevron />
            </>
          )}
        </Section>
      </div>
    </div>
  );
}

function VisitRow({ v }: { v: Visit }) {
  const kiosk = getKiosk(v.kioskId);
  const shared = v.fieldsShared.length ? v.fieldsShared.map((f) => FIELD_LABELS[f]).join(", ") : "Settings only";
  return (
    <div className="flex gap-3 px-4 py-3">
      <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[20px]" style={{ background: `${kiosk?.brand ?? "#888"}22` }}>
        {kiosk?.icon ?? "🏪"}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex justify-between gap-2">
          <p className="truncate text-[16px] font-semibold">{v.kioskName}</p>
          <p className="shrink-0 text-[13px] text-ios-secondary">{timeAgo(v.time)}</p>
        </div>
        <p className="text-[15px] leading-5">{v.summary}</p>
        <p className="mt-0.5 text-[13px] text-ios-secondary">
          {v.via === "card" ? "💳 Card" : "📱 Phone"} · Shared: {shared}
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Activity

export function ActivityTab({ visits }: { visits: Visit[] }) {
  return (
    <div className="pb-6">
      <LargeTitle title="Activity" subtitle="Every kiosk you used, and exactly what it received." />
      {visits.length === 0 ? (
        <div className="mx-8 mt-16 text-center text-ios-secondary">
          <p aria-hidden className="text-[44px]">🧾</p>
          <p className="mt-3 text-[17px]">Nothing here yet.</p>
          <p className="mt-1 text-[15px]">When you finish at a kiosk, it shows up here.</p>
        </div>
      ) : (
        <Section>
          {visits.map((v) => (
            <VisitRow key={v.id} v={v} />
          ))}
        </Section>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Profile

const ALLERGENS = ["peanuts", "dairy", "gluten", "shellfish", "eggs", "soy"];

export function ProfileTab({ profile, onSave }: { profile: Profile; onSave: (patch: Partial<Profile>, message: string) => Promise<void> }) {
  const [draft, setDraft] = useState(profile);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(profile);
  const freshmart = draft.loyalty.find((l) => l.store === "freshmart")?.number ?? "";

  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setDraft((d) => ({ ...d, [k]: v }));

  async function save() {
    setSaving(true);
    await onSave(
      {
        name: draft.name,
        preferredName: draft.preferredName,
        dob: draft.dob,
        phone: draft.phone,
        address: draft.address,
        insurance: draft.insurance,
        dietary: draft.dietary,
        loyalty: draft.loyalty,
        emergency: draft.emergency,
      },
      "Profile saved. Kiosks you approve will get the updated details.",
    );
    setSaving(false);
  }

  return (
    <div className="pb-28">
      <LargeTitle title="Profile" subtitle="Stored securely. Never shown to a kiosk unless you approve." />
      <Section title="About you">
        <Field label="Full name" value={draft.name} onChange={(v) => set("name", v)} />
        <Field label="Call me" value={draft.preferredName} onChange={(v) => set("preferredName", v)} />
        <Field label="Birthday" type="date" value={draft.dob} onChange={(v) => set("dob", v)} />
        <Field label="Phone" type="tel" value={draft.phone} onChange={(v) => set("phone", v)} />
        <Field label="Address" value={draft.address} onChange={(v) => set("address", v)} />
      </Section>
      <Section title="Insurance" footer="Kiosks show this masked on screen, like •••• 0937.">
        <Field label="Provider" value={draft.insurance.provider} onChange={(v) => set("insurance", { ...draft.insurance, provider: v })} />
        <Field label="Member ID" value={draft.insurance.memberId} onChange={(v) => set("insurance", { ...draft.insurance, memberId: v })} />
        <Field label="Group" value={draft.insurance.groupId} onChange={(v) => set("insurance", { ...draft.insurance, groupId: v })} />
      </Section>
      <Section title="Allergies & dietary needs" footer="Restaurant kiosks can warn you about items that contain these.">
        <div className="flex flex-wrap gap-2 px-4 py-3">
          {ALLERGENS.map((a) => {
            const on = draft.dietary.includes(a);
            return (
              <button
                key={a}
                aria-pressed={on}
                onClick={() => set("dietary", on ? draft.dietary.filter((x) => x !== a) : [...draft.dietary, a])}
                className={`min-h-10 rounded-full border px-4 text-[15px] capitalize ${on ? "border-ios-blue bg-ios-blue text-white" : "border-ios-sep bg-white"}`}
              >
                {on && <span aria-hidden>✓ </span>}
                {a}
              </button>
            );
          })}
        </div>
      </Section>
      <Section title="Store rewards">
        <Field
          label="FreshMart"
          value={freshmart}
          onChange={(v) => set("loyalty", [...draft.loyalty.filter((l) => l.store !== "freshmart"), { store: "freshmart", number: v }])}
        />
      </Section>
      <Section title="Emergency contact">
        <Field label="Name" value={draft.emergency.name} onChange={(v) => set("emergency", { ...draft.emergency, name: v })} />
        <Field label="Phone" type="tel" value={draft.emergency.phone} onChange={(v) => set("emergency", { ...draft.emergency, phone: v })} />
      </Section>
      <p className="mx-8 text-center text-[13px] text-ios-secondary">
        Birthday on file: {formatDob(draft.dob)} · Member ID {mask(draft.insurance.memberId)}
      </p>

      {dirty && <SaveBar saving={saving} onSave={save} onDiscard={() => setDraft(profile)} />}
    </div>
  );
}

function SaveBar({ saving, onSave, onDiscard }: { saving: boolean; onSave: () => void; onDiscard: () => void }) {
  return (
    <div className="animate-slide-up absolute inset-x-0 bottom-[83px] z-20 flex gap-3 border-t border-ios-sep/60 bg-ios-bg/95 px-4 py-3 backdrop-blur">
      <Button variant="secondary" onClick={onDiscard} className="flex-1">
        Discard
      </Button>
      <Button onClick={onSave} disabled={saving} className="flex-[2]">
        {saving ? "Saving…" : "Save changes"}
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------- Settings

type SettingsPage = "root" | "accessibility" | "sharing" | "demo";

export function SettingsTab({
  profile,
  station,
  initialPage = "root",
  onSave,
  onReset,
  onStation,
  onSignOut,
}: {
  profile: Profile;
  station: string;
  initialPage?: SettingsPage;
  onSave: (patch: Partial<Profile>, message: string) => Promise<void>;
  onReset: () => Promise<void>;
  onStation: (s: string) => void;
  onSignOut: () => void;
}) {
  const [page, setPage] = useState<SettingsPage>(initialPage);

  if (page === "accessibility") return <AccessibilityPage profile={profile} onBack={() => setPage("root")} onSave={onSave} />;
  if (page === "sharing") return <SharingPage profile={profile} onBack={() => setPage("root")} onSave={onSave} />;
  if (page === "demo") return <DemoPage station={station} onBack={() => setPage("root")} onReset={onReset} onStation={onStation} onSignOut={onSignOut} />;

  const trustedCount = Object.keys(profile.trustedStores ?? {}).length;
  return (
    <div className="pb-6">
      <LargeTitle title="Settings" />
      <Section>
        <Row icon="♿️" iconBg="#0a66d6" label="Accessibility" sublabel={prefsSummary(profile.prefs).slice(0, 3).join(" · ")} onClick={() => setPage("accessibility")} chevron />
        <Row icon="🔐" iconBg="#248a3d" label="Sharing & privacy" sublabel={trustedCount ? `${trustedCount} trusted store${trustedCount > 1 ? "s" : ""}` : "Ask me every time"} onClick={() => setPage("sharing")} chevron />
      </Section>
      <Section title="Your card">
        <Row icon="💳" iconBg="#3b2fc9" label="AccessTap card" detail={mask(profile.token)} />
        <Row icon="📱" iconBg="#8e8e93" label="Phone and card load the same profile" />
      </Section>
      <Section title="Prototype">
        <Row icon="🧪" iconBg="#ff9f0a" label="Demo tools" sublabel={`Kiosk station ${station}`} onClick={() => setPage("demo")} chevron />
      </Section>
    </div>
  );
}

function AccessibilityPage({ profile, onBack, onSave }: { profile: Profile; onBack: () => void; onSave: (patch: Partial<Profile>, message: string) => Promise<void> }) {
  const [p, setP] = useState<Prefs>(profile.prefs);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(p) !== JSON.stringify(profile.prefs);
  const set = <K extends keyof Prefs>(k: K, v: Prefs[K]) => setP((x) => ({ ...x, [k]: v }));
  const previewSize = { default: 17, large: 22, xlarge: 28 }[p.textSize];

  async function save() {
    setSaving(true);
    await onSave({ prefs: p }, "Settings saved. Every kiosk will use them the next time you tap.");
    setSaving(false);
  }

  return (
    <div className="pb-28">
      <NavBar title="Accessibility" onBack={onBack} backLabel="Settings" />
      <p className="mx-8 mt-2 mb-4 text-[15px] leading-5 text-ios-secondary">
        These settings switch on at any kiosk the moment you tap. They only last for your visit, so the next customer gets the normal screen.
      </p>

      <Section title="Preview">
        <div
          aria-hidden
          className={`m-3 rounded-xl border-2 p-4 transition-all ${p.highContrast ? "border-white bg-black text-white" : "border-transparent bg-[#f3f3f8]"}`}
          style={{ fontSize: previewSize }}
        >
          <p className="font-bold">{p.language === "es" ? "Hola, Robert" : "Hi, Robert"}</p>
          <p className={p.highContrast ? "text-[#ffd60a]" : "text-ios-blue"}>{p.language === "es" ? "Toque para continuar" : "Tap to continue"}</p>
          {p.captions && <p className="mt-2 text-[0.7em] opacity-80">🔊 “{p.language === "es" ? "Configuración aplicada" : "Settings applied"}”</p>}
        </div>
      </Section>

      <Section title="Hearing the screen">
        <ToggleRow icon="🔊" iconBg="#0a66d6" label="Voice guidance" sublabel="Kiosk reads every screen and button aloud" checked={p.voiceGuidance} onChange={(v) => set("voiceGuidance", v)} />
        <div className="px-4 py-3">
          <p className="mb-2 text-[15px]">Speaking speed</p>
          <Segmented
            label="Speaking speed"
            value={p.speechRate}
            onChange={(v) => set("speechRate", v)}
            options={[
              { value: 0.75, label: "Slower" },
              { value: 1, label: "Normal" },
              { value: 1.25, label: "Faster" },
            ]}
          />
          <Button
            variant="secondary"
            className="mt-3"
            onClick={() => speak(p.language === "es" ? "Hola Robert. Así sonará el quiosco." : "Hi Robert. This is how the kiosk will sound.", { rate: p.speechRate, lang: p.language })}
          >
            ▶︎ Play voice sample
          </Button>
        </div>
        <ToggleRow icon="💬" iconBg="#5e5ce6" label="Captions & visual alerts" sublabel="Show spoken words and sounds as text" checked={p.captions} onChange={(v) => set("captions", v)} />
      </Section>

      <Section title="Seeing the screen">
        <div className="px-4 py-3">
          <p className="mb-2 text-[15px]">Text size</p>
          <Segmented
            label="Text size"
            value={p.textSize}
            onChange={(v) => set("textSize", v)}
            options={[
              { value: "default", label: "Default" },
              { value: "large", label: "Large" },
              { value: "xlarge", label: "Extra large" },
            ]}
          />
        </div>
        <ToggleRow icon="◐" iconBg="#1c1c1e" label="High contrast" sublabel="Black background, bright text, thick outlines" checked={p.highContrast} onChange={(v) => set("highContrast", v)} />
      </Section>

      <Section title="Language & pace">
        <div className="px-4 py-3">
          <p className="mb-2 text-[15px]">Kiosk language</p>
          <Segmented
            label="Kiosk language"
            value={p.language}
            onChange={(v) => set("language", v)}
            options={[
              { value: "en", label: "English" },
              { value: "es", label: "Español" },
            ]}
          />
        </div>
        <ToggleRow icon="⏱" iconBg="#ff9f0a" label="Extra time" sublabel="Kiosk waits longer before timing out" checked={p.extraTime} onChange={(v) => set("extraTime", v)} />
        <ToggleRow icon="📳" iconBg="#ff375f" label="Vibrate on confirmations" sublabel="Your phone buzzes after each completed step" checked={p.haptics} onChange={(v) => set("haptics", v)} />
      </Section>

      {dirty && <SaveBar saving={saving} onSave={save} onDiscard={() => setP(profile.prefs)} />}
    </div>
  );
}

const TYPE_FIELDS: Record<string, FieldKey[]> = {
  restaurant: ["name", "dietary", "phone"],
  grocery: ["loyalty", "name", "phone"],
  clinic: ["name", "dob", "insurance", "phone", "address", "emergency"],
  bank: ["name", "phone"],
};

function SharingPage({ profile, onBack, onSave }: { profile: Profile; onBack: () => void; onSave: (patch: Partial<Profile>, message: string) => Promise<void> }) {
  const [rules, setRules] = useState(profile.shareRules);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(rules) !== JSON.stringify(profile.shareRules);
  const trusted = Object.entries(profile.trustedStores ?? {});

  async function save() {
    setSaving(true);
    await onSave({ shareRules: rules }, "Sharing rules saved.");
    setSaving(false);
  }

  return (
    <div className="pb-28">
      <NavBar title="Sharing & privacy" onBack={onBack} backLabel="Settings" />
      <p className="mx-8 mt-2 mb-4 text-[15px] leading-5 text-ios-secondary">
        When you tap your phone, it asks before sharing anything. When you tap your physical card, there&apos;s no screen to ask on, so kiosks get only what you allow below.
      </p>
      {KIOSK_TYPES.map((t) => (
        <Section key={t.type} title={`${t.icon}  ${t.label}`}>
          {TYPE_FIELDS[t.type].map((f) => {
            const on = rules[t.type].includes(f);
            return (
              <Row
                key={f}
                label={FIELD_LABELS[f]}
                right={
                  <Toggle
                    label={`Share ${FIELD_LABELS[f]} with ${t.label}`}
                    checked={on}
                    onChange={(v) => setRules({ ...rules, [t.type]: v ? [...rules[t.type], f] : rules[t.type].filter((x) => x !== f) })}
                  />
                }
              />
            );
          })}
        </Section>
      ))}
      <Section title="Trusted stores" footer="Stores you chose “Always allow” for. They skip the question on your phone.">
        {trusted.length === 0 ? (
          <p className="px-4 py-3 text-[15px] text-ios-secondary">None yet.</p>
        ) : (
          trusted.map(([id, fields]) => {
            const k = getKiosk(id);
            return (
              <Row
                key={id}
                icon={k?.icon}
                iconBg="#f2f2f7"
                label={k?.name ?? id}
                sublabel={fields.map((f) => FIELD_LABELS[f]).join(", ") || "Settings only"}
                right={
                  <button
                    className="min-h-10 px-2 text-[15px] text-ios-red"
                    onClick={() => {
                      const next = { ...profile.trustedStores };
                      delete next[id];
                      onSave({ trustedStores: next }, `${k?.name ?? "Store"} will ask you again next time.`);
                    }}
                  >
                    Remove
                  </button>
                }
              />
            );
          })
        )}
      </Section>
      {dirty && <SaveBar saving={saving} onSave={save} onDiscard={() => setRules(profile.shareRules)} />}
    </div>
  );
}

function DemoPage({ station, onBack, onReset, onStation, onSignOut }: { station: string; onBack: () => void; onReset: () => Promise<void>; onStation: (s: string) => void; onSignOut: () => void }) {
  const [code, setCode] = useState(station);
  return (
    <div className="pb-10">
      <NavBar title="Demo tools" onBack={onBack} backLabel="Settings" />
      <Section
        title="Kiosk station"
        footer="Real kiosks would be found by NFC. In this prototype, a phone and a kiosk screen are linked by this code. To use a separate device as the kiosk, open /kiosk there and type its code here."
      >
        <Field label="Station code" value={code} onChange={(v) => setCode(v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8))} />
        <Row label="Connect to this station" onClick={() => onStation(code)} chevron />
      </Section>
      <Section title="Data">
        <Row label="Reset demo profile and activity" onClick={onReset} />
        <Row label="Start over (show onboarding)" onClick={onSignOut} />
      </Section>
    </div>
  );
}
