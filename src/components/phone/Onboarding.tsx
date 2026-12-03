"use client";

import { useState } from "react";
import { Button } from "./ios";
import { WalletCard } from "./WalletCard";
import type { Profile } from "@/lib/types";

const SLIDES = [
  {
    art: "👋",
    title: "Any kiosk, your way",
    body: "AccessTap brings your accessibility settings to self-service kiosks everywhere: restaurants, grocery stores, clinics, ATMs and more.",
  },
  {
    art: "🔒",
    title: "Private by design",
    body: "Your details stay with you. A kiosk only gets what you approve on your phone, so you never have to read your information out loud to anyone.",
  },
  {
    art: "📱 = 💳",
    title: "Phone or card. Same profile.",
    body: "Tap your phone, or tap the AccessTap card we mail you. Both load the exact same settings, so use whichever is easier for you.",
  },
];

export function Onboarding({ onCreate, onFinish }: { onCreate: () => Promise<Profile>; onFinish: () => void }) {
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState("");

  const total = SLIDES.length + 1;

  async function create() {
    setBusy(true);
    setError("");
    try {
      setProfile(await onCreate());
      setStep(SLIDES.length);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-full flex-col bg-white px-6 pt-14 pb-10">
      <p className="text-center text-[15px] font-medium text-ios-secondary" aria-live="polite">
        Step {step + 1} of {total}
      </p>
      <div className="mt-2 flex justify-center gap-1.5" aria-hidden>
        {Array.from({ length: total }).map((_, i) => (
          <span key={i} className={`h-2 rounded-full transition-all ${i === step ? "w-6 bg-brand" : "w-2 bg-[#d6d6de]"}`} />
        ))}
      </div>

      {step < SLIDES.length ? (
        <>
          <div key={step} className="animate-fade-in flex flex-1 flex-col items-center justify-center text-center">
            <div aria-hidden className="mb-8 grid h-32 w-32 place-items-center rounded-[36px] bg-gradient-to-br from-[#eeecff] to-[#e2f6f7] text-[52px]">
              {SLIDES[step].art}
            </div>
            <h1 className="font-display text-[30px] leading-tight font-bold tracking-tight">{SLIDES[step].title}</h1>
            <p className="mt-4 text-[18px] leading-[26px] text-[#3c3c43]">{SLIDES[step].body}</p>
          </div>
          {error && <p className="mb-3 text-center text-ios-red">{error}</p>}
          {step < SLIDES.length - 1 ? (
            <Button onClick={() => setStep(step + 1)}>Continue</Button>
          ) : (
            <Button onClick={create} disabled={busy}>
              {busy ? "Creating your profile…" : "Set up my profile"}
            </Button>
          )}
          {step > 0 && (
            <Button variant="plain" className="mt-1" onClick={() => setStep(step - 1)}>
              Back
            </Button>
          )}
        </>
      ) : (
        profile && (
          <>
            <div className="animate-fade-in flex flex-1 flex-col items-center justify-center text-center">
              <div className="w-full max-w-[300px]">
                <WalletCard name={profile.name} token={profile.token} />
              </div>
              <h1 className="font-display mt-8 text-[28px] leading-tight font-bold tracking-tight">
                {added ? "Added to Wallet" : "Add your card to Wallet"}
              </h1>
              <p className="mt-3 text-[17px] leading-[24px] text-[#3c3c43]">
                {added
                  ? "You're ready. Hold your phone near any kiosk reader, just like paying with your phone."
                  : "We filled in a demo profile for Robert so you can try it. You can change anything later in Profile and Settings."}
              </p>
              {added && (
                <p role="status" className="animate-pop mt-5 flex items-center gap-2 rounded-full bg-[#e8f5ec] px-4 py-2 font-semibold text-ios-green">
                  <span aria-hidden>✓</span> Card added
                </p>
              )}
            </div>
            {added ? (
              <Button onClick={onFinish}>Start using AccessTap</Button>
            ) : (
              <button
                onClick={() => setAdded(true)}
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[14px] bg-black text-[17px] font-semibold text-white active:bg-[#222]"
              >
                <span aria-hidden>➕</span> Add to Wallet
              </button>
            )}
          </>
        )
      )}
    </div>
  );
}
