"use client";

import Link from "next/link";
import { useState } from "react";
import type { LessonInfo } from "@/lib/lessons";
import { daysBetween, dueCards, today, useProgress, type Card } from "@/lib/progress";
import { btn, card, ghost, Page } from "@/components/ui";

function whenLabel(day: string) {
  const n = daysBetween(today(), day);
  if (n <= 1) return "Tomorrow";
  if (n < 7) return new Date(`${day}T12:00:00`).toLocaleDateString("en", { weekday: "long" });
  return n < 14 ? "Next week" : `In ${Math.round(n / 7)} weeks`;
}

export default function Review({ catalog, practice }: { catalog: Record<string, LessonInfo>; practice?: string }) {
  const cards = useProgress((s) => s.cards);
  const answerCard = useProgress((s) => s.answerCard);
  const [queue] = useState<string[]>(() => (practice ? cards.filter((c) => c.lessonId === practice) : dueCards(cards)).map((c) => c.id));
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  const current: Card | undefined = cards.find((c) => c.id === queue[i]);
  const upcoming = Object.entries(
    cards.filter((c) => c.due > today()).reduce<Record<string, Card[]>>((m, c) => {
      const k = whenLabel(c.due);
      (m[k] ??= []).push(c);
      return m;
    }, {}),
  ).slice(0, 4);
  const mistakes = cards.filter((c) => c.misses > 0).sort((a, b) => b.misses - a.misses).slice(0, 5);

  const answer = (k: number) => {
    if (!current || pick !== null) return;
    setPick(k);
    const right = k === current.correct;
    if (right) setScore((x) => x + 1);
    answerCard(current.id, right);
  };

  return (
    <Page title={practice ? `Practice: ${catalog[practice]?.title ?? "lesson"}` : "Review"} wide>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          {current ? (
            <>
              <p className="mb-3 text-[13px] text-mute">Card {i + 1} of {queue.length}. Each card comes back just before you’d forget it, and sooner if you get it wrong.</p>
              <div className={card}>
                <div className="mb-1 text-[13px] font-semibold text-accent">{catalog[current.lessonId]?.title ?? current.lessonId}{current.misses ? ` · missed ${current.misses}×` : ""}</div>
                <p className="mb-3 text-lg font-semibold">{current.q}</p>
                {current.answers.map((a, k) => (
                  <button key={k} disabled={pick !== null} onClick={() => answer(k)}
                    className={`mb-2 block min-h-[52px] w-full rounded-[14px] border-2 px-3.5 py-3 text-left ${pick === null ? "border-line bg-bg" : k === current.correct ? "border-ok bg-ok-tint" : k === pick ? "border-bad bg-bad-tint" : "border-line bg-bg"}`}>
                    {pick !== null && k === current.correct ? "✓ " : pick === k ? "✗ " : ""}{a}
                  </button>
                ))}
                {pick !== null && (
                  <div className="mt-2">
                    <p className="mb-3 text-soft"><strong className="text-ink">{pick === current.correct ? "Correct. " : "Not quite. "}</strong>{current.why}</p>
                    <button className={btn} onClick={() => { setI((x) => x + 1); setPick(null); }}>{i + 1 < queue.length ? "Next card" : "Finish"}</button>
                  </div>
                )}
              </div>
            </>
          ) : queue.length ? (
            <div className={`${card} text-center`}>
              <div className="font-display text-5xl font-bold text-gold">{score}/{queue.length}</div>
              <p className="mt-1 text-soft">{score === queue.length ? "All correct. These cards now wait longer before coming back." : "The ones you missed come back tomorrow."}</p>
              <Link href="/" className={`${btn} mt-4`}>Back home</Link>
            </div>
          ) : (
            <div className={card}>
              <div className="font-display text-xl font-bold">You’re all caught up</div>
              <p className="mt-1 text-soft">{cards.length ? "Nothing is due today. Cards come back on the days listed here." : "Finish a lesson and its quiz questions start coming back here."}</p>
              <Link href="/" className={`${ghost} mt-4`}>Find a lesson</Link>
            </div>
          )}

          {mistakes.length > 0 && (
            <section className="mt-6">
              <h2 className="font-display text-lg font-bold">Your mistakes</h2>
              <p className="mb-2 text-[13px] text-mute">Replay the lesson where it went wrong, then try again.</p>
              <div className="space-y-2">
                {mistakes.map((c) => (
                  <div key={c.id} className={`flex items-center gap-3 ${card} py-3`}>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-semibold text-accent">{catalog[c.lessonId]?.title}</div>
                      <div className="truncate text-sm">{c.q}</div>
                      <div className="text-xs text-bad">missed {c.misses}×</div>
                    </div>
                    <Link href={`/learn/${c.lessonId}`} className="shrink-0 rounded-xl border border-line px-3 py-2 text-sm font-semibold">Replay</Link>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-3">
          <div className={card}>
            <div className="mb-2 font-bold">Coming up</div>
            {upcoming.length ? (
              <ul className="space-y-2 text-sm">
                {upcoming.map(([when, cs]) => (
                  <li key={when} className="flex justify-between gap-3"><span>{when}</span><span className="text-right text-mute">{cs.length} {cs.length === 1 ? "card" : "cards"} · {[...new Set(cs.map((c) => catalog[c.lessonId]?.title).filter(Boolean))].join(", ")}</span></li>
                ))}
              </ul>
            ) : <p className="text-sm text-mute">Nothing scheduled yet.</p>}
          </div>
          <div className={card}>
            <div className="mb-1 font-bold">How review works</div>
            <p className="text-sm text-soft">Questions you got right come back after 3 days, then 7, 21 and 60. Get one wrong and it comes back tomorrow. Spacing them out like this is what makes things stick.</p>
          </div>
        </aside>
      </div>
    </Page>
  );
}
