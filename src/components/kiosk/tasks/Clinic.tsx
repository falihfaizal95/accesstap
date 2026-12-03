"use client";

import { useEffect, useState } from "react";
import { APPOINTMENT } from "@/lib/kiosks";
import { lastDigits } from "@/lib/client";
import { Card, KButton, KModal, StepHeader, type TaskCtx } from "../ui";

const spell = (s: string) => s.split("").join(" ");

export function ClinicTask({ ctx }: { ctx: TaskCtx }) {
  const { tr, say, sound, shared } = ctx;
  const autofilled = Boolean(shared.name && shared.dob);
  const [step, setStep] = useState<1 | 2>(1);
  const [typedName, setTypedName] = useState("");
  const [typedDob, setTypedDob] = useState("");
  const [help, setHelp] = useState(false);
  const [busy, setBusy] = useState(false);

  const name = shared.name ?? typedName;
  const birthYear = (shared.dob ?? typedDob).slice(0, 4);

  useEffect(() => {
    if (step === 1)
      say(
        autofilled
          ? tr(
              `We found your appointment, ${ctx.greetingName}. ${APPOINTMENT.time} with ${APPOINTMENT.doctor}. Is this you? Tap Yes, that's me.`,
              `Encontramos su cita, ${ctx.greetingName}. ${APPOINTMENT.time} con ${APPOINTMENT.doctor}. ¿Es usted? Toque Sí, soy yo.`,
            )
          : tr("Type your full name and date of birth to find your appointment.", "Escriba su nombre completo y fecha de nacimiento."),
      );
    if (step === 2) {
      const parts = [tr(`Name: ${name}.`, `Nombre: ${name}.`), tr(`Birth year ${birthYear}.`, `Año de nacimiento ${birthYear}.`)];
      if (shared.insurance) parts.push(tr(`Insurance: ${shared.insurance.provider}, member ID ending in ${spell(lastDigits(shared.insurance.memberId))}.`, `Seguro: ${shared.insurance.provider}, terminado en ${spell(lastDigits(shared.insurance.memberId))}.`));
      if (shared.phone) parts.push(tr(`Phone ending in ${spell(lastDigits(shared.phone))}.`, `Teléfono terminado en ${spell(lastDigits(shared.phone))}.`));
      say(tr(`Please confirm your details. ${parts.join(" ")} If everything is correct, tap Check in.`, `Confirme sus datos. ${parts.join(" ")} Si todo es correcto, toque Registrarme.`));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  function checkIn() {
    setBusy(true);
    sound("tap");
    setTimeout(() => {
      const textTo = shared.phone ? tr(` We'll text the number ending in ${lastDigits(shared.phone)} when ${APPOINTMENT.doctor} is ready.`, ` Le enviaremos un mensaje cuando ${APPOINTMENT.doctor} esté listo.`) : "";
      ctx.finish(
        `Checked in for ${APPOINTMENT.time} with ${APPOINTMENT.doctor}`,
        tr(
          `You're checked in for ${APPOINTMENT.time}. Please have a seat in ${APPOINTMENT.room}.${textTo}`,
          `Ya está registrado para las ${APPOINTMENT.time}. Tome asiento en la sala de espera B.${textTo}`,
        ),
      );
    }, 1200);
  }

  if (step === 1) {
    return (
      <div className="mx-auto max-w-[780px]">
        <StepHeader
          step={1}
          total={2}
          tr={tr}
          title={autofilled ? tr("We found your appointment", "Encontramos su cita") : tr("Find your appointment", "Busque su cita")}
          instruction={autofilled ? tr("Check that this is you, then tap Yes.", "Confirme que es usted y toque Sí.") : tr("Type your full name and date of birth.", "Escriba su nombre y fecha de nacimiento.")}
        />
        {autofilled ? (
          <Card className="flex items-center gap-6 p-7">
            <span aria-hidden className="grid h-24 w-24 shrink-0 place-items-center rounded-2xl bg-(--k-accent) text-[44px] text-(--k-accent-fg)">
              🩺
            </span>
            <div>
              <p className="text-[32px] font-bold">{APPOINTMENT.time}</p>
              <p className="text-[24px]">{APPOINTMENT.doctor}</p>
              <p className="mt-1 text-[20px] text-(--k-muted)">
                {tr("Patient:", "Paciente:")} {shared.name} · {tr("born", "nacido en")} {birthYear}
              </p>
            </div>
          </Card>
        ) : (
          <Card className="space-y-4 p-6">
            <p className="rounded-xl bg-(--k-warn)/10 px-4 py-2 text-[18px] text-(--k-warn)">
              {tr("Without AccessTap, details have to be typed on this public screen.", "Sin AccessTap, los datos se escriben en esta pantalla pública.")}
            </p>
            <label className="block text-[22px] font-semibold">
              {tr("Full name", "Nombre completo")}
              <input value={typedName} onChange={(e) => setTypedName(e.target.value)} className="mt-1 block w-full rounded-xl border-(length:--k-border-w) border-(--k-border) bg-(--k-bg) px-4 py-3 text-[24px] font-normal" />
            </label>
            <label className="block text-[22px] font-semibold">
              {tr("Date of birth", "Fecha de nacimiento")}
              <input type="date" value={typedDob} onChange={(e) => setTypedDob(e.target.value)} className="mt-1 block w-full rounded-xl border-(length:--k-border-w) border-(--k-border) bg-(--k-bg) px-4 py-3 text-[24px] font-normal" />
            </label>
          </Card>
        )}
        <div className="mt-8 flex gap-4">
          <KButton variant="secondary" onClick={() => setHelp(true)}>
            {autofilled ? tr("That's not me", "No soy yo") : tr("I need help", "Necesito ayuda")}
          </KButton>
          <KButton className="flex-1" disabled={!autofilled && (!typedName || !typedDob)} onClick={() => setStep(2)}>
            {autofilled ? tr("Yes, that's me →", "Sí, soy yo →") : tr("Find appointment →", "Buscar cita →")}
          </KButton>
        </div>
        {help && <HelpModal ctx={ctx} onClose={() => setHelp(false)} />}
      </div>
    );
  }

  const rows: { label: string; value: string; spoken: string }[] = [
    { label: tr("Name", "Nombre"), value: name, spoken: name },
    { label: tr("Date of birth", "Fecha de nacimiento"), value: `•• / •• / ${birthYear}`, spoken: tr(`born ${birthYear}`, `año ${birthYear}`) },
  ];
  if (shared.insurance)
    rows.push({
      label: tr("Insurance", "Seguro"),
      value: `${shared.insurance.provider} · •••• ${lastDigits(shared.insurance.memberId)}`,
      spoken: tr(`${shared.insurance.provider}, ending in ${spell(lastDigits(shared.insurance.memberId))}`, `${shared.insurance.provider}, terminado en ${spell(lastDigits(shared.insurance.memberId))}`),
    });
  if (shared.phone) rows.push({ label: tr("Mobile", "Celular"), value: `•••• ${lastDigits(shared.phone)}`, spoken: tr(`ending in ${spell(lastDigits(shared.phone))}`, `terminado en ${spell(lastDigits(shared.phone))}`) });

  return (
    <div className="mx-auto max-w-[780px]">
      <StepHeader step={2} total={2} tr={tr} title={tr("Confirm your details", "Confirme sus datos")} instruction={tr("Tap any row to hear it. If it's all correct, tap Check in.", "Toque una fila para escucharla. Si todo es correcto, toque Registrarme.")} />
      <Card className="divide-y divide-(--k-border)">
        {rows.map((r) => (
          <button key={r.label} onClick={() => say(`${r.label}: ${r.spoken}`)} className="flex w-full items-center gap-4 px-6 py-4 text-left">
            <span className="w-[220px] shrink-0 text-[20px] text-(--k-muted)">{r.label}</span>
            <span className="flex-1 text-[24px] font-semibold">{r.value}</span>
            <span aria-hidden className="text-[22px]">
              🔊
            </span>
          </button>
        ))}
      </Card>
      <p className="mt-3 text-[18px] text-(--k-muted)">
        🔒 {tr("Sensitive numbers are hidden on screen so people nearby can't see them.", "Los números sensibles están ocultos para que nadie cerca los vea.")}
      </p>
      <div className="mt-8 flex gap-4">
        <KButton variant="secondary" onClick={() => setHelp(true)} disabled={busy}>
          {tr("Something's wrong", "Algo está mal")}
        </KButton>
        <KButton className="flex-1" onClick={checkIn} disabled={busy}>
          {busy ? tr("Checking you in…", "Registrando…") : tr("Everything's correct. Check in", "Todo correcto. Registrarme")}
        </KButton>
      </div>
      {help && <HelpModal ctx={ctx} onClose={() => setHelp(false)} />}
    </div>
  );
}

function HelpModal({ ctx, onClose }: { ctx: TaskCtx; onClose: () => void }) {
  const text = ctx.tr(
    "A staff member has been notified and will come to you. Your details stay hidden on this screen.",
    "Un miembro del personal viene en camino. Sus datos siguen ocultos en esta pantalla.",
  );
  useEffect(() => {
    ctx.sound("alert");
    ctx.say(text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <KModal title={ctx.tr("Help is on the way", "La ayuda viene en camino")} actions={<KButton onClick={onClose}>{ctx.tr("OK", "Aceptar")}</KButton>}>
      {text}
    </KModal>
  );
}
