"use client";

import { useEffect, useId, type ReactNode } from "react";

export function LargeTitle({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <header className="px-5 pt-2 pb-3">
      <div className="flex items-end justify-between gap-3">
        <h1 className="font-display text-[34px] leading-[41px] font-bold tracking-tight">{title}</h1>
        {right}
      </div>
      {subtitle && <p className="mt-1 text-[15px] text-ios-secondary">{subtitle}</p>}
    </header>
  );
}

export function NavBar({ title, onBack, backLabel = "Back", right }: { title: string; onBack?: () => void; backLabel?: string; right?: ReactNode }) {
  return (
    <div className="sticky top-0 z-10 flex h-11 items-center justify-between bg-ios-bg/90 px-2 backdrop-blur">
      <div className="w-24">
        {onBack && (
          <button onClick={onBack} className="flex min-h-11 items-center gap-0.5 px-2 text-[17px] text-ios-blue">
            <span aria-hidden className="text-[22px] leading-none">‹</span>
            {backLabel}
          </button>
        )}
      </div>
      <h2 className="truncate text-[17px] font-semibold">{title}</h2>
      <div className="flex w-24 justify-end">{right}</div>
    </div>
  );
}

export function Section({ title, footer, children }: { title?: string; footer?: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <section className="mx-4 mb-6" aria-labelledby={title ? id : undefined}>
      {title && (
        <h3 id={id} className="mb-1.5 px-4 text-[13px] font-normal uppercase tracking-wide text-ios-secondary">
          {title}
        </h3>
      )}
      <div className="divide-y divide-ios-sep/70 overflow-hidden rounded-xl bg-ios-card">{children}</div>
      {footer && <p className="mt-1.5 px-4 text-[13px] leading-[18px] text-ios-secondary">{footer}</p>}
    </section>
  );
}

