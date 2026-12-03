"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, chime, getToken, speak, stopSpeaking } from "@/lib/client";
import { FIELD_LABELS, FIELD_LABELS_ES, getKiosk } from "@/lib/kiosks";
import type { Prefs, SessionView } from "@/lib/types";
import { KButton, KModal, type TaskCtx } from "./ui";
import { RestaurantTask } from "./tasks/Restaurant";
import { GroceryTask } from "./tasks/Grocery";
import { ClinicTask } from "./tasks/Clinic";
import { BankTask } from "./tasks/Bank";

const DEFAULT_PREFS: Prefs = {
  voiceGuidance: false,
  speechRate: 1,
  textSize: "default",
  highContrast: false,
  language: "en",
  extraTime: false,
  captions: false,
  haptics: false,
};

const ZOOM = { default: 1, large: 1.2, xlarge: 1.4 } as const;

type Phase = "idle" | "loading" | "ready" | "task" | "done";

export function Kiosk({ kioskId, station }: { kioskId: string; station: string }) {
  const kiosk = getKiosk(kioskId)!;
  const [phase, setPhase] = useState<Phase>("idle");
  const [view, setView] = useState<SessionView | null>(null);
  const [manual, setManual] = useState(false);
  const [doneMsg, setDoneMsg] = useState("");
  const [caption, setCaption] = useState("");
  const [notice, setNotice] = useState("");
  const [help, setHelp] = useState(false);
  const [idleWarn, setIdleWarn] = useState<number | null>(null);
  const [taskKey, setTaskKey] = useState(0);

  const sessionStart = useRef<number | null>(null);
  const phaseRef = useRef(phase);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  const lastActivity = useRef(0);

  const inSession = phase !== "idle" && !manual && view !== null;
  const prefs = inSession ? view!.prefs : DEFAULT_PREFS;
  const lang = prefs.language;
  const tr = useCallback((en: string, es: string) => (lang === "es" ? es : en), [lang]);
  const fieldList = (fs: (keyof typeof FIELD_LABELS)[], lower = false) =>
    fs.map((f) => (lang === "es" ? FIELD_LABELS_ES[f] : FIELD_LABELS[f])).map((x) => (lower ? x.toLowerCase() : x)).join(lower ? (lang === "es" ? " y " : " and ") : ", ");

  const say = useCallback(
    (text: string) => {
      if (prefs.captions) setCaption(`🔊 ${text}`);
      if (prefs.voiceGuidance) speak(text, { rate: prefs.speechRate, lang: prefs.language });
    },
    [prefs.captions, prefs.voiceGuidance, prefs.speechRate, prefs.language],
  );
  const sound = useCallback(
    (kind: "ok" | "tap" | "alert" = "ok") => {
      chime(kind);
      if (prefs.captions && kind !== "tap") setCaption((c) => (kind === "alert" ? "🔔 Alert sound" : c));
    },
    [prefs.captions],
  );

  const reset = useCallback(() => {
    stopSpeaking();
    sessionStart.current = null;
    setPhase("idle");
    setView(null);
    setManual(false);
    setDoneMsg("");
    setCaption("");
    setHelp(false);
    setIdleWarn(null);
    setTaskKey((k) => k + 1);
  }, []);

  // Tell the server which store this station's kiosk is showing.
  useEffect(() => {
    reset();
    api.setStationKiosk(station, kioskId).catch(() => setNotice("Can't reach the AccessTap service."));
  }, [station, kioskId, reset]);

  // Watch for taps and approvals.
  useEffect(() => {
    let stop = false;
    const tick = async () => {
      if (stop || document.hidden) return;
      try {
        const { view: v } = await api.session(station);
        if (stop) return;
        const live = v && (v.session.status === "active" || v.session.status === "awaiting_approval");
        if (live && v.kiosk.id === kioskId) {
          if (v.session.startedAt !== sessionStart.current) {
            // New tap: switch to this person's settings.
            sessionStart.current = v.session.startedAt;
            stopSpeaking();
            setManual(false);
            setView(v);
            setTaskKey((k) => k + 1);
            setPhase("loading");
            chime("ok");
            lastActivity.current = Date.now();
            setTimeout(() => {
              if (sessionStart.current === v.session.startedAt) setPhase("ready");
            }, 1600);
          } else {
            setView(v); // approval may have arrived
          }
        } else if (sessionStart.current && (!v || v.session.status === "cancelled") && phaseRef.current !== "done") {
          reset();
        }
      } catch {
        /* keep trying */
      }
    };
    const id = setInterval(tick, 900);
    tick();
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, [station, kioskId, reset]);

  // Greet when settings are applied, and again when the phone answers the share request.
  const status = view?.session.status;
  useEffect(() => {
    if (phase !== "ready" || !view) return;
    if (status === "awaiting_approval") {
      const fields = fieldList(view.session.requested, true);
      say(
        tr(
          `Hi ${view.greetingName}. Your settings are on. ${kiosk.name} is asking for your ${fields}. Please check your phone to allow or decline.`,
          `Hola ${view.greetingName}. Su configuración está activa. ${kiosk.name} solicita sus datos. Revise su teléfono para permitir o rechazar.`,
        ),
      );
    } else {
      const sharedTxt = view.session.approved.length
        ? tr(`Thanks, you shared your ${fieldList(view.session.approved, true)}. `, "Gracias por compartir sus datos. ")
        : "";
      say(
        tr(
          `Hi ${view.greetingName}. Your settings are on. ${sharedTxt}Tap the big button at the bottom of the screen to start.`,
          `Hola ${view.greetingName}. Su configuración está activa. ${sharedTxt}Toque el botón grande para empezar.`,
        ),
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, status]);

  useEffect(() => {
    if (phase === "loading") setCaption(prefs.captions ? "🔔 Tap sound · Loading your settings" : "");
  }, [phase, prefs.captions]);

  // Inactivity: ask "Still there?" before resetting. Extra time gives much longer.
  useEffect(() => {
    if (phase === "idle") return;
    lastActivity.current = Date.now();
    const limit = (prefs.extraTime ? 240 : 75) * 1000;
    const id = setInterval(() => {
      if (phaseRef.current === "done") return;
      const idleFor = Date.now() - lastActivity.current;
      if (idleFor > limit + 20000) {
        if (!manual) api.cancel(station).catch(() => {});
        reset();
      } else if (idleFor > limit) {
        setIdleWarn(Math.ceil((limit + 20000 - idleFor) / 1000));
      }
    }, 1000);
    return () => clearInterval(id);
  }, [phase, prefs.extraTime, manual, station, reset]);

  const touch = () => {
    lastActivity.current = Date.now();
    if (idleWarn !== null) setIdleWarn(null);
  };

  function cancel() {
    if (inSession) api.cancel(station).catch(() => {});
    reset();
  }

  async function cardTap() {
    const token = getToken();
    if (!token) {
      setNotice("No AccessTap card in this demo yet. Set up the phone app first.");
      setTimeout(() => setNotice(""), 4000);
      return;
    }
    try {
      await api.tap(station, token, "card");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Card could not be read");
    }
  }

  const finish = useCallback(
    (summary: string, message: string) => {
      setDoneMsg(message);
      setPhase("done");
      chime("ok");
      if (!manual) api.complete(station, summary).catch(() => {});
    },
    [manual, station],
  );

  useEffect(() => {
    if (phase !== "done") return;
    say(`${doneMsg} ${tr("Thank you. Have a great day!", "Gracias. ¡Que tenga un buen día!")}`);
    const id = setTimeout(reset, (prefs.extraTime ? 22 : 12) * 1000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const ctx: TaskCtx = useMemo(
    () => ({
      kiosk,
      prefs,
      lang,
      shared: inSession ? view!.shared : {},
      greetingName: inSession ? view!.greetingName : null,
      tr,
      say,
      sound,
      finish,
      cancel,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kiosk, prefs, lang, view, inSession, tr, say, sound, finish],
  );

  const appliedList = [
    prefs.voiceGuidance && { icon: "🔊", text: tr("Voice guidance", "Guía por voz") },
    prefs.textSize !== "default" && { icon: "🔠", text: prefs.textSize === "xlarge" ? tr("Extra large text", "Texto extra grande") : tr("Large text", "Texto grande") },
    prefs.highContrast && { icon: "◐", text: tr("High contrast", "Alto contraste") },
    prefs.captions && { icon: "💬", text: tr("Captions", "Subtítulos") },
    prefs.extraTime && { icon: "⏱", text: tr("Extra time", "Tiempo extra") },
    { icon: "🌐", text: lang === "es" ? "Español" : "English" },
  ].filter(Boolean) as { icon: string; text: string }[];

  const startLabel = {
    restaurant: tr("Start my order", "Empezar mi pedido"),
    grocery: tr("Start scanning", "Empezar a escanear"),
    clinic: tr("Check in for my appointment", "Registrarme para mi cita"),
    bank: tr("Start", "Empezar"),
  }[kiosk.type];

  return (
    <div
      className="kiosk-theme relative h-full w-full overflow-hidden bg-(--k-bg) text-(--k-fg)"
      data-contrast={prefs.highContrast ? "high" : "normal"}
      style={{ ["--brand" as string]: kiosk.brand }}
      onPointerDown={touch}
      onKeyDown={touch}
      lang={lang}
    >
      <div className="flex h-full flex-col" style={{ zoom: ZOOM[prefs.textSize] }}>
        {/* Store header */}
        <header className="flex shrink-0 items-center gap-4 border-b-(length:--k-border-w) border-(--k-border) px-8 py-4" style={{ background: prefs.highContrast ? undefined : kiosk.brand, color: prefs.highContrast ? undefined : "#fff" }}>
          <span aria-hidden className="text-[36px] leading-none">
            {kiosk.icon}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[26px] leading-tight font-bold">{kiosk.name}</p>
            <p className={`text-[16px] opacity-85 ${prefs.textSize !== "default" ? "hidden" : ""}`}>{tr(kiosk.tagline, { restaurant: "Pida aquí", grocery: "Autopago", clinic: "Registro de pacientes", bank: "Cajero automático" }[kiosk.type])}</p>
          </div>
          {inSession && (
            <span className="flex shrink-0 items-center gap-2 rounded-full bg-black/25 px-4 py-2 text-[17px] font-semibold whitespace-nowrap">
              <span aria-hidden>♿</span> {prefs.textSize === "default" ? "AccessTap · " : ""}{view!.greetingName}
            </span>
          )}
          {phase !== "idle" && (
            <>
              <button onClick={() => setHelp(true)} className="min-h-12 shrink-0 rounded-full border-2 border-current px-5 text-[18px] font-bold whitespace-nowrap">
                ? {tr("Help", "Ayuda")}
              </button>
              <button onClick={cancel} className="min-h-12 shrink-0 rounded-full border-2 border-current px-5 text-[18px] font-bold whitespace-nowrap">
                ✕ {tr("Cancel", "Cancelar")}
              </button>
            </>
          )}
        </header>

        <main className="relative min-h-0 flex-1 overflow-y-auto px-8 py-6" aria-live="polite">
          {phase === "idle" && <IdleScreen kioskName={kiosk.name} type={kiosk.type} onStart={() => { setManual(true); setPhase("task"); }} />}

          {phase === "loading" && (
            <div className="flex min-h-full flex-col items-center justify-center text-center">
              <span aria-hidden className="animate-pop grid h-28 w-28 place-items-center rounded-full bg-(--k-ok) text-[56px] text-white">
                ✓
              </span>
              <h2 className="mt-6 text-[40px] font-bold">{view?.session.via === "card" ? tr("Card read", "Tarjeta leída") : tr("Phone connected", "Teléfono conectado")}</h2>
              <p className="mt-2 text-[24px] text-(--k-muted)">{tr("Loading your settings…", "Cargando su configuración…")}</p>
              <div className="mt-6 h-3 w-[360px] overflow-hidden rounded-full bg-(--k-border)">
                <div className="h-full bg-(--k-accent)" style={{ animation: "progress 1.5s ease-out forwards" }} />
              </div>
            </div>
          )}

          {phase === "ready" && view && (
            <div className="mx-auto flex min-h-full max-w-[820px] flex-col justify-center">
              <h2 className="text-[44px] leading-tight font-bold">
                {tr(`Hi ${view.greetingName}!`, `¡Hola ${view.greetingName}!`)} <span aria-hidden>👋</span>
              </h2>
              <p className="mt-1 text-[24px] text-(--k-muted)">{tr("Your settings are on for this visit:", "Su configuración está activa para esta visita:")}</p>
              <ul className="mt-4 flex flex-wrap gap-3">
                {appliedList.map((a) => (
                  <li key={a.text} className="flex items-center gap-2 rounded-full border-(length:--k-border-w) border-(--k-border) bg-(--k-surface) px-4 py-2 text-[20px] font-semibold">
                    <span aria-hidden>{a.icon}</span>
                    {a.text}
                  </li>
                ))}
              </ul>

              {view.session.status === "awaiting_approval" ? (
                <div className="mt-8 flex items-center gap-5 rounded-2xl border-(length:--k-border-w) border-(--k-accent) bg-(--k-surface) p-6">
                  <span aria-hidden className="text-[48px]">
                    📱
                  </span>
                  <div className="flex-1">
                    <p className="text-[26px] font-bold">{tr("Check your phone", "Revise su teléfono")}</p>
                    <p className="text-[20px] text-(--k-muted)">
                      {tr(`${kiosk.name} asked for: `, `${kiosk.name} solicitó: `)}
                      {fieldList(view.session.requested)}. {tr("Nothing is shared until you say yes.", "No se comparte nada hasta que usted acepte.")}
                    </p>
                  </div>
                  <span aria-hidden className="h-10 w-10 animate-spin rounded-full border-4 border-(--k-border) border-t-(--k-accent)" />
                </div>
              ) : (
                view.session.requested.length > 0 && (
                  <p className="mt-6 text-[20px] text-(--k-muted)">
                    🔒{" "}
                    {view.session.approved.length
                      ? tr(`You shared: ${fieldList(view.session.approved)}. Only for this visit.`, `Compartió: ${fieldList(view.session.approved)}. Solo para esta visita.`)
                      : tr("You chose not to share personal details. That's fine, your settings still work.", "Eligió no compartir datos personales. Su configuración sigue activa.")}
                  </p>
                )
              )}

              <KButton className="mt-8 min-h-[84px] w-full text-[28px]" disabled={view.session.status === "awaiting_approval"} onClick={() => setPhase("task")}>
                {startLabel} →
              </KButton>
              {view.session.status === "awaiting_approval" && (
                <button onClick={() => setPhase("task")} className="mt-3 min-h-12 text-[19px] text-(--k-muted) underline">
                  {tr("Continue without sharing", "Continuar sin compartir")}
                </button>
              )}
            </div>
          )}

          {phase === "task" && (
            <div className="h-full" key={taskKey}>
              {kiosk.type === "restaurant" && <RestaurantTask ctx={ctx} />}
              {kiosk.type === "grocery" && <GroceryTask ctx={ctx} />}
              {kiosk.type === "clinic" && <ClinicTask ctx={ctx} />}
              {kiosk.type === "bank" && <BankTask ctx={ctx} />}
            </div>
          )}

          {phase === "done" && (
            <div className="mx-auto flex min-h-full max-w-[760px] flex-col items-center justify-center text-center">
              <span aria-hidden className="animate-pop grid h-32 w-32 place-items-center rounded-full bg-(--k-ok) text-[64px] text-white">
                ✓
              </span>
              <h2 className="mt-6 text-[44px] font-bold" role="status">
                {tr("All done!", "¡Listo!")}
              </h2>
              <p className="mt-3 text-[26px] leading-snug">{doneMsg}</p>
              {inSession && <p className="mt-4 text-[19px] text-(--k-muted)">📱 {tr("A copy is on your phone. This kiosk is going back to normal for the next customer.", "Hay una copia en su teléfono. Este quiosco vuelve a la normalidad.")}</p>}
              <KButton className="mt-8" onClick={reset}>
                {tr("Finish", "Terminar")}
              </KButton>
            </div>
          )}
        </main>

        {/* Captions: everything spoken and every alert sound, as text */}
        {prefs.captions && caption && phase !== "idle" && (
          <div role="log" aria-live="off" className="shrink-0 border-t-(length:--k-border-w) border-(--k-border) bg-black px-8 py-2.5 text-[18px] leading-snug text-white line-clamp-2">
            {caption}
          </div>
        )}
      </div>

      {help && (
        <KModal title={tr("Help is on the way", "La ayuda viene en camino")} actions={<KButton onClick={() => setHelp(false)}>{tr("OK", "Aceptar")}</KButton>}>
          {tr("A team member has been notified and will come to you. You can keep going while you wait.", "Un miembro del equipo viene en camino. Puede continuar mientras espera.")}
        </KModal>
      )}
      {idleWarn !== null && (
        <KModal
          title={tr("Are you still there?", "¿Sigue ahí?")}
          actions={
            <>
              <KButton onClick={touch}>{tr("Yes, I need more time", "Sí, necesito más tiempo")}</KButton>
              <KButton variant="secondary" onClick={cancel}>
                {tr("I'm done", "Ya terminé")}
              </KButton>
            </>
          }
        >
          {tr(`This screen will reset in ${idleWarn} seconds to protect your privacy.`, `Esta pantalla se reiniciará en ${idleWarn} segundos para proteger su privacidad.`)}
        </KModal>
      )}
      {notice && (
        <div role="alert" className="absolute inset-x-8 bottom-6 z-50 rounded-2xl bg-black/85 px-6 py-4 text-center text-[20px] text-white">
          {notice}
        </div>
      )}
      <ReaderBridge onCardTap={cardTap} />
    </div>
  );
}

/** Lets the physical reader under the screen (rendered by KioskDevice) trigger a card tap. */
function ReaderBridge({ onCardTap }: { onCardTap: () => void }) {
  useEffect(() => {
    const h = () => onCardTap();
    window.addEventListener("accesstap-card-tap", h);
    return () => window.removeEventListener("accesstap-card-tap", h);
  }, [onCardTap]);
  return null;
}

function IdleScreen({ kioskName, type, onStart }: { kioskName: string; type: string; onStart: () => void }) {
  const verb = { restaurant: "Order", grocery: "Start checkout", clinic: "Check in", bank: "Start" }[type] ?? "Start";
  return (
    <div className="mx-auto flex min-h-full max-w-[880px] flex-col justify-center">
      <h2 className="text-[46px] leading-tight font-bold">Welcome to {kioskName}</h2>
      <p className="mt-2 text-[22px] text-(--k-muted)">Bienvenido · Need your own settings? Use AccessTap.</p>

      <div className="mt-8 flex items-center gap-6 rounded-3xl border-(length:--k-border-w) border-(--k-accent) bg-(--k-surface) p-6">
        <div aria-hidden className="flex shrink-0 items-center gap-2 text-[46px]">
          📱<span className="text-[22px] font-bold text-(--k-muted)">or</span>💳
        </div>
        <div>
          <p className="text-[26px] leading-tight font-bold">Tap your phone or AccessTap card on the reader below</p>
          <p className="mt-1 text-[19px] text-(--k-muted)">
            Both work the same way and load the same profile. The screen switches to your voice, text size, contrast and language, and fills in only what you approve.
          </p>
        </div>
      </div>

      <div className="mt-8 flex items-center gap-4">
        <KButton className="min-w-[280px]" onClick={onStart}>
          {verb} →
        </KButton>
        <p className="text-[19px] text-(--k-muted)">or tap the screen to use it as usual</p>
      </div>
    </div>
  );
}
