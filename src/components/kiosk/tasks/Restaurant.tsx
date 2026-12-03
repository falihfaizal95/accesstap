"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MENU, type MenuItem } from "@/lib/kiosks";
import { money } from "@/lib/client";
import { Card, KButton, KModal, StepHeader, type TaskCtx } from "../ui";

type Cart = Record<string, number>;

export function RestaurantTask({ ctx }: { ctx: TaskCtx }) {
  const { tr, say, sound } = ctx;
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [cart, setCart] = useState<Cart>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ item: MenuItem; reason: "duplicate" | "allergen" } | null>(null);
  const [paying, setPaying] = useState(false);
  const orderNo = useRef(100 + Math.floor(Math.random() * 90)).current;

  const allergies = ctx.shared.dietary ?? [];
  const itemName = (i: MenuItem) => (ctx.lang === "es" ? i.nameEs : i.name);
  const conflict = (i: MenuItem) => i.allergens.filter((a) => allergies.includes(a));
  const lines = MENU.filter((i) => cart[i.id]);
  const count = lines.reduce((n, i) => n + cart[i.id], 0);
  const total = useMemo(() => MENU.reduce((s, i) => s + (cart[i.id] ?? 0) * i.price, 0), [cart]);
  const orderName = ctx.shared.name ? ctx.greetingName : null;

  useEffect(() => {
    if (step === 1)
      say(
        tr(
          `Menu. ${MENU.length} items. Tap an item to add it to your order.${allergies.length ? ` Items with ${allergies.join(" or ")} are marked.` : ""}`,
          `Menú. Toque un artículo para agregarlo a su pedido.`,
        ),
      );
    if (step === 2)
      say(
        tr(
          `Review your order. ${lines.map((i) => `${cart[i.id]} ${i.name}`).join(", ")}. Total ${money(total)}. Tap Pay to continue.`,
          `Revise su pedido. Total ${money(total)}. Toque Pagar para continuar.`,
        ),
      );
    if (step === 3) say(tr(`Total ${money(total)}. Hold your phone or card near the reader, or tap Pay now.`, `Total ${money(total)}. Toque Pagar ahora.`));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  function tapItem(item: MenuItem) {
    if (busyId) return; // ignore double taps while the first one is processing
    if (conflict(item).length) return setConfirm({ item, reason: "allergen" });
    if (cart[item.id]) return setConfirm({ item, reason: "duplicate" });
    add(item);
  }

  function add(item: MenuItem) {
    setConfirm(null);
    setBusyId(item.id);
    sound("tap");
    setTimeout(() => {
      const next = { ...cart, [item.id]: (cart[item.id] ?? 0) + 1 };
      setCart(next);
      setBusyId(null);
      setAddedId(item.id);
      sound("ok");
      const newTotal = MENU.reduce((s, i) => s + (next[i.id] ?? 0) * i.price, 0);
      say(tr(`Added ${item.name}. Total ${money(newTotal)}.`, `Agregado: ${item.nameEs}. Total ${money(newTotal)}.`));
      setTimeout(() => setAddedId((id) => (id === item.id ? null : id)), 1400);
    }, 450);
  }

  function changeQty(item: MenuItem, delta: number) {
    const n = Math.max(0, (cart[item.id] ?? 0) + delta);
    const next = { ...cart };
    if (n === 0) delete next[item.id];
    else next[item.id] = n;
    setCart(next);
    say(n === 0 ? tr(`Removed ${item.name}.`, `Eliminado: ${item.nameEs}.`) : tr(`${n} ${item.name}.`, `${n} ${item.nameEs}.`));
  }

  function pay() {
    setPaying(true);
    sound("tap");
    setTimeout(() => {
      const who = orderName ?? `#${orderNo}`;
      ctx.finish(
        `Ordered ${count} item${count > 1 ? "s" : ""}, ${money(total)} · Order #${orderNo}`,
        tr(
          `Order #${orderNo} is in! We'll call “${who}” when it's ready, in about 6 minutes.`,
          `¡Pedido #${orderNo} recibido! Llamaremos a “${who}” cuando esté listo, en unos 6 minutos.`,
        ),
      );
    }, 1300);
  }

  if (step === 2 || step === 3) {
    return (
      <div className="mx-auto max-w-[760px]">
        <StepHeader
          step={step}
          total={3}
          tr={tr}
          title={step === 2 ? tr("Review your order", "Revise su pedido") : tr("Pay", "Pagar")}
          instruction={step === 2 ? tr("Check your items, then tap Pay.", "Revise sus artículos y toque Pagar.") : tr("Hold your phone or card near the reader, or tap Pay now.", "Acerque su teléfono o tarjeta al lector, o toque Pagar ahora.")}
        />
        <Card className="divide-y divide-(--k-border) p-2">
          {lines.map((i) => (
            <div key={i.id} className="flex items-center gap-4 px-4 py-3 text-[24px]">
              <span aria-hidden>{i.emoji}</span>
              <span className="flex-1 font-semibold">
                {cart[i.id]} × {itemName(i)}
              </span>
              <span>{money(cart[i.id] * i.price)}</span>
            </div>
          ))}
          <div className="flex justify-between px-4 py-4 text-[28px] font-bold">
            <span>{tr("Total", "Total")}</span>
            <span>{money(total)}</span>
          </div>
        </Card>
        <div className="mt-4 flex flex-wrap gap-3 text-[19px] text-(--k-muted)">
          <span className="rounded-full border-(length:--k-border-w) border-(--k-border) px-4 py-1.5">
            {orderName ? tr(`Order name: ${orderName}`, `Nombre: ${orderName}`) : tr(`Order #${orderNo}`, `Pedido #${orderNo}`)}
          </span>
          {allergies.length > 0 && (
            <span className="rounded-full border-(length:--k-border-w) border-(--k-border) px-4 py-1.5">
              {tr(`Allergy note sent to kitchen: ${allergies.join(", ")}`, `Nota de alergia: ${allergies.join(", ")}`)}
            </span>
          )}
        </div>
        <div className="mt-8 flex gap-4">
          <KButton variant="secondary" onClick={() => setStep(step === 2 ? 1 : 2)} disabled={paying}>
            ← {tr("Back", "Atrás")}
          </KButton>
          {step === 2 ? (
            <KButton className="flex-1" onClick={() => setStep(3)}>
              {tr(`Pay ${money(total)}`, `Pagar ${money(total)}`)}
            </KButton>
          ) : (
            <KButton className="flex-1" onClick={pay} disabled={paying}>
              {paying ? tr("Processing payment…", "Procesando pago…") : tr(`Pay now · ${money(total)}`, `Pagar ahora · ${money(total)}`)}
            </KButton>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full gap-6">
      <div className="min-w-0 flex-1">
        <StepHeader step={1} total={3} tr={tr} title={tr("Menu", "Menú")} instruction={tr("Tap an item to add it to your order.", "Toque un artículo para agregarlo.")} />
        <div className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-4">
          {MENU.map((item) => {
            const warn = conflict(item);
            const busy = busyId === item.id;
            const added = addedId === item.id;
            return (
              <button
                key={item.id}
                onClick={() => tapItem(item)}
                aria-label={`${itemName(item)}, ${money(item.price)}${warn.length ? `, contains ${warn.join(", ")}` : ""}${cart[item.id] ? `, ${cart[item.id]} in order` : ""}`}
                className={`relative flex min-h-[170px] flex-col items-start rounded-2xl border-(length:--k-border-w) p-4 text-left transition ${
                  added ? "border-(--k-ok) bg-(--k-ok)/15" : "border-(--k-border) bg-(--k-surface)"
                } ${busy ? "opacity-70" : ""}`}
              >
                <span aria-hidden className="text-[46px] leading-none">
                  {item.emoji}
                </span>
                <span className="mt-2 text-[22px] leading-tight font-bold">{itemName(item)}</span>
                <span className="text-[20px] text-(--k-muted)">{money(item.price)}</span>
                {warn.length > 0 && (
                  <span className="mt-2 rounded-lg bg-(--k-warn) px-2 py-0.5 text-[15px] font-bold text-white">
                    ⚠ {tr(`Contains ${warn.join(", ")}`, `Contiene ${warn.join(", ")}`)}
                  </span>
                )}
                {cart[item.id] && !added && (
                  <span className="absolute top-3 right-3 grid h-9 min-w-9 place-items-center rounded-full bg-(--k-accent) px-2 text-[18px] font-bold text-(--k-accent-fg)">
                    {cart[item.id]}
                  </span>
                )}
                {busy && <span className="absolute top-3 right-3 h-8 w-8 animate-spin rounded-full border-4 border-(--k-border) border-t-(--k-accent)" aria-hidden />}
                {added && (
                  <span className="animate-pop absolute top-3 right-3 rounded-full bg-(--k-ok) px-3 py-1 text-[17px] font-bold text-white">
                    ✓ {tr("Added", "Agregado")}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Running cart: always visible (Jordan: know what's in your order at all times) */}
      <Card className="flex w-[290px] shrink-0 flex-col p-4">
        <h3 className="text-[24px] font-bold">
          {tr("Your order", "Su pedido")} {count > 0 && <span className="text-(--k-muted)">({count})</span>}
        </h3>
        <div className="mt-2 flex-1 space-y-2 overflow-y-auto">
          {lines.length === 0 && <p className="text-[18px] text-(--k-muted)">{tr("Nothing yet.", "Nada todavía.")}</p>}
          {lines.map((i) => (
            <div key={i.id} className="flex items-center gap-2 text-[18px]">
              <span className="min-w-0 flex-1 truncate">{itemName(i)}</span>
              <button aria-label={tr(`Remove one ${i.name}`, `Quitar ${i.nameEs}`)} onClick={() => changeQty(i, -1)} className="grid h-11 w-11 place-items-center rounded-full border-(length:--k-border-w) border-(--k-border) text-[22px] font-bold">
                −
              </button>
              <span className="w-6 text-center font-bold">{cart[i.id]}</span>
              <button aria-label={tr(`Add one more ${i.name}`, `Agregar ${i.nameEs}`)} onClick={() => changeQty(i, 1)} className="grid h-11 w-11 place-items-center rounded-full border-(length:--k-border-w) border-(--k-border) text-[22px] font-bold">
                +
              </button>
            </div>
          ))}
        </div>
        <div className="mt-3 flex justify-between border-t-(length:--k-border-w) border-(--k-border) pt-3 text-[24px] font-bold" aria-live="polite">
          <span>{tr("Total", "Total")}</span>
          <span>{money(total)}</span>
        </div>
        <KButton className="mt-3 w-full" disabled={count === 0} onClick={() => setStep(2)}>
          {tr("Review order →", "Revisar pedido →")}
        </KButton>
      </Card>

      {confirm && (
        <KModal
          title={
            confirm.reason === "duplicate"
              ? tr(`Add another ${confirm.item.name}?`, `¿Agregar otro ${confirm.item.nameEs}?`)
              : tr(`${confirm.item.name} contains ${conflict(confirm.item).join(", ")}`, `${confirm.item.nameEs} contiene ${conflict(confirm.item).join(", ")}`)
          }
          actions={
            <>
              <KButton onClick={() => add(confirm.item)}>{confirm.reason === "duplicate" ? tr("Yes, add another", "Sí, agregar otro") : tr("Add anyway", "Agregar de todos modos")}</KButton>
              <KButton variant="secondary" onClick={() => { setConfirm(null); say(tr("Not added.", "No agregado.")); }}>
                {confirm.reason === "duplicate" ? tr("No, keep 1", "No, dejar 1") : tr("Don't add", "No agregar")}
              </KButton>
            </>
          }
        >
          <SayOnMount
            ctx={ctx}
            text={
              confirm.reason === "duplicate"
                ? tr(`You already have ${cart[confirm.item.id]} ${confirm.item.name} in your order. Add another?`, `Ya tiene ${cart[confirm.item.id]} en su pedido. ¿Agregar otro?`)
                : tr(`This item contains ${conflict(confirm.item).join(", ")}, which is on your allergy list. Add it anyway?`, `Este artículo contiene un alérgeno de su lista. ¿Agregarlo de todos modos?`)
            }
          />
        </KModal>
      )}
    </div>
  );
}

/** Shows text and reads it aloud once. */
export function SayOnMount({ ctx, text }: { ctx: TaskCtx; text: string }) {
  useEffect(() => {
    ctx.sound("alert");
    ctx.say(text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <p>{text}</p>;
}
