import { lastDigits } from "@/lib/client";

export function WalletCard({ name, token, compact }: { name: string; token: string; compact?: boolean }) {
  return (
    <div
      role="img"
      aria-label={`AccessTap card for ${name}, ending in ${lastDigits(token).toUpperCase().split("").join(" ")}`}
      className={`relative w-full overflow-hidden rounded-[18px] bg-[linear-gradient(135deg,#3b2fc9_0%,#2a56d6_45%,#0e7c86_100%)] text-white shadow-[0_12px_30px_rgba(59,47,201,0.35)] ${compact ? "aspect-[1.75] p-4" : "aspect-[1.586] p-5"}`}
    >
      <div aria-hidden className="absolute -top-16 -right-10 h-48 w-48 rounded-full bg-white/10" />
      <div aria-hidden className="absolute -bottom-20 -left-8 h-44 w-44 rounded-full bg-white/[0.07]" />
      <div className="relative flex h-full flex-col justify-between">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[20px] font-bold tracking-tight">AccessTap</p>
            <p className="text-[12px] text-white/80">Accessible kiosk pass</p>
          </div>
          <svg aria-hidden width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M8.5 16.5a6 6 0 0 0 0-9" />
            <path d="M12 19a10 10 0 0 0 0-14" />
            <path d="M15.5 21.5a13.5 13.5 0 0 0 0-19" />
          </svg>
        </div>
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.12em] text-white/70">Card holder</p>
            <p className="text-[17px] font-semibold">{name}</p>
          </div>
          <p className="font-mono text-[15px] tracking-widest text-white/90">•••• {lastDigits(token).toUpperCase()}</p>
        </div>
      </div>
    </div>
  );
}
