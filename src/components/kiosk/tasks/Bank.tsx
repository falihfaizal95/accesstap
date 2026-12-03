"use client";

import { useEffect, useState } from "react";
import { ATM_BALANCE } from "@/lib/kiosks";
import { money } from "@/lib/client";
import { Card, KButton, StepHeader, type TaskCtx } from "../ui";

const AMOUNTS = [20, 40, 60, 100];

export function BankTask({ ctx }: { ctx: TaskCtx }) {
  const { tr, say, sound } = ctx;
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [action, setAction] = useState<{ kind: "withdraw"; amount: number } | { kind: "balance" } | null>(null);
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (step === 1)
      say(tr(`What would you like to do? Withdraw ${AMOUNTS.map((a) => `${a} dollars`).join(", ")}, or check your balance.`, `¿Qué desea hacer? Retirar dinero o consultar su saldo.`));
    if (step === 2) say(tr("Enter your 4 digit PIN on the keypad. For privacy, I will only say how many digits you've entered.", "Ingrese su PIN de 4 dígitos. Por privacidad, solo diré cuántos dígitos ingresó."));
    if (step === 3 && action?.kind === "withdraw") say(tr(`Withdraw ${money(action.amount)} from checking? Tap Confirm.`, `¿Retirar ${money(action.amount)} de su cuenta? Toque Confirmar.`));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  function choose(a: typeof action) {
    setAction(a);
    sound("tap");
    setStep(2);
  }

  function press(d: string) {
    if (pin.length >= 4) return;
    const next = pin + d;
    setPin(next);
    sound("tap");
    say(tr(`${next.length} of 4`, `${next.length} de 4`)); // never speak the digit itself
  }

  function submitPin() {
    if (pin.length < 4) return;
    sound("ok");
    if (action?.kind === "balance") {
      finish();
    } else setStep(3);
  }

  function finish() {
    setBusy(true);
    setTimeout(
      () => {
        if (action?.kind === "withdraw") {
          ctx.finish(
            `Withdrew ${money(action.amount)} from checking`,
            tr(
              `Please take your cash: ${money(action.amount)}. Your new balance is ${money(ATM_BALANCE - action.amount)}. Don't forget your card.`,
              `Retire su efectivo: ${money(action.amount)}. Su nuevo saldo es ${money(ATM_BALANCE - action.amount)}.`,
            ),
          );
        } else {
          ctx.finish("Checked account balance", tr(`Your checking balance is ${money(ATM_BALANCE)}.`, `Su saldo es ${money(ATM_BALANCE)}.`));
        }
      },
      action?.kind === "withdraw" ? 1800 : 600,
    );
  }

  if (step === 1) {
    return (
      <div className="mx-auto max-w-[800px]">
        <StepHeader step={1} total={3} tr={tr} title={tr("What would you like to do?", "¿Qué desea hacer?")} instruction={tr("Tap an amount to withdraw, or check your balance.", "Toque una cantidad o consulte su saldo.")} />
        <div className="grid grid-cols-2 gap-4">
          {AMOUNTS.map((a) => (
            <KButton key={a} variant="secondary" className="min-h-[100px] text-[34px]" onClick={() => choose({ kind: "withdraw", amount: a })} label={tr(`Withdraw ${a} dollars`, `Retirar ${a} dólares`)}>
              {money(a).replace(".00", "")}
            </KButton>
          ))}
        </div>
        <KButton className="mt-4 w-full" variant="secondary" onClick={() => choose({ kind: "balance" })}>
          {tr("Check balance", "Consultar saldo")}
        </KButton>
      </div>
    );
  }

  if (step === 2) {
    return (
      <div className="mx-auto flex max-w-[800px] gap-8">
        <div className="flex-1">
          <StepHeader step={2} total={3} tr={tr} title={tr("Enter your PIN", "Ingrese su PIN")} instruction={tr("Use the keypad, then tap Enter.", "Use el teclado y toque Entrar.")} />
          <div className="my-6 flex gap-4" aria-live="polite" aria-label={tr(`${pin.length} of 4 digits entered`, `${pin.length} de 4 dígitos`)}>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={`h-8 w-8 rounded-full border-(length:--k-border-w) border-(--k-fg) ${i < pin.length ? "bg-(--k-fg)" : ""}`} />
            ))}
          </div>
          <p className="text-[19px] text-(--k-muted)">
            🔒 {tr("Your PIN stays on this keypad. AccessTap never sees or stores it, and the voice never reads it out.", "Su PIN se queda en este teclado. AccessTap nunca lo ve ni lo guarda.")}
          </p>
          <KButton variant="secondary" className="mt-6" onClick={() => { setPin(""); setStep(1); }}>
            ← {tr("Back", "Atrás")}
          </KButton>
        </div>
        <Card className="grid w-[330px] grid-cols-3 gap-3 p-4">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
            <button key={d} onClick={() => press(d)} className="h-[72px] rounded-xl border-(length:--k-border-w) border-(--k-border) bg-(--k-bg) text-[30px] font-bold">
              {d}
            </button>
          ))}
          <button onClick={() => setPin(pin.slice(0, -1))} aria-label={tr("Delete", "Borrar")} className="h-[72px] rounded-xl border-(length:--k-border-w) border-(--k-border) text-[22px]">
            ⌫
          </button>
          <button onClick={() => press("0")} className="h-[72px] rounded-xl border-(length:--k-border-w) border-(--k-border) bg-(--k-bg) text-[30px] font-bold">
            0
          </button>
          <button onClick={submitPin} disabled={pin.length < 4} className="h-[72px] rounded-xl bg-(--k-accent) text-[20px] font-bold text-(--k-accent-fg) disabled:opacity-40">
            {tr("Enter", "Entrar")}
          </button>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[760px]">
      <StepHeader step={3} total={3} tr={tr} title={tr("Confirm withdrawal", "Confirme el retiro")} instruction={tr("Tap Confirm to get your cash.", "Toque Confirmar para recibir su efectivo.")} />
      <Card className="p-8 text-center">
        <p className="text-[22px] text-(--k-muted)">{tr("From checking", "De su cuenta de cheques")}</p>
        <p className="text-[64px] font-bold">{action?.kind === "withdraw" ? money(action.amount) : ""}</p>
      </Card>
      <div className="mt-8 flex gap-4">
        <KButton variant="secondary" onClick={() => setStep(1)} disabled={busy}>
          {tr("Change amount", "Cambiar cantidad")}
        </KButton>
        <KButton className="flex-1" onClick={finish} disabled={busy}>
          {busy ? tr("Counting your cash…", "Contando su efectivo…") : tr("Confirm", "Confirmar")}
        </KButton>
      </div>
    </div>
  );
}
