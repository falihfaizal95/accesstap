export function Logo({ size = 32 }: { size?: number }) {
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden className="grid place-items-center rounded-[10px] bg-gradient-to-br from-brand to-brand-2 text-white" style={{ width: size, height: size }}>
        <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <path d="M8.5 16.5a6 6 0 0 0 0-9" />
          <path d="M12 19a10 10 0 0 0 0-14" />
          <path d="M15.5 21.5a13.5 13.5 0 0 0 0-19" />
        </svg>
      </span>
      <span className="text-[18px] font-bold tracking-tight">AccessTap</span>
    </span>
  );
}
