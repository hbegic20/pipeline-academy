"use client";

import Link from "next/link";
import { useProgress } from "@/lib/progress";
import { card, ghost, Page } from "@/components/ui";

export default function Notebook() {
  const notes = useProgress((s) => s.notes);
  return (
    <Page title="Notebook">
      <p className="-mt-3 mb-4 text-[13px] text-mute">The one thing to remember from each lesson, saved when you finish it.</p>
      {notes.length ? (
        <div className="space-y-2">
          {[...notes].reverse().map((n) => (
            <Link key={n.lessonId} href={`/learn/${n.lessonId}`} className={`block ${card}`}>
              <div className="flex items-baseline justify-between gap-3"><span className="font-semibold">{n.title}</span><span className="text-xs text-mute">{new Date(`${n.at}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span></div>
              <p className="mt-1 font-mono text-[13px] leading-relaxed text-soft">{n.text}</p>
              {n.mine && <p className="mt-2 border-l-2 border-sky pl-2 text-sm text-soft"><span className="text-xs font-semibold text-sky">In your words</span><br />{n.mine}</p>}
            </Link>
          ))}
        </div>
      ) : (
        <div className={card}>
          <p className="text-soft">Your notebook is empty. Finish a lesson and its key idea is saved here.</p>
          <Link href="/" className={`${ghost} mt-4`}>Find a lesson</Link>
        </div>
      )}
    </Page>
  );
}
