"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { KIOSK_H, KIOSK_W, KioskDevice, PHONE_H, PHONE_W, PhoneFrame, ScaleToFit } from "@/components/Devices";
import { KioskPicker, loadKioskChoice, saveKioskChoice } from "@/components/KioskPicker";
import { Logo } from "@/components/Logo";
import { TaskGuide } from "@/components/TaskGuide";
import { PhoneApp } from "@/components/phone/PhoneApp";
import { Kiosk } from "@/components/kiosk/Kiosk";
import { api, getStation, getToken } from "@/lib/client";
import { getKiosk } from "@/lib/kiosks";

export function DemoView() {
  const [station, setStation] = useState("");
  const [kioskId, setKioskId] = useState("burgerhub");
  const [guide, setGuide] = useState(false);

  useEffect(() => {
    const sync = () => setStation(getStation());
    sync();
    setKioskId(loadKioskChoice());
    window.addEventListener("accesstap-identity", sync);
    return () => window.removeEventListener("accesstap-identity", sync);
  }, []);

  async function resetDemo() {
    const token = getToken();
    if (station) await api.cancel(station).catch(() => {});
    if (token) await api.resetProfile(token).catch(() => {});
    window.location.reload();
  }

  return (
    <div className="flex h-dvh flex-col bg-[radial-gradient(ellipse_at_top,#f4f3ff,#e7e8ee)]">
      <header className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-2 px-6 py-3">
        <Link href="/" aria-label="AccessTap home">
          <Logo />
        </Link>
        <span className="hidden text-[13px] text-neutral-500 xl:inline">Interactive prototype · CSCI 4800 Group 10</span>
        <div className="ml-auto flex flex-wrap items-center gap-3">
          <span className="text-[13px] font-medium text-neutral-500">Kiosk in front of you:</span>
          <KioskPicker
            value={kioskId}
            onChange={(id) => {
              setKioskId(id);
              saveKioskChoice(id);
            }}
          />
          <button onClick={() => setGuide((g) => !g)} className="min-h-10 rounded-xl bg-brand px-4 text-[14px] font-semibold text-white">
            {guide ? "Hide" : "Show"} task guide
          </button>
          <button onClick={resetDemo} className="min-h-10 rounded-xl bg-white px-4 text-[14px] font-semibold text-neutral-700 shadow-sm">
            Reset demo
          </button>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1 gap-4 px-4 pb-4">
        <section aria-label="Phone" className="flex w-[30%] min-w-[260px] flex-col">
          <p className="mb-1 text-center text-[13px] font-semibold tracking-wide text-neutral-500 uppercase">Your phone</p>
          <div className="min-h-0 flex-1">
            <ScaleToFit width={PHONE_W} height={PHONE_H}>
              <PhoneFrame>
                <PhoneApp />
              </PhoneFrame>
            </ScaleToFit>
          </div>
        </section>
        <section aria-label="Kiosk" className="flex min-w-0 flex-1 flex-col">
          <p className="mb-1 text-center text-[13px] font-semibold tracking-wide text-neutral-500 uppercase">
            {getKiosk(kioskId)?.place} · station {station}
          </p>
          <div className="min-h-0 flex-1">
            <ScaleToFit width={KIOSK_W} height={KIOSK_H}>
              <KioskDevice brand={getKiosk(kioskId)?.brand ?? "#444"}>{station && <Kiosk kioskId={kioskId} station={station} />}</KioskDevice>
            </ScaleToFit>
          </div>
        </section>
        {guide && (
          <aside className="animate-fade-in absolute top-0 right-4 bottom-4 z-20 w-[360px] max-w-[90vw] overflow-hidden rounded-3xl shadow-2xl">
            <TaskGuide onClose={() => setGuide(false)} />
          </aside>
        )}
      </div>
    </div>
  );
}
