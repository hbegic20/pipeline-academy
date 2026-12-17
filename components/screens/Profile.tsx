"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { levelOf, streakOf, useProgress, type Experience } from "@/lib/progress";
import { TRACKS } from "@/lib/tracks";
import { card, ghost, Page, Progress } from "@/components/ui";

const EXPERIENCE: Experience[] = ["new", "junior", "mid", "senior"];

export default function Profile() {
  const s = useProgress();
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const lvl = levelOf(s.xp);
  const toggle = (id: string) => {
    const next = s.tracks.includes(id) ? s.tracks.filter((x) => x !== id) : [...s.tracks, id];
    if (next.length) s.update({ tracks: next });
  };

  return (
    <Page title="Profile">
      <div className={`${card} mb-4`}>
        <label className="text-[13px] text-mute" htmlFor="name">Your name</label>
        <input id="name" value={s.name} onChange={(e) => s.update({ name: e.target.value })} placeholder="First name" className="mt-1 block min-h-11 w-full rounded-xl border border-line bg-bg px-3" />
        <div className="mt-4 flex items-baseline justify-between"><span className="font-display text-xl font-bold">{lvl.title}</span><span className="text-sm text-mute">{s.xp.toLocaleString("en")} XP · 🔥 {streakOf(s.log)}</span></div>
        {lvl.next && (
          <>
            <Progress value={((s.xp - lvl.from) / (lvl.next.at - lvl.from)) * 100} color="gold" className="mt-2" />
            <div className="mt-1 text-xs text-mute">{(lvl.next.at - s.xp).toLocaleString("en")} XP to {lvl.next.title}</div>
          </>
        )}
      </div>

      <h2 className="mb-2 font-display text-lg font-bold">Tracks</h2>
      <div className="mb-4 space-y-2">
        {TRACKS.map((t) => {
          const on = s.tracks.includes(t.id);
          return (
            <button key={t.id} onClick={() => toggle(t.id)} aria-pressed={on} className={`flex w-full items-center gap-3 rounded-[14px] border-2 px-3.5 py-3 text-left ${on ? "border-ok bg-ok-tint" : "border-line bg-surface"}`}>
              <span className="flex-1"><span className="block font-bold">{t.name}</span><span className="block text-[13px] text-mute">{t.tagline}</span></span>
              <span className={`text-xs font-semibold ${on ? "text-ok" : "text-mute"}`}>{on ? "✓ On" : "Add"}</span>
            </button>
          );
        })}
      </div>

      <h2 className="mb-2 font-display text-lg font-bold">Settings</h2>
      <div className={`${card} mb-4 space-y-4`}>
        <div>
          <div className="mb-1.5 text-sm font-semibold">Daily goal</div>
          <div className="flex gap-1 rounded-xl bg-deep p-1">
            {[1, 2, 3, 5].map((g) => (
              <button key={g} onClick={() => s.update({ goal: g })} className={`min-h-11 flex-1 rounded-lg text-sm font-semibold ${s.goal === g ? "bg-sky text-[#06131f]" : "text-mute"}`}>{g} {g === 1 ? "lesson" : "lessons"}</button>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-1.5 text-sm font-semibold">Experience</div>
          <div className="flex gap-1 rounded-xl bg-deep p-1">
            {EXPERIENCE.map((e) => (
              <button key={e} onClick={() => s.update({ experience: e })} className={`min-h-11 flex-1 rounded-lg text-sm font-semibold capitalize ${s.experience === e ? "bg-sky text-[#06131f]" : "text-mute"}`}>{e}</button>
            ))}
          </div>
        </div>
        <Link href="/notebook" className="block text-sm text-sky lg:hidden">Open your notebook ›</Link>
      </div>

      <div className={card}>
        <div className="font-semibold">Progress is saved in this browser</div>
        <p className="mb-3 text-[13px] text-mute">Accounts and sync across devices come later. Clearing your browser data clears your progress.</p>
        {confirm ? (
          <div className="flex gap-2">
            <button className={ghost} onClick={() => setConfirm(false)}>Keep it</button>
            <button className="flex min-h-[50px] w-full items-center justify-center rounded-[14px] border border-bad font-bold text-bad" onClick={() => { s.reset(); router.replace("/start"); }}>Yes, reset</button>
          </div>
        ) : (
          <button className={ghost} onClick={() => setConfirm(true)}>Reset all progress</button>
        )}
      </div>
    </Page>
  );
}
