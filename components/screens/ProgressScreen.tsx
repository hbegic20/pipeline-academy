"use client";

import Link from "next/link";
import type { LessonInfo } from "@/lib/lessons";
import { masteryOf, streakOf, useProgress, weekOf, type Mastery } from "@/lib/progress";
import { TRACKS, topicsOf } from "@/lib/tracks";
import { btn, card, Page, Week } from "@/components/ui";

const TONE: Record<Mastery, string> = { Mastered: "text-ok border-ok/50", Solid: "text-sky border-sky/50", Learning: "text-gold border-gold/50", New: "text-mute border-line" };

export default function ProgressScreen({ catalog }: { catalog: Record<string, LessonInfo> }) {
  const s = useProgress();
  const mastered = Object.keys(s.completed).filter((id) => masteryOf(id, s.completed, s.cards) === "Mastered").length;
  const accuracy = s.answered.total ? Math.round((s.answered.right / s.answered.total) * 100) : null;
  const stats = [
    [Object.keys(s.completed).length, "lessons completed"],
    [accuracy === null ? "–" : `${accuracy}%`, "quiz accuracy"],
    [streakOf(s.log), "day streak"],
    [mastered, "skills mastered"],
  ] as const;
  const learning = Object.keys(s.completed).filter((id) => catalog[id] && masteryOf(id, s.completed, s.cards) === "Learning");
  const weakest = learning.sort((a, b) => s.cards.filter((c) => c.lessonId === b).reduce((n, c) => n + c.misses, 0) - s.cards.filter((c) => c.lessonId === a).reduce((n, c) => n + c.misses, 0))[0];

  return (
    <Page title="Progress" wide>
      <p className="-mt-3 mb-4 text-[13px] text-mute">Mastery comes from your quiz and review answers, not just finished lessons.</p>
      <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {stats.map(([v, l]) => (
          <div key={l} className={`${card} py-3`}><div className="font-display text-3xl font-bold">{v}</div><div className="text-[13px] text-mute">{l}</div></div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section>
          <h2 className="mb-2 font-display text-lg font-bold">Skill mastery</h2>
          <div className="space-y-4">
            {TRACKS.filter((t) => s.tracks.includes(t.id) || topicsOf(t).some((x) => s.completed[x.id])).map((t) => {
              const topics = topicsOf(t).filter((x) => catalog[x.id] || s.completed[x.id]);
              return (
                <div key={t.id} className={card}>
                  <div className="mb-2 font-semibold">{t.name}</div>
                  {topics.length ? (
                    <ul className="divide-y divide-line">
                      {topics.map((x) => {
                        const m = masteryOf(x.id, s.completed, s.cards);
                        return (
                          <li key={x.id} className="flex min-h-11 items-center justify-between gap-3 text-sm">
                            <Link href={`/learn/${x.id}`} className="hover:underline">{x.name}</Link>
                            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TONE[m]}`}>{m}</span>
                          </li>
                        );
                      })}
                    </ul>
                  ) : <p className="text-sm text-mute">No lessons ready in this track yet.</p>}
                </div>
              );
            })}
          </div>
        </section>
        <aside className="space-y-3">
          <div className={card}>
            <div className="mb-2 font-bold">This week <span className="text-[13px] font-normal text-mute">· lessons per day</span></div>
            <Week days={weekOf(s.log)} />
          </div>
          {weakest && (
            <div className={card}>
              <div className="font-bold">Weakest: {catalog[weakest].title}</div>
              <p className="mb-3 text-[13px] text-mute">A short practice round goes over its questions again.</p>
              <Link href={`/review?practice=${weakest}`} className={btn}>Practise</Link>
            </div>
          )}
        </aside>
      </div>
    </Page>
  );
}
