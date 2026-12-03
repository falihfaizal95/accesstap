"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { KIOSK_H, KIOSK_W, KioskDevice, ScaleToFit } from "@/components/Devices";
import { KioskPicker, loadKioskChoice, saveKioskChoice } from "@/components/KioskPicker";
import { Logo } from "@/components/Logo";
import { Kiosk } from "@/components/kiosk/Kiosk";
import { getStation } from "@/lib/client";
import { getKiosk } from "@/lib/kiosks";

/** Kiosk only: open this on a laptop or tablet, and /phone on a real phone, then link them with the station code. */
export default function KioskPage() {
  const [station, setStation] = useState("");
  const [kioskId, setKioskId] = useState("burgerhub");
  useEffect(() => {
    setStation(getStation());
    setKioskId(loadKioskChoice());
  }, []);
  return (
    <div className="flex h-dvh flex-col bg-[#e7e8ee]">
      <header className="flex flex-wrap items-center gap-4 px-6 py-3">
        <Link href="/">
          <Logo />
        </Link>
        <KioskPicker
          value={kioskId}
          onChange={(id) => {
            setKioskId(id);
            saveKioskChoice(id);
          }}
        />
        <p className="ml-auto rounded-xl bg-white px-4 py-2 text-[14px] shadow-sm">
          Station code <strong className="font-mono text-[18px] tracking-widest">{station}</strong>
          <span className="ml-2 text-neutral-500">· type it in the phone app under Settings → Demo tools</span>
        </p>
      </header>
      <div className="min-h-0 flex-1 p-4">
        <ScaleToFit width={KIOSK_W} height={KIOSK_H}>
          <KioskDevice brand={getKiosk(kioskId)?.brand ?? "#444"}>{station && <Kiosk kioskId={kioskId} station={station} />}</KioskDevice>
        </ScaleToFit>
      </div>
    </div>
  );
}
