"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useHydrated, useProgress, type Experience } from "@/lib/progress";
import { TRACKS, topicsOf } from "@/lib/tracks";
import { btn } from "@/components/ui";

const EXPERIENCE: { id: Experience; label: string }[] = [
  { id: "new", label: "New" }, { id: "junior", label: "Junior" }, { id: "mid", label: "Mid" }, { id: "senior", label: "Senior" },
];

export default function Onboarding() {
  const router = useRouter();
  const ready = useHydrated();
  const onboarded = useProgress((s) => s.onboarded);
  const onboard = useProgress((s) => s.onboard);
  const [tracks, setTracks] = useState<string[]>(["devops"]);
  const [experience, setExperience] = useState<Experience>("junior");
  const [name, setName] = useState("");

  useEffect(() => { if (ready && onboarded) router.replace("/"); }, [ready, onboarded, router]);
  const toggle = (id: string) => setTracks((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));

  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 pb-10">
      <div className="-mx-4 mb-2 grid h-40 place-items-center bg-[radial-gradient(ellipse_at_50%_40%,var(--color-stage-glow),var(--color-bg)_70%)]">
        <span className="rounded-lg border border-line bg-bg/90 px-2 py-0.5 text-xs font-semibold">StackQuest</span>
      </div>
      <h1 className="mb-2 font-display text-[28px] font-bold leading-tight">What do you want to get better at?</h1>
      <p className="mb-3 text-soft">Pick one or more tracks. You can change them later.</p>
      {TRACKS.map((t) => {
        const on = tracks.includes(t.id);
        return (
          <button key={t.id} onClick={() => toggle(t.id)} aria-pressed={on} className={`mb-2 flex w-full items-center gap-3 rounded-[14px] border-2 px-3.5 py-3 text-left ${on ? "border-ok bg-ok-tint" : "border-line bg-surface"}`}>
            <span className="flex-1"><span className="block font-bold">{t.name}</span><span className="block text-[13px] text-mute">{t.tagline}</span></span>
            <span className={`whitespace-nowrap text-xs font-semibold ${on ? "text-ok" : "text-mute"}`}>{on ? "✓ Selected" : `${topicsOf(t).length} topics`}</span>
          </button>
        );
      })}
      <div className="mb-1.5 mt-3 font-semibold">Your experience</div>
      <div className="mb-3 flex gap-1 rounded-xl bg-deep p-1">
        {EXPERIENCE.map((e) => (
          <button key={e.id} onClick={() => setExperience(e.id)} aria-pressed={experience === e.id} className={`min-h-11 flex-1 rounded-lg text-[13px] font-semibold ${experience === e.id ? "bg-sky text-[#06131f]" : "text-mute"}`}>{e.label}</button>
        ))}
      </div>
      <label className="mb-1.5 block font-semibold" htmlFor="name">Your first name <span className="font-normal text-mute">(optional)</span></label>
      <input id="name" value={name} onChange={(e) => setName(e.target.value)} className="mb-4 block min-h-11 w-full rounded-xl border border-line bg-surface px-3" autoComplete="given-name" />
      <div className="mb-4 rounded-xl border border-l-4 border-line border-l-sky bg-surface px-3 py-2.5 text-sm text-soft">Every lesson takes about 10 minutes: watch it happen in 3D, build it yourself, then fix a real-looking ticket and incident.</div>
      <button className={btn} disabled={!tracks.length} onClick={() => { onboard({ name: name.trim(), tracks, experience }); router.replace("/"); }}>Start learning</button>
    </main>
  );
}
