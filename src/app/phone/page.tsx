"use client";

import { useEffect, useState } from "react";
import { PHONE_H, PHONE_W, PhoneFrame, ScaleToFit } from "@/components/Devices";
import { PhoneApp } from "@/components/phone/PhoneApp";

/** Phone only. On a real phone it fills the screen; on a computer it shows inside a phone frame. */
export default function PhonePage() {
  const [small, setSmall] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 520px)");
    const f = () => setSmall(mq.matches);
    f();
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);
  if (small === null) return null;
  if (small)
    return (
      <div className="h-dvh">
        <PhoneApp />
      </div>
    );
  return (
    <div className="h-dvh p-6">
      <ScaleToFit width={PHONE_W} height={PHONE_H}>
        <PhoneFrame>
          <PhoneApp />
        </PhoneFrame>
      </ScaleToFit>
    </div>
  );
}