export function Row({
  icon,
  iconBg = "#8e8e93",
  label,
  detail,
  sublabel,
  onClick,
  chevron,
  right,
}: {
  icon?: string;
  iconBg?: string;
  label: string;
  detail?: ReactNode;
  sublabel?: string;
  onClick?: () => void;
  chevron?: boolean;
  right?: ReactNode;
}) {
  const content = (
    <>
      {icon && (
        <span aria-hidden className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[7px] text-[17px]" style={{ background: iconBg }}>
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1 text-left">
        <span className="block text-[17px] leading-[22px]">{label}</span>
        {sublabel && <span className="block text-[13px] leading-[18px] text-ios-secondary">{sublabel}</span>}
      </span>
      {detail !== undefined && <span className="max-w-[55%] truncate text-right text-[17px] text-ios-secondary">{detail}</span>}
      {right}
      {chevron && (
        <span aria-hidden className="text-[20px] leading-none text-[#c4c4c7]">
          ›
        </span>
      )}
    </>
  );
  const cls = "flex min-h-[48px] w-full items-center gap-3 px-4 py-2";
  return onClick ? (
    <button onClick={onClick} className={`${cls} active:bg-black/5`}>
      {content}
    </button>
  ) : (
    <div className={cls}>{content}</div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors ${checked ? "bg-ios-green" : "bg-[#e3e3e8]"}`}
    >
      <span
        className={`absolute top-[2px] h-[27px] w-[27px] rounded-full bg-white shadow-[0_3px_8px_rgba(0,0,0,0.15),0_1px_1px_rgba(0,0,0,0.16)] transition-transform ${checked ? "translate-x-[22px]" : "translate-x-[2px]"}`}
      />
    </button>
  );
}

export function ToggleRow({ icon, iconBg, label, sublabel, checked, onChange }: { icon?: string; iconBg?: string; label: string; sublabel?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return <Row icon={icon} iconBg={iconBg} label={label} sublabel={sublabel} right={<Toggle checked={checked} onChange={onChange} label={label} />} />;
}

export function Segmented<T extends string | number>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-[9px] bg-[#7676801f] p-[2px]">
      {options.map((o) => (
        <button
          key={String(o.value)}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`min-h-9 flex-1 rounded-[7px] px-2 text-[14px] font-medium transition ${value === o.value ? "bg-white shadow-[0_3px_8px_rgba(0,0,0,0.12)]" : "text-black/80"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, value, onChange, type = "text", placeholder }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) {
  const id = useId();
  return (
    <div className="flex min-h-[48px] items-center gap-3 px-4">
      <label htmlFor={id} className="w-[38%] shrink-0 text-[17px]">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="min-w-0 flex-1 bg-transparent py-3 text-right text-[17px] text-ios-secondary outline-none focus:text-black"
      />
    </div>
  );
}

export function Button({ children, onClick, variant = "primary", disabled, className = "" }: { children: ReactNode; onClick?: () => void; variant?: "primary" | "secondary" | "plain" | "danger"; disabled?: boolean; className?: string }) {
  const styles = {
    primary: "bg-ios-blue text-white active:bg-[#0858b8]",
    secondary: "bg-[#0a66d61a] text-ios-blue active:bg-[#0a66d62e]",
    plain: "text-ios-blue",
    danger: "bg-[#d700151a] text-ios-red",
  }[variant];
  return (
    <button onClick={onClick} disabled={disabled} className={`min-h-[50px] w-full rounded-[14px] px-4 text-[17px] font-semibold transition disabled:opacity-40 ${styles} ${className}`}>
      {children}
    </button>
  );
}

/** Bottom sheet, iOS style. Traps nothing fancy, but is a labelled dialog and closes on Escape. */
export function Sheet({ open, onClose, title, children, tall }: { open: boolean; onClose?: () => void; title: string; children: ReactNode; tall?: boolean }) {
  useEffect(() => {
    if (!open || !onClose) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-end">
      <div className="animate-fade-in absolute inset-0 bg-black/35" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`animate-slide-up relative flex flex-col rounded-t-[14px] bg-ios-bg pb-8 ${tall ? "h-[92%]" : "max-h-[92%]"}`}
      >
        <div aria-hidden className="mx-auto mt-2 mb-1 h-[5px] w-9 rounded-full bg-[#c7c7cc]" />
        <div className="no-scrollbar flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

/** Banner that drops in from the top, like an iOS notification. */
export function Banner({ icon, title, body, onClose }: { icon: string; title: string; body: string; onClose: () => void }) {
  useEffect(() => {
    const id = setTimeout(onClose, 5000);
    return () => clearTimeout(id);
  }, [onClose]);
  return (
    <div role="status" className="animate-drop-in absolute inset-x-2 top-12 z-50">
      <button onClick={onClose} className="flex w-full items-start gap-3 rounded-[22px] bg-white/85 p-3 text-left shadow-[0_10px_40px_rgba(0,0,0,0.18)] backdrop-blur-xl">
        <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-[9px] bg-gradient-to-br from-brand to-brand-2 text-[18px] text-white">
          {icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex justify-between text-[15px] font-semibold">
            {title}
            <span className="text-[13px] font-normal text-ios-secondary">now</span>
          </span>
          <span className="block text-[15px] leading-5">{body}</span>
        </span>
      </button>
    </div>
  );
}

/** Small confirmation toast (Milestone 4 fix: reassurance after every step). */
export function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  useEffect(() => {
    const id = setTimeout(onClose, 3200);
    return () => clearTimeout(id);
  }, [onClose]);
  return (
    <div role="status" aria-live="polite" className="animate-pop absolute inset-x-6 bottom-28 z-50 flex items-center gap-3 rounded-2xl bg-[#1c1c1e]/95 px-4 py-3 text-white shadow-xl">
      <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ios-green text-[15px]">
        ✓
      </span>
      <span className="text-[15px] leading-5">{message}</span>
    </div>
  );
}
