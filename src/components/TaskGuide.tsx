export const TASKS = [
  {
    title: "Task 1 · Set up your accessibility settings",
    where: "Phone",
    steps: [
      "Finish onboarding and add the card to Wallet (first visit only).",
      "Wallet tab → “Change accessibility settings”.",
      "Pick Extra large text, turn on Voice guidance and High contrast, try the voice sample.",
      "Tap Save changes and look for the confirmation.",
    ],
  },
  {
    title: "Task 2 · Use any store's kiosk with your settings",
    where: "Phone + BurgerHub, then FreshMart",
    steps: [
      "Pick BurgerHub above the kiosk. On the phone, tap “Tap to a kiosk”, or double-click the phone's side button (like Apple Pay) from any screen.",
      "The kiosk switches to your settings. Approve sharing your name and allergies on the phone.",
      "Order: notice the instant “Added” feedback, the allergy warning and the duplicate check. Pay.",
      "Switch to FreshMart and tap again: same settings, a different store, zero setup.",
    ],
  },
  {
    title: "Task 3 · Private check-in, nothing said out loud",
    where: "Phone + Riverside Clinic",
    steps: [
      "Pick Riverside Clinic and tap your phone.",
      "Approve name, birthday, insurance and phone on the phone (try “Always allow”).",
      "Confirm your masked details on the kiosk and check in.",
      "Open the phone's Activity tab: every store and exactly what it received.",
    ],
  },
  {
    title: "Bonus · Physical card at an ATM",
    where: "Peach State Bank",
    steps: [
      "Pick Peach State Bank and click the reader under the kiosk screen to tap the physical card.",
      "Same profile loads. The phone gets a “card used” alert.",
      "PIN digits are never spoken aloud.",
    ],
  },
];

export function TaskGuide({ onClose }: { onClose?: () => void }) {
  return (
    <div className="h-full overflow-y-auto bg-white p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-[22px] font-bold">Try the task flows</h2>
          <p className="mt-1 text-[14px] text-neutral-500">The phone and the kiosk talk through the AccessTap backend, just like two real devices.</p>
        </div>
        {onClose && (
          <button onClick={onClose} aria-label="Close guide" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-neutral-100 text-[18px]">
            ✕
          </button>
        )}
      </div>
      <ol className="mt-5 space-y-5">
        {TASKS.map((t) => (
          <li key={t.title} className="rounded-2xl border border-neutral-200 p-4">
            <p className="text-[16px] font-bold">{t.title}</p>
            <p className="mb-2 text-[13px] font-medium text-brand">{t.where}</p>
            <ol className="list-decimal space-y-1 pl-5 text-[14px] leading-5 text-neutral-700">
              {t.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </li>
        ))}
      </ol>
      <p className="mt-5 text-[13px] leading-5 text-neutral-500">
        Turn your sound on: kiosks read screens aloud when Voice guidance is on. NFC and Wallet are simulated because a web page can&apos;t use the phone&apos;s NFC chip.
      </p>
    </div>
  );
}
