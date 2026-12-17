"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { levelOf, streakOf, useHydrated, useProgress } from "@/lib/progress";

const ICONS = {
  learn: "M4 19V7l8-4 8 4v12M9 19v-6h6v6",
  review: "M4 12a8 8 0 1 0 3-6.2M4 4v5h5",
  progress: "M5 19V11M12 19V5M19 19v-9",
  notebook: "M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6zM6 3v18M10 8h5M10 12h5",
  profile: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6",
};
const NAV: { href: string; label: string; icon: keyof typeof ICONS; mobile: boolean }[] = [
  { href: "/", label: "Learn", icon: "learn", mobile: true },
  { href: "/review", label: "Review", icon: "review", mobile: true },
  { href: "/progress", label: "Progress", icon: "progress", mobile: true },
  { href: "/notebook", label: "Notebook", icon: "notebook", mobile: false },
  { href: "/profile", label: "Profile", icon: "profile", mobile: true },
];

function Icon({ d }: { d: string }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
}

const active = (path: string, href: string) => (href === "/" ? path === "/" || path.startsWith("/tracks") : path.startsWith(href));

export default function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const ready = useHydrated();
  const onboarded = useProgress((s) => s.onboarded);
  const xp = useProgress((s) => s.xp);
  const log = useProgress((s) => s.log);

  useEffect(() => { if (ready && !onboarded) router.replace("/start"); }, [ready, onboarded, router]);
  if (!ready || !onboarded) return <div className="grid min-h-dvh place-items-center text-sm text-mute">Loading…</div>;

  const streak = streakOf(log);
  return (
    <div className="min-h-dvh lg:flex">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-line bg-deep p-4 lg:flex">
        <div className="mb-6 px-2 font-display text-lg font-bold">StackQuest</div>
        <nav className="flex flex-col gap-1">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 font-semibold ${active(path, n.href) ? "bg-surface text-ink" : "text-mute hover:text-ink"}`}>
              <Icon d={ICONS[n.icon]} />{n.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto space-y-2 px-2 text-sm">
          <div className="font-semibold">🔥 {streak}-day streak</div>
          <div className="text-mute">{xp.toLocaleString("en")} XP · {levelOf(xp).title}</div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 pb-24 lg:pb-0">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-deep pb-[env(safe-area-inset-bottom)] lg:hidden">
        {NAV.filter((n) => n.mobile).map((n) => (
          <Link key={n.href} href={n.href} className={`flex min-h-[60px] flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${active(path, n.href) ? "text-ink" : "text-mute"}`}>
            <Icon d={ICONS[n.icon]} />{n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
