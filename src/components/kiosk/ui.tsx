"use client";

import type { ReactNode } from "react";
import type { Lang, Prefs, SessionView } from "@/lib/types";
import type { KioskConfig } from "@/lib/kiosks";

export interface TaskCtx {
  kiosk: KioskConfig;
  prefs: Prefs;
  lang: Lang;
  shared: SessionView["shared"];
  greetingName: string | null; // null when used without AccessTap
  tr: (en: string, es: string) => string;
  say: (text: string) => void; // spoken if voice guidance is on; captioned if captions are on
  sound: (kind?: "ok" | "tap" | "alert") => void;
  finish: (summary: string, message: string) => void;
  cancel: () => void;
}

export function StepHeader({ step, total, title, instruction, tr }: { step: number; total: number; title: string; instruction: string; tr: TaskCtx["tr"] }) {
  return (
    <div className="mb-5">
      <div className="mb-2 flex items-center gap-3">
        <span className="rounded-full bg-(--k-accent) px-3 py-1 text-[15px] font-bold text-(--k-accent-fg)">
          {tr(`Step ${step} of ${total}`, `Paso ${step} de ${total}`)}
        </span>
        <div className="flex gap-1.5" aria-hidden>
          {Array.from({ length: total }).map((_, i) => (
            <span key={i} className={`h-2.5 w-10 rounded-full ${i < step ? "bg-(--k-accent)" : "bg-(--k-border)"}`} />
          ))}
        </div>
      </div>
      <h2 className="text-[34px] leading-tight font-bold">{title}</h2>
      <p className="mt-1 flex items-start gap-2 text-[20px] text-(--k-muted)">
        <span aria-hidden>👉</span>
        {instruction}
      </p>
    </div>
  );
}

export function KButton({
  children,
  onClick,
  variant = "primary",
  disabled,
  className = "",
  label,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  disabled?: boolean;
  className?: string;
  label?: string;
}) {
  const styles = {
    primary: "bg-(--k-accent) text-(--k-accent-fg) border-(--k-accent)",
    secondary: "bg-(--k-surface) text-(--k-fg) border-(--k-border)",
    ghost: "bg-transparent text-(--k-fg) border-transparent underline-offset-4 hover:underline",
    danger: "bg-(--k-surface) text-(--k-warn) border-(--k-warn)",
  }[variant];
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`min-h-[64px] rounded-2xl border-(length:--k-border-w) px-6 text-[22px] font-bold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${styles} ${className}`}
    >
      {children}
    </button>
  );
}

export function KModal({ title, children, actions }: { title: string; children: ReactNode; actions: ReactNode }) {
  return (
    <div className="absolute inset-0 z-40 grid place-items-center bg-black/55 p-8">
      <div role="alertdialog" aria-modal="true" aria-label={title} className="animate-pop w-full max-w-[620px] rounded-3xl border-(length:--k-border-w) border-(--k-border) bg-(--k-surface) p-8 text-(--k-fg) shadow-2xl">
        <h3 className="text-[30px] leading-tight font-bold">{title}</h3>
        <div className="mt-3 text-[21px] leading-snug text-(--k-muted)">{children}</div>
        <div className="mt-7 flex flex-wrap gap-3">{actions}</div>
      </div>
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border-(length:--k-border-w) border-(--k-border) bg-(--k-surface) ${className}`}>{children}</div>;
}
