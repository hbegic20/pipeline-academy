"use client";

import Link from "next/link";
import type { LessonInfo } from "@/lib/lessons";
import { useProgress } from "@/lib/progress";
import { topicsOf, trackById } from "@/lib/tracks";
import { Page, Progress } from "@/components/ui";

export default function TrackTree({ trackId, catalog }: { trackId: string; catalog: Record<string, LessonInfo> }) {
  const completed = useProgress((s) => s.completed);
  const track = trackById(trackId)!;
  const all = topicsOf(track);
  const done = all.filter((x) => completed[x.id]).length;
  const nowId = all.find((x) => catalog[x.id] && !completed[x.id])?.id;

  return (
    <Page title={track.name} kicker={<Link href="/" className="text-sky">‹ Home</Link>}>
      <p className="-mt-3 mb-2 text-soft">{track.tagline}</p>
      <div className="mb-6 flex items-center gap-3 text-sm text-mute"><Progress value={(done / all.length) * 100} color={track.color} className="flex-1" />{done} of {all.length} topics</div>
      {track.sections.map((sec, si) => {
        const d = sec.topics.filter((x) => completed[x.id]).length;
        return (
          <section key={sec.name} className="mb-6">
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="font-display text-lg font-bold">{si + 1}. {sec.name}</h2>
              <span className="text-[13px] text-mute">{d}/{sec.topics.length}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {sec.topics.map((x) => {
                const lesson = catalog[x.id];
                const state = completed[x.id] ? "done" : x.id === nowId ? "now" : lesson ? "open" : "soon";
                const cls = {
                  done: "border-[#2f5d4d]",
                  now: "border-accent shadow-[0_0_0_3px_rgba(255,90,60,0.2)]",
                  open: "border-line",
                  soon: "border-line opacity-60",
                }[state];
                const label = {
                  done: <em className="text-ok">✓ Completed{lesson ? " · replay" : ""}</em>,
                  now: <em className="text-accent">▶ Start lesson · {lesson?.minutes} min</em>,
                  open: <em className="text-ink">▶ Play · {lesson?.minutes} min</em>,
                  soon: <em className="text-mute">Coming soon</em>,
                }[state];
                const body = (
                  <>
                    <span className="block text-sm font-semibold">{x.name}</span>
                    <span className="mt-0.5 block text-xs leading-snug text-mute">{x.blurb}</span>
                    <span className="mt-1 block text-xs font-semibold not-italic [&_em]:not-italic">{label}</span>
                  </>
                );
                return lesson ? (
                  <Link key={x.id} href={`/learn/${x.id}`} className={`min-h-16 rounded-[14px] border-2 bg-surface px-3 py-2.5 ${cls}`}>{body}</Link>
                ) : (
                  <div key={x.id} className={`min-h-16 rounded-[14px] border-2 bg-surface px-3 py-2.5 ${cls}`}>{body}</div>
                );
              })}
            </div>
          </section>
        );
      })}
    </Page>
  );
}
