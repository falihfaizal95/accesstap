"use client";

import { KIOSKS } from "@/lib/kiosks";

export function KioskPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  return (
    <div role="radiogroup" aria-label="Choose a kiosk" className="flex flex-wrap gap-1.5 rounded-2xl bg-black/5 p-1">
      {KIOSKS.map((k) => (
        <button
          key={k.id}
          role="radio"
          aria-checked={value === k.id}
          onClick={() => onChange(k.id)}
          className={`flex min-h-10 items-center gap-2 rounded-xl px-3.5 text-[14px] font-semibold transition ${value === k.id ? "bg-white shadow-sm" : "text-neutral-600 hover:bg-white/60"}`}
        >
          <span aria-hidden>{k.icon}</span>
          {k.name}
        </button>
      ))}
    </div>
  );
}

const KEY = "accesstap.kiosk";
export const loadKioskChoice = () => (typeof window !== "undefined" && localStorage.getItem(KEY)) || "burgerhub";
export const saveKioskChoice = (id: string) => localStorage.setItem(KEY, id);
