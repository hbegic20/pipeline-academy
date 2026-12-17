"use client";

import { useState } from "react";
import type { Lesson } from "@/lib/types";
import { useProgress } from "@/lib/progress";

const btn = "flex min-h-[50px] w-full items-center justify-center rounded-2xl bg-accent font-bold text-accent-ink disabled:opacity-40";
const ghost = "flex min-h-[50px] w-full items-center justify-center rounded-2xl border border-line font-bold disabled:opacity-40";
const XP = 30;

type Result = { ideas: { idea: string; covered: boolean }[]; feedback: string } | { error: string; ideas?: string[] };

export default function ExplainBack({ lesson, onDone }: { lesson: Lesson; onDone: () => void }) {
  const explain = lesson.explain!;
  const saveExplanation = useProgress((s) => s.saveExplanation);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [rewarded, setRewarded] = useState(false);

  const check = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/explain", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lessonId: lesson.id, answer }) });
      setResult(await res.json());
    } catch {
      setResult({ error: "You seem to be offline. Compare your answer with the key ideas instead.", ideas: explain.ideas });
    }
    setBusy(false);
    if (!rewarded) { saveExplanation(lesson.id, answer.trim(), XP); setRewarded(true); } else saveExplanation(lesson.id, answer.trim(), 0);
  };

  const graded = result && "feedback" in result ? result : null;
  const fallback = result && "error" in result ? result : null;
  const covered = graded ? graded.ideas.filter((i) => i.covered).length : 0;

  return (
    <>
      <div className="text-[13px] font-semibold text-accent">Explain it back · +{XP} XP</div>
      <h1 className="mb-2 font-display text-2xl font-bold">{explain.question}</h1>
      <p className="mb-3 text-sm text-soft">Explaining it yourself is the fastest way to know whether you really understood it. Two or three sentences is enough.</p>
      <label htmlFor="explain" className="mb-1 block text-sm font-semibold">Your answer</label>
      <textarea id="explain" value={answer} onChange={(e) => setAnswer(e.target.value)} rows={5} maxLength={1500} disabled={busy}
        className="mb-3 block w-full rounded-xl border border-line bg-surface p-3 text-[15px] leading-relaxed" placeholder="In your own words…" />

      {!result && (
        <>
          <button className={btn} disabled={answer.trim().length < 10 || busy} onClick={check}>{busy ? "Checking…" : "Check my answer"}</button>
          <button className="mt-2 w-full py-3 text-sm text-mute" onClick={onDone}>Skip for now</button>
        </>
      )}

      {graded && (
        <section className="rounded-2xl border border-line bg-surface p-4">
          <h2 className="mb-2 font-display text-lg font-bold">{covered === graded.ideas.length ? "All the key ideas" : `${covered} of ${graded.ideas.length} key ideas`}</h2>
          <ul className="mb-3 space-y-1.5 text-sm">
            {graded.ideas.map((i) => (
              <li key={i.idea} className="flex gap-2"><span className={i.covered ? "text-ok" : "text-gold"}>{i.covered ? "✓" : "+"}</span><span className={i.covered ? "text-soft" : "text-ink"}>{i.idea}</span></li>
            ))}
          </ul>
          <p className="mb-2 text-soft">{graded.feedback}</p>
          <p className="mb-3 text-xs text-mute">Checked by AI against the lesson’s key ideas. Saved to your notebook.</p>
          <div className="flex gap-2">
            {covered < graded.ideas.length && <button className={ghost} onClick={() => setResult(null)}>Improve my answer</button>}
            <button className={btn} onClick={onDone}>Continue</button>
          </div>
        </section>
      )}

      {fallback && (
        <section className="rounded-2xl border border-line bg-surface p-4">
          <p className="mb-2 text-sm text-soft">{fallback.error === "not-configured" ? "Automatic checking isn’t set up on this server yet." : fallback.error} Compare your answer with the key ideas:</p>
          <ul className="mb-3 space-y-1.5 text-sm">{(fallback.ideas ?? explain.ideas).map((i) => <li key={i} className="flex gap-2"><span className="text-sky">•</span>{i}</li>)}</ul>
          <p className="mb-3 text-xs text-mute">Your answer is saved to your notebook.</p>
          <button className={btn} onClick={onDone}>Continue</button>
        </section>
      )}
    </>
  );
}
