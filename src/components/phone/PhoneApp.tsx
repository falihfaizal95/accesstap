"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, buzz, chime, getStation, getToken, setStation, setToken, speak } from "@/lib/client";
import { FIELD_LABELS, getKiosk } from "@/lib/kiosks";
import type { FieldKey, Profile, SessionView, Visit } from "@/lib/types";
import { Banner, Button, Sheet, Toast } from "./ios";
import { WalletCard } from "./WalletCard";
import { Onboarding } from "./Onboarding";
import { ActivityTab, ProfileTab, SettingsTab, WalletTab, prefsSummary } from "./tabs";

type Tab = "wallet" | "activity" | "profile" | "settings";
type TapState = "idle" | "auth" | "searching" | "connected" | "error";

export function PhoneApp() {
  const [ready, setReady] = useState(false);
  const [token, setTok] = useState<string | null>(null);
  const [station, setSt] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [tab, setTab] = useState<Tab>("wallet");
  const [settingsKey, setSettingsKey] = useState(0);
  const [settingsStart, setSettingsStart] = useState<"root" | "accessibility">("root");

  const [tapState, setTapState] = useState<TapState>("idle");
  const [quick, setQuick] = useState(false); // opened with the side-button double-click, like Apple Pay
  const [tapError, setTapError] = useState("");
  const [request, setRequest] = useState<SessionView | null>(null);
  const [done, setDone] = useState<SessionView | null>(null);
  const [banner, setBanner] = useState<{ icon: string; title: string; body: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const seen = useRef(new Set<string>());

  const haptic = useCallback((p: number | number[] = 30) => {
    if (profile?.prefs.haptics !== false) buzz(p);
  }, [profile?.prefs.haptics]);

  // ---- identity ----
  useEffect(() => {
    const sync = () => {
      setTok(getToken());
      setSt(getStation());
    };
    sync();
    setReady(true);
    window.addEventListener("accesstap-identity", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("accesstap-identity", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const refresh = useCallback(async () => {
    if (!token) return;
    try {
      const [p, v] = await Promise.all([api.getProfile(token), api.visits(token)]);
      setProfile(p);
      setVisits(v);
    } catch {
      // profile expired or deleted: start onboarding again
      setToken(null);
    }
  }, [token]);

  useEffect(() => {
    if (token) refresh();
    else setProfile(null);
  }, [token, refresh]);

  // ---- side button double-click (like Apple Pay) opens the AccessTap pass from anywhere ----
  const startTapRef = useRef(startTap);
  useEffect(() => {
    startTapRef.current = startTap;
  });
  useEffect(() => {
    const h = () => {
      if (tapStateRef.current === "idle") startTapRef.current({ quick: true });
    };
    window.addEventListener("accesstap-side-double", h);
    return () => window.removeEventListener("accesstap-side-double", h);
  }, []);
  const tapStateRef = useRef(tapState);
  useEffect(() => {
    tapStateRef.current = tapState;
  }, [tapState]);

  // ---- watch the kiosk session (share requests, confirmations, card use) ----
  useEffect(() => {
    if (!token || !station) return;
    let stop = false;
    const tick = async () => {
      if (stop || document.hidden) return;
      try {
        const { view } = await api.session(station);
        if (!view || view.session.token !== token) return;
        const s = view.session;
        const key = `${s.startedAt}:${s.status}`;
        if (seen.current.has(key)) return;
        seen.current.add(key);
        const kiosk = getKiosk(s.kioskId);

        if (s.status === "awaiting_approval") {
          setTapState("idle");
          setRequest(view);
          chime("tap");
          buzz([20, 60, 20]);
        } else if (s.status === "active" && s.via === "card") {
          setBanner({ icon: "💳", title: "AccessTap card used", body: `Your card was tapped at ${kiosk?.name}. Your settings are on.` });
        } else if (s.status === "done") {
          setRequest(null);
          setDone(view);
          chime("ok");
          buzz([40, 80, 40]);
          refresh();
        } else if (s.status === "cancelled") {
          setRequest(null);
        }
      } catch {
        /* offline for a moment; try again next tick */
      }
    };
    const id = setInterval(tick, 1000);
    tick();
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, [token, station, refresh]);

  // ---- actions ----
  async function startTap(opts: { quick?: boolean } = {}) {
    if (!token || !profile) return;
    setTapError("");
    if (opts.quick) {
      // Side button double-clicked: show the pass over everything, confirm with Face ID, then hold near the reader.
      setQuick(true);
      setTapState("auth");
      haptic([20, 40, 20]);
      if (profile.prefs.voiceGuidance) speak("AccessTap card. Confirming with Face ID. Then hold near the reader.", { rate: profile.prefs.speechRate });
      await new Promise((r) => setTimeout(r, 1100));
    }
    setTapState("searching");
    haptic(15);
    await new Promise((r) => setTimeout(r, 1400)); // phone held near the reader
    try {
      const view = await api.tap(station, token, "phone");
      seen.current.add(`${view.session.startedAt}:active`);
      setTapState("connected");
      chime("ok");
      haptic([30, 50, 30]);
      if (view.session.status === "awaiting_approval") {
        seen.current.add(`${view.session.startedAt}:awaiting_approval`);
        setTimeout(() => {
          setTapState("idle");
          setQuick(false);
          setRequest(view);
        }, 900);
      } else {
        setTimeout(() => {
          setTapState("idle");
          setQuick(false);
        }, 1800);
      }
    } catch (e) {
      setTapState("error");
      setTapError(e instanceof Error ? e.message : "Couldn't reach the kiosk");
    }
  }

  async function answer(decision: "once" | "always" | "deny", fields: FieldKey[]) {
    if (!request || !token) return;
    const name = request.kiosk.name;
    setRequest(null);
    try {
      await api.approve(station, token, decision, fields);
      haptic(30);
      setToast(decision === "deny" ? `Nothing shared. ${name} is using your settings only.` : `Shared with ${name}. Continue on the kiosk.`);
      if (decision === "always") refresh();
    } catch (e) {
      setToast(e instanceof Error ? e.message : "Couldn't send your answer");
    }
  }

  async function save(patch: Partial<Profile>, message: string) {
    if (!token) return;
    const p = await api.updateProfile(token, patch);
    setProfile(p);
    haptic(30);
    setToast(message);
  }

  async function createProfile() {
    const p = await api.createProfile();
    setProfile(p);
    return p;
  }

  if (!ready) return <div className="h-full bg-ios-bg" />;

  if (!token || !profile) {
    return (
      <Onboarding
        onCreate={createProfile}
        onFinish={() => {
          if (profile) setToken(profile.token);
          setTab("wallet");
        }}
      />
    );
  }

  return (
    <div className="relative flex h-full flex-col bg-ios-bg">
      <main className="no-scrollbar flex-1 overflow-y-auto pt-12">
        {tab === "wallet" && (
          <WalletTab
            profile={profile}
            visits={visits}
            onTap={() => startTap()}
            onQuickTap={() => startTap({ quick: true })}
            onSeeActivity={() => setTab("activity")}
            onEditSettings={() => {
              setSettingsStart("accessibility");
              setSettingsKey((k) => k + 1);
              setTab("settings");
            }}
          />
        )}
        {tab === "activity" && <ActivityTab visits={visits} />}
        {tab === "profile" && <ProfileTab key={profile.token + JSON.stringify(profile).length} profile={profile} onSave={save} />}
        {tab === "settings" && (
          <SettingsTab
            key={settingsKey}
            initialPage={settingsStart}
            profile={profile}
            station={station}
            onSave={save}
            onReset={async () => {
              const p = await api.resetProfile(profile.token);
              setProfile(p);
              setVisits([]);
              setToast("Demo profile and activity reset.");
            }}
            onStation={(s) => {
              setStation(s);
              setToast(`Connected to kiosk station ${s}.`);
            }}
            onSignOut={() => setToken(null)}
          />
        )}
      </main>

      <TabBar
        tab={tab}
        onChange={(t) => {
          if (t === "settings") {
            setSettingsStart("root");
            setSettingsKey((k) => k + 1);
          }
          setTab(t);
        }}
      />

      {/* Tap to kiosk */}
      <Sheet open={!quick && tapState !== "idle"} title="Tap to kiosk" onClose={() => setTapState("idle")}>
        <TapPanel state={tapState} error={tapError} profile={profile} onRetry={() => startTap()} onClose={() => setTapState("idle")} />
      </Sheet>
      {quick && tapState !== "idle" && (
        <QuickPass
          state={tapState}
          error={tapError}
          profile={profile}
          onRetry={() => startTap({ quick: true })}
          onClose={() => {
            setTapState("idle");
            setQuick(false);
          }}
        />
      )}

      {/* Kiosk asks for personal details */}
      <Sheet open={!!request} title="Share request">
        {request && <ShareRequest view={request} defaults={profile.shareRules[request.kiosk.type] ?? []} onAnswer={answer} />}
      </Sheet>

      {/* Kiosk finished */}
      <Sheet open={!!done} title="Visit complete" onClose={() => setDone(null)}>
        {done && <DonePanel view={done} onClose={() => setDone(null)} />}
      </Sheet>

      {banner && <Banner {...banner} onClose={() => setBanner(null)} />}
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}

function TabBar({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  const items: { id: Tab; label: string; icon: string }[] = [
    { id: "wallet", label: "Wallet", icon: "💳" },
    { id: "activity", label: "Activity", icon: "🧾" },
    { id: "profile", label: "Profile", icon: "👤" },
    { id: "settings", label: "Settings", icon: "⚙️" },
  ];
  return (
    <nav aria-label="Main" className="z-30 flex h-[83px] shrink-0 border-t border-ios-sep/70 bg-[#f9f9fb]/95 pb-6 backdrop-blur">
      {items.map((it) => (
        <button
          key={it.id}
          onClick={() => onChange(it.id)}
          aria-current={tab === it.id ? "page" : undefined}
          className={`flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${tab === it.id ? "text-ios-blue" : "text-[#8e8e93]"}`}
        >
          <span aria-hidden className={`text-[22px] leading-none ${tab === it.id ? "" : "opacity-60 grayscale"}`}>
            {it.icon}
          </span>
          {it.label}
        </button>
      ))}
    </nav>
  );
}

function TapPanel({ state, error, profile, onRetry, onClose }: { state: TapState; error: string; profile: Profile; onRetry: () => void; onClose: () => void }) {
  return (
    <div className="flex flex-col items-center px-6 pt-4 pb-2 text-center">
      <div className="relative my-6 grid h-40 w-40 place-items-center" aria-hidden>
        {state === "searching" && (
          <>
            <span className="animate-ripple absolute inset-0 rounded-full bg-ios-blue/25" />
            <span className="animate-ripple-delay absolute inset-0 rounded-full bg-ios-blue/25" />
          </>
        )}
        <span
          className={`relative grid h-28 w-28 place-items-center rounded-full text-[48px] text-white shadow-lg transition-colors ${
            state === "connected" ? "animate-pop bg-ios-green" : state === "error" ? "bg-ios-red" : "bg-ios-blue"
          }`}
        >
          {state === "connected" ? "✓" : state === "error" ? "!" : "📶"}
        </span>
      </div>
      <div role="status" aria-live="assertive">
        {state === "searching" && (
          <>
            <h2 className="text-[24px] font-bold">Hold near the reader</h2>
            <p className="mt-2 text-[17px] text-ios-secondary">Keep the top of your phone close to the kiosk&apos;s tap symbol.</p>
          </>
        )}
        {state === "connected" && (
          <>
            <h2 className="text-[24px] font-bold">Connected</h2>
            <p className="mt-2 text-[17px] text-ios-secondary">The kiosk is switching to your settings: {prefsSummary(profile.prefs).slice(0, 3).join(", ").toLowerCase()}.</p>
          </>
        )}
        {state === "error" && (
          <>
            <h2 className="text-[24px] font-bold">Couldn&apos;t connect</h2>
            <p className="mt-2 text-[17px] text-ios-secondary">{error}</p>
          </>
        )}
      </div>
      <div className="mt-6 w-full space-y-2">
        {state === "error" && <Button onClick={onRetry}>Try again</Button>}
        <Button variant="secondary" onClick={onClose}>
          {state === "connected" ? "Done" : "Cancel"}
        </Button>
      </div>
    </div>
  );
}

function ShareRequest({ view, defaults, onAnswer }: { view: SessionView; defaults: FieldKey[]; onAnswer: (d: "once" | "always" | "deny", f: FieldKey[]) => void }) {
  const kiosk = getKiosk(view.kiosk.id)!;
  const [selected, setSelected] = useState<FieldKey[]>(view.session.requested.filter((f) => defaults.includes(f)));
  return (
    <div className="px-5 pt-3">
      <div className="flex flex-col items-center text-center">
        <span aria-hidden className="grid h-16 w-16 place-items-center rounded-2xl text-[34px]" style={{ background: `${kiosk.brand}22` }}>
          {kiosk.icon}
        </span>
        <h2 className="mt-3 text-[22px] leading-tight font-bold">{kiosk.name} is asking for</h2>
        <p className="mt-1 text-[15px] text-ios-secondary">{kiosk.place}</p>
      </div>
      <div className="mt-5 divide-y divide-ios-sep/70 overflow-hidden rounded-xl bg-white">
        {view.session.requested.map((f) => {
          const on = selected.includes(f);
          return (
            <button
              key={f}
              role="checkbox"
              aria-checked={on}
              onClick={() => setSelected(on ? selected.filter((x) => x !== f) : [...selected, f])}
              className="flex w-full items-center gap-3 px-4 py-3 text-left"
            >
              <span aria-hidden className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 text-[14px] ${on ? "border-ios-blue bg-ios-blue text-white" : "border-[#c7c7cc]"}`}>
                {on && "✓"}
              </span>
              <span className="flex-1">
                <span className="block text-[17px] font-medium">{FIELD_LABELS[f]}</span>
                <span className="block text-[14px] leading-[18px] text-ios-secondary">{kiosk.reasons[f]}</span>
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-3 px-1 text-[14px] leading-5 text-ios-secondary">
        Your accessibility settings are already on. Only the checked details will be sent, and only for this visit.
      </p>
      <div className="mt-5 space-y-2">
        <Button onClick={() => onAnswer("once", selected)} disabled={selected.length === 0}>
          Share {selected.length === view.session.requested.length ? "" : `${selected.length} `}this time
        </Button>
        <Button variant="secondary" onClick={() => onAnswer("always", selected)} disabled={selected.length === 0}>
          Always allow for {kiosk.name}
        </Button>
        <Button variant="plain" onClick={() => onAnswer("deny", [])}>
          Don&apos;t share. Use settings only
        </Button>
      </div>
    </div>
  );
}

function DonePanel({ view, onClose }: { view: SessionView; onClose: () => void }) {
  const kiosk = getKiosk(view.kiosk.id)!;
  return (
    <div className="flex flex-col items-center px-6 pt-4 text-center">
      <span aria-hidden className="animate-pop mt-4 grid h-24 w-24 place-items-center rounded-full bg-ios-green text-[44px] text-white">
        ✓
      </span>
      <h2 className="mt-5 text-[24px] font-bold" role="status">
        All done at {kiosk.name}
      </h2>
      <p className="mt-2 text-[18px] leading-[25px]">{view.session.summary}</p>
      <p className="mt-3 text-[14px] text-ios-secondary">
        Shared: {view.session.approved.length ? view.session.approved.map((f) => FIELD_LABELS[f]).join(", ") : "settings only"}. The kiosk has gone back to normal for the next customer.
      </p>
      <Button className="mt-6" onClick={onClose}>
        Done
      </Button>
    </div>
  );
}

/** Full-screen pass, like double-clicking the side button for Apple Pay. */
function QuickPass({ state, error, profile, onRetry, onClose }: { state: TapState; error: string; profile: Profile; onRetry: () => void; onClose: () => void }) {
  const title = { auth: "Confirming with Face ID", searching: "Hold Near Reader", connected: "Done", error: "Couldn't connect", idle: "" }[state];
  return (
    <div role="dialog" aria-modal="true" aria-label="AccessTap pass" className="animate-fade-in absolute inset-0 z-[55] flex flex-col bg-black px-5 pt-16 pb-10 text-white">
      <div className="flex items-center justify-between">
        <button onClick={onClose} className="min-h-11 text-[17px] text-[#0a84ff]">
          Cancel
        </button>
        <span className="text-[15px] text-white/60">AccessTap</span>
        <span className="w-14" />
      </div>
      <div className="animate-slide-up mt-6">
        <WalletCard name={profile.name} token={profile.token} />
      </div>
      <div className="flex flex-1 flex-col items-center justify-center text-center" role="status" aria-live="assertive">
        <div className="relative grid h-28 w-28 place-items-center" aria-hidden>
          {state === "searching" && (
            <>
              <span className="animate-ripple absolute inset-0 rounded-full bg-[#0a84ff]/30" />
              <span className="animate-ripple-delay absolute inset-0 rounded-full bg-[#0a84ff]/30" />
            </>
          )}
          {state === "auth" && (
            <svg width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="#0a84ff" strokeWidth="1.6" strokeLinecap="round" className="animate-pulse">
              <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" />
              <path d="M9 9v1M15 9v1M12 9v4h-1M9.5 15.5a3.5 3.5 0 0 0 5 0" />
            </svg>
          )}
          {state === "searching" && (
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#0a84ff" strokeWidth="2" strokeLinecap="round" className="relative">
              <path d="M8.5 16.5a6 6 0 0 0 0-9" />
              <path d="M12 19a10 10 0 0 0 0-14" />
              <path d="M15.5 21.5a13.5 13.5 0 0 0 0-19" />
            </svg>
          )}
          {state === "connected" && <span className="animate-pop grid h-24 w-24 place-items-center rounded-full bg-[#30d158] text-[48px]">✓</span>}
          {state === "error" && <span className="grid h-24 w-24 place-items-center rounded-full bg-[#ff453a] text-[48px]">!</span>}
        </div>
        <h2 className="mt-5 text-[26px] font-semibold">{title}</h2>
        <p className="mt-2 max-w-[300px] text-[16px] text-white/70">
          {state === "auth" && "Double-click detected. Checking it's you."}
          {state === "searching" && "Hold the top of your iPhone near the kiosk's reader."}
          {state === "connected" && "The kiosk is switching to your settings."}
          {state === "error" && error}
        </p>
        {state === "error" && (
          <button onClick={onRetry} className="mt-5 min-h-12 rounded-full bg-[#0a84ff] px-6 text-[17px] font-semibold">
            Try again
          </button>
        )}
      </div>
    </div>
  );
}
