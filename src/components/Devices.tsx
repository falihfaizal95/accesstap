"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

/** Scales a fixed-size design (like a 390×844 phone) down to fit its container. */
export function ScaleToFit({ width, height, children, maxScale = 1 }: { width: number; height: number; children: ReactNode; maxScale?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const s = Math.min(el.clientWidth / width, el.clientHeight / height, maxScale);
      setScale(s > 0 ? s : 0);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width, height, maxScale]);
  return (
    <div ref={ref} className="relative flex h-full w-full items-center justify-center overflow-hidden">
      <div style={{ width: width * scale, height: height * scale, visibility: scale ? "visible" : "hidden" }}>
        <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: "top left" }}>{children}</div>
      </div>
    </div>
  );
}

export const PHONE_W = 390 + 24;
export const PHONE_H = 844 + 24;

function Clock() {
  const [t, setT] = useState("");
  useEffect(() => {
    const f = () => setT(new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M/, ""));
    f();
    const id = setInterval(f, 15000);
    return () => clearInterval(id);
  }, []);
  return <>{t}</>;
}

export function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative h-[868px] w-[414px] rounded-[64px] bg-[#1a1a1c] p-3 shadow-[0_30px_80px_rgba(0,0,0,0.35),inset_0_0_0_2px_#3a3a3c]">
      {/* Side button: double-click opens the AccessTap pass, like Apple Pay */}
      <button
        onDoubleClick={() => window.dispatchEvent(new Event("accesstap-side-double"))}
        aria-label="Side button. Double-click to open AccessTap, like Apple Pay"
        title="Double-click the side button to open AccessTap"
        className="group absolute top-[200px] -right-[7px] z-10 h-[104px] w-[9px] rounded-r-[4px] bg-[#3a3a3c] shadow-[inset_-1px_0_0_#555] transition hover:bg-[#0a84ff] active:translate-x-[-2px]"
      >
        <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 rounded-lg bg-black/80 px-2 py-1 text-[12px] whitespace-nowrap text-white opacity-0 transition group-hover:opacity-100">
          Double-click
        </span>
      </button>
      <span aria-hidden className="absolute top-[170px] -left-[6px] h-[60px] w-[7px] rounded-l-[4px] bg-[#3a3a3c]" />
      <span aria-hidden className="absolute top-[245px] -left-[6px] h-[60px] w-[7px] rounded-l-[4px] bg-[#3a3a3c]" />
      <div className="relative h-full w-full overflow-hidden rounded-[52px] bg-ios-bg" style={{ transform: "translateZ(0)" }}>
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-[60] flex h-12 items-center justify-between px-9 pt-1 text-[16px] font-semibold text-white mix-blend-difference">
          <span>
            <Clock />
          </span>
          <span className="flex items-center gap-1.5 text-[13px]">
            <span>▂▄▆█</span>
            <svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor"><path d="M8 2.5c2.2 0 4.2.8 5.7 2.2l1.1-1.1A9.6 9.6 0 0 0 8 1 9.6 9.6 0 0 0 1.2 3.6l1.1 1.1A8.1 8.1 0 0 1 8 2.5Zm0 3c1.4 0 2.6.5 3.6 1.3l1.1-1.1A6.6 6.6 0 0 0 8 4a6.6 6.6 0 0 0-4.7 1.7l1.1 1.1c1-.8 2.2-1.3 3.6-1.3Zm0 3c.6 0 1.1.2 1.5.5L8 10.5 6.5 9c.4-.3.9-.5 1.5-.5Z"/></svg>
            <span className="inline-block h-[12px] w-[24px] rounded-[4px] border border-white/70 p-[1px]">
              <span className="block h-full w-[75%] rounded-[2px] bg-white" />
            </span>
          </span>
        </div>
        <div aria-hidden className="pointer-events-none absolute top-[11px] left-1/2 z-[60] h-[34px] w-[122px] -translate-x-1/2 rounded-full bg-black" />
        <div aria-hidden className="pointer-events-none absolute bottom-2 left-1/2 z-[60] h-[5px] w-[134px] -translate-x-1/2 rounded-full bg-black/80" />
        {children}
      </div>
    </div>
  );
}

export const KIOSK_W = 1080;
export const KIOSK_H = 1000;

/** Kiosk housing: screen on top, NFC reader + card slot + headphone jack below (from our Milestone 4 sketch). */
export function KioskDevice({ children, brand }: { children: ReactNode; brand: string }) {
  return (
    <div className="flex h-[1000px] w-[1080px] flex-col items-center">
      <div className="w-full rounded-[34px] bg-[#26272b] p-5 shadow-[0_30px_80px_rgba(0,0,0,0.3)]" style={{ boxShadow: `0 30px 80px rgba(0,0,0,.3), inset 0 0 0 3px ${brand}` }}>
        <div className="h-[760px] w-full overflow-hidden rounded-[18px] bg-white">{children}</div>
        <div className="mt-4 flex items-center justify-between gap-6 px-4 text-white/80">
          <button
            onClick={() => window.dispatchEvent(new Event("accesstap-card-tap"))}
            className="group flex items-center gap-4 rounded-2xl border-2 border-dashed border-white/40 px-5 py-3 text-left transition hover:border-white hover:bg-white/5"
            title="Simulate tapping the physical AccessTap card"
          >
            <span aria-hidden className="relative grid h-14 w-14 place-items-center">
              <span className="animate-ripple absolute inset-0 rounded-full bg-sky-400/30" />
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="relative text-sky-300">
                <path d="M8.5 16.5a6 6 0 0 0 0-9" />
                <path d="M12 19a10 10 0 0 0 0-14" />
                <path d="M15.5 21.5a13.5 13.5 0 0 0 0-19" />
              </svg>
            </span>
            <span>
              <span className="block text-[20px] font-semibold text-white">Tap phone or card here</span>
              <span className="block text-[15px] text-white/60">Click to tap the physical AccessTap card</span>
            </span>
          </button>
          <div aria-hidden className="flex items-center gap-5 text-[15px]">
            <span className="flex flex-col items-center gap-1">
              <span className="h-2.5 w-28 rounded-full bg-black shadow-[inset_0_1px_3px_rgba(255,255,255,0.15)]" />
              Insert card
            </span>
            <span className="flex flex-col items-center gap-1">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-black">
                <span className="h-2.5 w-2.5 rounded-full bg-[#444]" />
              </span>
              🎧 Audio
            </span>
            <span className="flex flex-col items-center gap-1">
              <span className="rounded-md bg-black px-2 py-0.5">− VOL +</span>
              Volume
            </span>
          </div>
        </div>
      </div>
      <div aria-hidden className="h-[100px] w-[180px] bg-gradient-to-b from-[#3a3b40] to-[#2a2b2f]" />
      <div aria-hidden className="h-4 w-[360px] rounded-t-xl bg-[#2a2b2f]" />
    </div>
  );
}
