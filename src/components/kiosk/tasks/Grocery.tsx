"use client";

import { useEffect, useState } from "react";
import { GROCERY, type GroceryItem } from "@/lib/kiosks";
import { money } from "@/lib/client";
import { Card, KButton, StepHeader, type TaskCtx } from "../ui";

export function GroceryTask({ ctx }: { ctx: TaskCtx }) {
  const { tr, say, sound } = ctx;
  const [step, setStep] = useState<1 | 2>(1);
  const [items, setItems] = useState<{ key: number; item: GroceryItem }[]>([]);
  const [scanning, setScanning] = useState(false);
  const [last, setLast] = useState<GroceryItem | null>(null);
  const [paying, setPaying] = useState(false);

  const member = Boolean(ctx.shared.loyalty);
  const priceOf = (i: GroceryItem) => (member && i.memberPrice ? i.memberPrice : i.price);
  const total = items.reduce((s, x) => s + priceOf(x.item), 0);
  const savings = items.reduce((s, x) => s + (x.item.price - priceOf(x.item)), 0);
  const nameOf = (i: GroceryItem) => (ctx.lang === "es" ? i.nameEs : i.name);

  useEffect(() => {
    if (step === 1)
      say(
        tr(
          `Scan your items. ${member ? "FreshMart Rewards is on, so you get member prices. " : ""}Place each item on the scanner, or tap Scan next item.`,
          `Escanee sus artículos. ${member ? "Sus recompensas FreshMart están activas. " : ""}Toque Escanear siguiente artículo.`,
        ),
      );
    if (step === 2)
      say(
        tr(
          `${items.length} items. Total ${money(total)}.${savings > 0 ? ` You saved ${money(savings)}.` : ""} Tap Pay now when you're ready.`,
          `${items.length} artículos. Total ${money(total)}. Toque Pagar ahora.`,
        ),
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  function scan() {
    if (scanning) return;
    setScanning(true);
    sound("tap");
    setTimeout(() => {
      const item = GROCERY[items.length % GROCERY.length];
      setItems((xs) => [...xs, { key: Date.now(), item }]);
      setLast(item);
      setScanning(false);
      sound("ok");
      const p = priceOf(item);
      say(
        tr(
          `${item.name}, ${money(p)}${member && item.memberPrice ? ", rewards price" : ""}. Item added.`,
          `${item.nameEs}, ${money(p)}. Artículo agregado.`,
        ),
      );
    }, 550);
  }

  function remove(key: number) {
    const x = items.find((i) => i.key === key);
    setItems((xs) => xs.filter((i) => i.key !== key));
    if (x) say(tr(`Removed ${x.item.name}.`, `Eliminado: ${x.item.nameEs}.`));
  }

  function pay() {
    setPaying(true);
    sound("tap");
    setTimeout(() => {
      ctx.finish(
        `Bought ${items.length} items, ${money(total)}${savings > 0 ? ` (saved ${money(savings)})` : ""}`,
        tr(
          `Paid ${money(total)}.${savings > 0 ? ` You saved ${money(savings)} with FreshMart Rewards.` : ""} Your receipt is on your phone. Don't forget your bags!`,
          `Pagado ${money(total)}.${savings > 0 ? ` Ahorró ${money(savings)}.` : ""} Su recibo está en su teléfono. ¡No olvide sus bolsas!`,
        ),
      );
    }, 1300);
  }

  if (step === 2) {
    return (
      <div className="mx-auto max-w-[760px]">
        <StepHeader step={2} total={2} tr={tr} title={tr("Pay", "Pagar")} instruction={tr("Check your total, then tap Pay now.", "Revise su total y toque Pagar ahora.")} />
        <Card className="p-6 text-[24px]">
          <div className="flex justify-between">
            <span>{tr(`${items.length} items`, `${items.length} artículos`)}</span>
            <span>{money(total + savings)}</span>
          </div>
          {savings > 0 && (
            <div className="mt-2 flex justify-between text-(--k-ok)">
              <span>{tr("FreshMart Rewards savings", "Ahorro FreshMart Rewards")}</span>
              <span>−{money(savings)}</span>
            </div>
          )}
          <div className="mt-4 flex justify-between border-t-(length:--k-border-w) border-(--k-border) pt-4 text-[32px] font-bold">
            <span>{tr("Total", "Total")}</span>
            <span>{money(total)}</span>
          </div>
        </Card>
        <div className="mt-8 flex gap-4">
          <KButton variant="secondary" onClick={() => setStep(1)} disabled={paying}>
            ← {tr("Back to scanning", "Volver")}
          </KButton>
          <KButton className="flex-1" onClick={pay} disabled={paying}>
            {paying ? tr("Processing payment…", "Procesando pago…") : tr(`Pay now · ${money(total)}`, `Pagar ahora · ${money(total)}`)}
          </KButton>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full gap-6">
      <div className="flex min-w-0 flex-1 flex-col">
        <StepHeader step={1} total={2} tr={tr} title={tr("Scan your items", "Escanee sus artículos")} instruction={tr("Place each item on the scanner, or tap Scan next item.", "Coloque cada artículo en el escáner, o toque Escanear.")} />
        {member && (
          <p className="mb-4 w-fit rounded-full bg-(--k-ok) px-4 py-1.5 text-[18px] font-bold text-white">★ {tr("FreshMart Rewards applied", "FreshMart Rewards aplicado")}</p>
        )}
        <button
          onClick={scan}
          className="flex min-h-[220px] flex-1 flex-col items-center justify-center rounded-3xl border-(length:--k-border-w) border-dashed border-(--k-accent) bg-(--k-surface) text-center"
        >
          {scanning ? (
            <span className="h-14 w-14 animate-spin rounded-full border-[6px] border-(--k-border) border-t-(--k-accent)" aria-hidden />
          ) : last ? (
            <span className="animate-pop" key={items.length}>
              <span aria-hidden className="block text-[64px]">
                {last.emoji}
              </span>
              <span className="mt-2 block text-[28px] font-bold">✓ {nameOf(last)}</span>
              <span className="block text-[24px] text-(--k-muted)">{money(priceOf(last))}</span>
            </span>
          ) : (
            <span aria-hidden className="text-[64px]">
              ▮▯▮▮▯▮
            </span>
          )}
          <span className="mt-4 rounded-2xl bg-(--k-accent) px-6 py-3 text-[22px] font-bold text-(--k-accent-fg)">{tr("Scan next item", "Escanear siguiente")}</span>
          <span className="mt-2 text-[15px] text-(--k-muted)">{tr("(simulated scanner)", "(escáner simulado)")}</span>
        </button>
      </div>

      <Card className="flex w-[300px] shrink-0 flex-col p-4">
        <h3 className="text-[24px] font-bold">{tr("Your items", "Sus artículos")}</h3>
        <div className="mt-2 flex-1 space-y-1 overflow-y-auto">
          {items.length === 0 && <p className="text-[18px] text-(--k-muted)">{tr("Nothing scanned yet.", "Nada escaneado.")}</p>}
          {items.map((x) => (
            <div key={x.key} className="flex items-center gap-2 text-[18px]">
              <span className="min-w-0 flex-1 truncate">{nameOf(x.item)}</span>
              <span>{money(priceOf(x.item))}</span>
              <button aria-label={tr(`Remove ${x.item.name}`, `Quitar ${x.item.nameEs}`)} onClick={() => remove(x.key)} className="grid h-10 w-10 place-items-center rounded-full border-(length:--k-border-w) border-(--k-border) text-[18px]">
                ✕
              </button>
            </div>
          ))}
        </div>
        {savings > 0 && <p className="mt-2 text-[17px] font-semibold text-(--k-ok)">{tr(`You're saving ${money(savings)}`, `Ahorra ${money(savings)}`)}</p>}
        <div className="mt-2 flex justify-between border-t-(length:--k-border-w) border-(--k-border) pt-3 text-[24px] font-bold" aria-live="polite">
          <span>{tr("Total", "Total")}</span>
          <span>{money(total)}</span>
        </div>
        <KButton className="mt-3 w-full" disabled={items.length === 0} onClick={() => setStep(2)}>
          {tr("Finish & pay →", "Terminar y pagar →")}
        </KButton>
      </Card>
    </div>
  );
}
