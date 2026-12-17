import Link from "next/link";

export const btn = "flex min-h-[50px] w-full items-center justify-center rounded-[14px] bg-accent px-4 font-bold text-accent-ink disabled:opacity-40";
export const ghost = "flex min-h-[50px] w-full items-center justify-center rounded-[14px] border border-line px-4 font-bold disabled:opacity-40";
export const card = "rounded-2xl border border-line bg-surface p-4";

export const FILL = { ok: "bg-ok", sky: "bg-sky", gold: "bg-gold" } as const;

export function Page({ title, kicker, children, wide }: { title: string; kicker?: React.ReactNode; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={`mx-auto px-4 py-6 lg:px-8 lg:py-8 ${wide ? "max-w-6xl" : "max-w-3xl"}`}>
      {kicker && <div className="text-[13px] text-mute">{kicker}</div>}
      <h1 className="mb-5 font-display text-[26px] font-bold leading-tight">{title}</h1>
      {children}
    </div>
  );
}

export function Progress({ value, color = "ok", className = "" }: { value: number; color?: keyof typeof FILL; className?: string }) {
  return (
    <div className={`h-2 overflow-hidden rounded-full bg-deep ${className}`}>
      <div className={`h-full rounded-full ${FILL[color]}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Ring({ value }: { value: number }) {
  const c = 2 * Math.PI * 26;
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
      <circle cx="32" cy="32" r="26" fill="none" stroke="var(--color-line)" strokeWidth="7" />
      {value > 0 && <circle cx="32" cy="32" r="26" fill="none" stroke="var(--color-ok)" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${c * Math.min(1, value)} ${c}`} transform="rotate(-90 32 32)" />}
    </svg>
  );
}

export function Week({ days }: { days: { day: string; label: string; count: number }[] }) {
  const max = Math.max(3, ...days.map((d) => d.count));
  return (
    <div className="flex h-28 items-end gap-2" role="img" aria-label={`Lessons per day this week: ${days.map((d) => d.count).join(", ")}`}>
      {days.map((d, i) => (
        <div key={d.day} className="flex flex-1 flex-col items-center gap-1">
          <span className="text-[11px] text-mute">{d.count || ""}</span>
          <div className={`w-full rounded-md ${i === days.length - 1 ? "bg-accent" : "bg-sky"}`} style={{ height: `${Math.max(4, (d.count / max) * 72)}px`, opacity: d.count ? 1 : 0.25 }} />
          <span className="text-xs text-mute">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function RowLink({ href, children, className = "" }: { href: string; children: React.ReactNode; className?: string }) {
  return <Link href={href} className={`flex items-center gap-3 ${card} ${className}`}>{children}<span aria-hidden="true" className="ml-auto text-mute">›</span></Link>;
}
