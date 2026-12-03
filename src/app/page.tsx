import Link from "next/link";
import { Logo } from "@/components/Logo";
import { TASKS } from "@/components/TaskGuide";

export default function Home() {
  return (
    <div className="min-h-dvh bg-[radial-gradient(ellipse_at_top,#f1efff,#f7f7fa_60%)]">
      <div className="mx-auto max-w-5xl px-6 py-10">
        <header className="flex items-center justify-between">
          <Logo size={36} />
          <span className="text-[14px] text-neutral-500">CSCI 4800 · Group 10 · Milestone 5</span>
        </header>

        <section className="mt-16 max-w-3xl">
          <h1 className="text-[46px] leading-[1.05] font-bold tracking-tight sm:text-[58px]">Tap your phone. Any kiosk becomes yours.</h1>
          <p className="mt-5 text-[20px] leading-8 text-neutral-600">
            Self-service kiosks assume you can see the screen and touch it precisely. AccessTap lets people who are blind, have low vision, are hard of hearing, or prefer another language tap their phone or card at any store&apos;s kiosk. The kiosk switches to their voice, text and contrast settings, and gets only the personal details they approve, so nobody has to read their information out loud to a stranger.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/demo" className="rounded-2xl bg-brand px-6 py-4 text-[18px] font-semibold text-white shadow-lg shadow-brand/30">
              Open the prototype →
            </Link>
            <Link href="/phone" className="rounded-2xl bg-white px-6 py-4 text-[18px] font-semibold shadow-sm">
              Phone only
            </Link>
            <Link href="/kiosk" className="rounded-2xl bg-white px-6 py-4 text-[18px] font-semibold shadow-sm">
              Kiosk only
            </Link>
          </div>
          <p className="mt-3 text-[14px] text-neutral-500">Best on a laptop or desktop in Chrome or Safari, with sound on.</p>
        </section>

        <section className="mt-16 grid gap-4 sm:grid-cols-3">
          {[
            ["♿", "Settings that travel", "Voice guidance, text size, high contrast, captions, language and extra time switch on at every kiosk, then switch off for the next customer."],
            ["🔒", "You approve every detail", "Kiosks ask; your phone answers. A card tap uses rules you set in advance. Sensitive numbers stay masked on screen."],
            ["📱💳", "Phone or card, same profile", "Both carry only a token. Lose either one and your information is still safe on the server."],
          ].map(([icon, title, body]) => (
            <div key={title} className="rounded-3xl bg-white p-6 shadow-sm">
              <p aria-hidden className="text-[30px]">
                {icon}
              </p>
              <h2 className="mt-3 text-[19px] font-bold">{title}</h2>
              <p className="mt-2 text-[15px] leading-6 text-neutral-600">{body}</p>
            </div>
          ))}
        </section>

        <section className="mt-16">
          <h2 className="text-[28px] font-bold">Task flows</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {TASKS.map((t) => (
              <div key={t.title} className="rounded-3xl bg-white p-6 shadow-sm">
                <h3 className="text-[17px] font-bold">{t.title}</h3>
                <p className="text-[13px] font-medium text-brand">{t.where}</p>
                <ol className="mt-3 list-decimal space-y-1 pl-5 text-[15px] leading-6 text-neutral-600">
                  {t.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-16 rounded-3xl bg-white p-6 shadow-sm">
          <h2 className="text-[20px] font-bold">Using two real devices</h2>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-[15px] leading-6 text-neutral-600">
            <li>
              On a laptop, open <code className="rounded bg-neutral-100 px-1">/kiosk</code> and note the station code in the top right.
            </li>
            <li>
              On your phone, open <code className="rounded bg-neutral-100 px-1">/phone</code>, finish setup, then go to Settings → Demo tools and enter the code.
            </li>
            <li>Tap “Tap to a kiosk” on the phone. The laptop kiosk switches to your settings.</li>
          </ol>
        </section>

        <footer className="mt-16 pb-6 text-[13px] text-neutral-500">
          Prototype with demo data only. NFC and Apple Wallet are simulated. Team: Yogesh Karthikeyan, Rishal Charles, Falih Faizal, Colton Helms, Alex Butticaz.
        </footer>
      </div>
    </div>
  );
}
