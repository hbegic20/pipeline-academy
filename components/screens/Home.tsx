"use client";

import Link from "next/link";
import type { LessonInfo } from "@/lib/lessons";
import { dueCards, lessonsOn, masteryOf, streakOf, today, useProgress, weekOf } from "@/lib/progress";
import { TRACKS, topicsOf, trackById } from "@/lib/tracks";
import { btn, card, Progress, Ring, RowLink, Week } from "@/components/ui";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default function Home({ catalog }: { catalog: Record<string, LessonInfo> }) {
  const s = useProgress();
  const mine = s.tracks.map(trackById).filter((t) => !!t);
  const streak = streakOf(s.log);
  const doneToday = lessonsOn(s.log, today());
  const due = dueCards(s.cards);

  const resume = s.current && catalog[s.current.lessonId] && !s.completed[s.current.lessonId] ? s.current : null;
  const pool = [...mine, ...TRACKS.filter((t) => !mine.includes(t))].flatMap(topicsOf).filter((x) => catalog[x.id]);
  const nextId = resume?.lessonId ?? pool.find((x) => !s.completed[x.id])?.id;
  const next = nextId ? catalog[nextId] : null;

  const weakest = Object.keys(s.completed)
    .filter((id) => catalog[id] && masteryOf(id, s.completed, s.cards) === "Learning")
    .sort((a, b) => s.cards.filter((c) => c.lessonId === b).reduce((n, c) => n + c.misses, 0) - s.cards.filter((c) => c.lessonId === a).reduce((n, c) => n + c.misses, 0))[0];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 lg:px-8 lg:py-8">
      <div className="flex items-start gap-3">
        <div className="flex-1">
          <div className="text-[13px] text-mute">{new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</div>
          <h1 className="font-display text-[26px] font-bold leading-tight">{greeting()}{s.name ? `, ${s.name}` : ""}</h1>
        </div>
        <span className="rounded-full border border-line bg-surface px-3 py-1 text-[13px] font-semibold lg:hidden">🔥 {streak} {streak === 1 ? "day" : "days"}</span>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-6">
        <div className="space-y-3">
          <div className={`flex items-center gap-3 ${card}`}>
            <Ring value={doneToday / s.goal} />
            <div>
              <div className="font-bold">Daily goal: {Math.min(doneToday, s.goal)} of {s.goal} lessons</div>
              <div className="text-[13px] text-mute">
                {doneToday >= s.goal ? "Goal reached. Anything more is a bonus." : doneToday === 0 ? (streak ? "Play one lesson today to keep your streak." : "Play one lesson to start a streak.") : `${s.goal - doneToday} more to finish today’s goal.`}
              </div>
            </div>
          </div>

          {next ? (
            <div className="overflow-hidden rounded-2xl border-2 border-accent bg-surface">
              <div className="bg-[radial-gradient(ellipse_at_50%_40%,var(--color-stage-glow),var(--color-bg)_75%)] px-4 pb-3 pt-4">
                <div className="text-[13px] font-semibold text-accent">{resume ? `Continue · step ${resume.step + 1} of 5` : s.completed[next.id] ? "Play again" : "Next lesson"}</div>
                <div className="font-display text-xl font-bold">{next.title}</div>
                <div className="text-sm text-soft">{next.summary}</div>
                <div className="mt-1 text-xs text-mute">{trackById(next.track)?.name} · {next.minutes} min · +{next.xp} XP</div>
              </div>
              <div className="p-4 pt-3"><Link href={`/learn/${next.id}`} className={btn}>{resume ? "Continue lesson" : "Start lesson"}</Link></div>
            </div>
          ) : (
            <div className={card}>You’ve played every lesson that’s ready. New ones are on the way; your reviews keep them fresh meanwhile.</div>
          )}

          <RowLink href="/review" className="lg:hidden">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#3a3218] font-bold text-gold">{due.length}</span>
            <span>
              <span className="block font-bold">{due.length ? `Review due: ${due.length} ${due.length === 1 ? "card" : "cards"}, about ${Math.max(1, Math.round(due.length * 0.7))} min` : "No reviews due"}</span>
              <span className="block text-[13px] text-mute">{due.length ? [...new Set(due.map((c) => catalog[c.lessonId]?.title).filter(Boolean))].join(", ") : "Finished lessons come back here just before you’d forget them."}</span>
            </span>
          </RowLink>

          <section className="pt-2">
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="font-display text-[17px] font-bold">Your tracks</h2>
              <Link href="/profile" className="text-sm text-sky">Change</Link>
            </div>
            <div className="space-y-2">
              {mine.map((t) => {
                const all = topicsOf(t);
                const done = all.filter((x) => s.completed[x.id]).length;
                const upcoming = all.filter((x) => catalog[x.id] || s.completed[x.id]).slice(0, 4);
                return (
                  <Link key={t.id} href={`/tracks/${t.id}`} className={`block ${card}`}>
                    <div className="flex justify-between text-sm"><span className="font-semibold">{t.name}</span><span className="text-mute">{done} of {all.length} topics</span></div>
                    <Progress value={(done / all.length) * 100} color={t.color} className="mt-1.5" />
                    <div className="mt-2 hidden flex-wrap gap-1.5 lg:flex">
                      {upcoming.map((x) => (
                        <span key={x.id} className={`rounded-full border px-2.5 py-0.5 text-xs ${s.completed[x.id] ? "border-ok/40 text-ok" : "border-accent text-ink"}`}>{s.completed[x.id] ? "✓" : "▶"} {x.name}</span>
                      ))}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>

        <div className="hidden space-y-3 lg:block">
          <RowLink href="/review">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#3a3218] font-bold text-gold">{due.length}</span>
            <span>
              <span className="block font-bold">{due.length ? `Review due: ${due.length} ${due.length === 1 ? "card" : "cards"}` : "No reviews due"}</span>
              <span className="block text-[13px] text-mute">{due.length ? `About ${Math.max(1, Math.round(due.length * 0.7))} minutes` : "You’re all caught up"}</span>
            </span>
          </RowLink>
          {weakest && (
            <div className={card}>
              <div className="font-bold">Weakest skill: {catalog[weakest].title}</div>
              <p className="mb-3 text-[13px] text-mute">A short practice round mixes it with what you already know.</p>
              <Link href={`/review?practice=${weakest}`} className={btn}>Practise now</Link>
            </div>
          )}
          <div className={card}>
            <div className="mb-2 font-bold">This week <span className="text-[13px] font-normal text-mute">· lessons per day</span></div>
            <Week days={weekOf(s.log)} />
          </div>
          {s.notes.length > 0 && (
            <div className={card}>
              <div className="mb-2 flex items-baseline justify-between"><span className="font-bold">From your notebook</span><Link href="/notebook" className="text-sm text-sky">All</Link></div>
              <ul className="space-y-2">
                {s.notes.slice(-3).reverse().map((n) => (
                  <li key={n.lessonId} className="text-sm"><div className="font-semibold">{n.title}</div><div className="line-clamp-2 font-mono text-xs text-soft">{n.text}</div></li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
