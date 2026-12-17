"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Kind, Lesson, RunEvent, Setup, Step } from "@/lib/types";
import { demoOf, simFor, type Simulator } from "@/lib/simulators";
import { useProgress, type QuizResult } from "@/lib/progress";
import Timeline from "./Timeline";
import { Bars, CacheExplore, RenderExplore } from "./Explore";
import ExplainBack from "./ExplainBack";

const loading = () => <div className="grid h-full place-items-center text-sm text-mute">Loading 3D…</div>;
const SCENES = {
  ci: dynamic(() => import("@/components/scene/PipelineScene"), { ssr: false, loading }),
  agent: dynamic(() => import("@/components/scene/AgentScene"), { ssr: false, loading }),
  docker: dynamic(() => import("@/components/scene/DockerScene"), { ssr: false, loading }),
  render: dynamic(() => import("@/components/scene/RenderScene"), { ssr: false, loading }),
  cache: dynamic(() => import("@/components/scene/CacheScene"), { ssr: false, loading }),
};

export type SceneCfg = { gates: string[]; target: "preview" | "prod"; bypassGates: boolean; setup: Setup };
export type Say = { text: string; bad: boolean } | null;
const btn = "flex min-h-[50px] w-full items-center justify-center rounded-2xl bg-accent font-bold text-accent-ink disabled:opacity-40";
const ghost = "flex min-h-[50px] w-full items-center justify-center rounded-2xl border border-line font-bold";

type NextLesson = { id: string; title: string } | null;

export default function LessonPlayer({ lesson, nextLesson, explainEnabled }: { lesson: Lesson; nextLesson: NextLesson; explainEnabled: boolean }) {
  const sim = useMemo(() => simFor(lesson), [lesson]);
  const Scene = SCENES[lesson.kind];
  const demo = useMemo(() => demoOf(lesson), [lesson]);
  const FULL_GATES = useMemo(() => (sim ? sim.all.map((s) => sim.steps[s].name) : []), [sim]);
  const [stepIdx, setStepIdx] = useState(0);
  const [scene, setScene] = useState<SceneCfg>({ gates: FULL_GATES, target: "preview", bypassGates: false, setup: demo.setup });
  const [run, setRun] = useState<{ key: number; events: RunEvent[] } | null>(null);
  const [shown, setShown] = useState(0);
  const [running, setRunning] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [say, setSay] = useState<Say>(null);
  const [xp, setXp] = useState(0);
  const firstPicks = useRef<Record<number, number>>({});
  const setCurrent = useProgress((s) => s.setCurrent);

  useEffect(() => {
    const { current, completed } = useProgress.getState();
    if (current?.lessonId === lesson.id && !completed[lesson.id] && current.step > 0) setStepIdx(current.step);
  }, [lesson.id]);

  const apply = (cfg: Partial<SceneCfg>) => setScene((s) => ({ gates: cfg.gates ?? s.gates, target: cfg.target ?? "preview", bypassGates: cfg.bypassGates ?? false, setup: cfg.setup ?? s.setup }));
  const play = useCallback((events: RunEvent[], cfg: Partial<SceneCfg> = {}) => {
    apply(cfg);
    setShown(0); setSelected(null); setRunning(true); setSay(null);
    setRun({ key: Date.now(), events });
  }, []);
  const reset = useCallback((cfg: Partial<SceneCfg> = {}) => {
    apply(cfg);
    setRun(null); setShown(0); setSelected(null); setRunning(false); setSay(null);
  }, []);
  const onEvent = useCallback((i: number) => setShown(i + 1), []);
  const onDone = useCallback(() => { setRunning(false); setShown((n) => { setSelected(n - 1); return n; }); }, []);

  const step = lesson.steps[stepIdx];
  const next = () => {
    const to = stepIdx + 1;
    setStepIdx(to);
    if (to < lesson.steps.length - 1) setCurrent(lesson.id, to);
    reset({ gates: FULL_GATES, setup: demo.setup });
  };
  const recordPick = (stars: number) => { if (!(stepIdx in firstPicks.current)) firstPicks.current[stepIdx] = stars; };
  const ctx: Ctx = { kind: lesson.kind, sim, demo, fullGates: FULL_GATES, setup: scene.setup, play, reset, setSay, run, shown, running, selected, setSelected, next, recordPick, addXp: (n: number) => setXp((x) => x + n) };

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      <header className="flex items-center gap-4 border-b border-line px-4 py-3 lg:px-6">
        <Link href={`/tracks/${lesson.track}`} aria-label="Back to skill tree" className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-surface text-xl">×</Link>
        <div className="min-w-0">
          <div className="text-[13px] font-semibold text-accent">{label(step, stepIdx)}</div>
          <div className="truncate font-display text-lg font-bold">{lesson.title}</div>
        </div>
        <div className="ml-auto hidden flex-1 gap-1.5 sm:flex sm:max-w-md">
          {lesson.steps.map((_, i) => <span key={i} className={`h-2 flex-1 rounded-full ${i < stepIdx ? "bg-ok" : i === stepIdx ? "bg-accent" : "bg-line"}`} />)}
        </div>
        <span className="ml-auto shrink-0 whitespace-nowrap rounded-full border border-line bg-surface px-3 py-1 text-[13px] font-semibold sm:ml-0">+{xp} XP</span>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <section className="relative h-[46vh] bg-[radial-gradient(ellipse_at_50%_40%,#1d3242,#0e1620_70%)] lg:h-auto lg:flex-1">
          <Scene {...scene} say={say} run={run} shown={shown} onEvent={onEvent} onDone={onDone} />
        </section>
        <aside className="w-full overflow-y-auto border-line p-5 lg:max-w-[460px] lg:border-l lg:p-7">
          {step.type === "concept" && <ConceptStep key={stepIdx} step={step} {...ctx} />}
          {step.type === "build" && <BuildStep key={stepIdx} step={step} {...ctx} />}
          {step.type === "explore" && lesson.kind === "render" && <RenderExplore key={stepIdx} step={step} {...ctx} />}
          {step.type === "explore" && lesson.kind === "cache" && <CacheExplore key={stepIdx} step={step} {...ctx} />}
          {step.type === "choice" && <ChoiceStep key={stepIdx} step={step} {...ctx} />}
          {step.type === "quiz" && <QuizStep key={stepIdx} step={step} lesson={lesson} nextLesson={nextLesson} explainEnabled={explainEnabled} firstPicks={firstPicks.current} {...ctx} />}
        </aside>
      </div>
    </div>
  );
}

function label(step: Step, i: number) {
  const name = step.type === "concept" ? "Concept" : step.type === "build" ? "Build it" : step.type === "explore" ? "Explore" : step.type === "choice" ? step.label : "Quiz";
  return `Step ${i + 1} of 5 · ${name}`;
}

export type Ctx = {
  kind: Kind; sim?: Simulator; demo: { events: RunEvent[]; setup: Setup }; fullGates: string[]; setup: Setup; recordPick: (stars: number) => void;
  play: (e: RunEvent[], cfg?: Partial<SceneCfg>) => void; reset: (cfg?: Partial<SceneCfg>) => void; setSay: (s: Say) => void;
  run: { key: number; events: RunEvent[] } | null; shown: number; running: boolean;
  selected: number | null; setSelected: (i: number) => void; next: () => void; addXp: (n: number) => void;
};

function ConceptStep({ step, demo, fullGates, play, run, shown, running, selected, setSelected, next }: Ctx & { step: Extract<Step, { type: "concept" }> }) {
  useEffect(() => { play(demo.events, { gates: fullGates, setup: demo.setup }); }, [play, demo, fullGates]);
  return (
    <>
      <h1 className="mb-2 font-display text-2xl font-bold">{step.title}</h1>
      <p className="mb-4 text-soft">{step.body}</p>
      {step.code && <pre className="mb-4 overflow-x-auto rounded-xl border border-line bg-deep p-3 font-mono text-[13px] text-soft">{step.code}</pre>}
      {step.terms.length > 0 && (
        <>
          <h2 className="mb-2 text-sm font-semibold">Words you’ll use in this lesson</h2>
          <dl className="mb-4 grid grid-cols-2 gap-2">
            {step.terms.map((t) => (
              <div key={t.term} className="rounded-xl border border-line bg-surface p-2.5">
                <dt className="text-sm font-bold text-sky">{t.term}</dt>
                <dd className="text-[13px] leading-snug text-soft">{t.meaning}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
      <button className={btn} onClick={next}>I get it</button>
      {run && <Timeline events={run.events} shown={shown} selected={selected} onSelect={setSelected} />}
    </>
  );
}

function BuildStep({ step, sim: maybeSim, play, reset, run, shown, running, selected, setSelected, next, addXp }: Ctx & { step: Extract<Step, { type: "build" }> }) {
  const sim = maybeSim!;
  const [wf, setWf] = useState<string[]>(step.start);
  const [pred, setPred] = useState<boolean | null>(null);
  const cfg = (w: string[]) => ({ gates: w.map((s) => sim.steps[s].name), setup: sim.setup?.(w), target: step.target });
  useEffect(() => { reset(cfg(wf)); }, [wf, reset, sim]);

  const finished = !running && !!run && shown === run.events.length;
  const passed = finished && run!.events.every((e) => e.ok === 1);
  const failedOrWarned = finished && !passed;
  const edit = (f: (w: string[]) => string[]) => { setWf(f); setPred(null); };
  const runIt = (guess: boolean) => { setPred(guess); play(sim.run(wf), cfg(wf)); };

  return (
    <>
      <h1 className="mb-2 font-display text-2xl font-bold">{step.title}</h1>
      <p className="mb-3 text-soft">{step.body}</p>
      <div className="mb-3 flex flex-wrap gap-2">
        {sim.all.filter((s) => !wf.includes(s)).map((s) => (
          <button key={s} disabled={running} onClick={() => edit((w) => [...w, s])} className="min-h-11 rounded-xl border border-line bg-surface px-3 text-sm font-semibold">+ {sim.steps[s].name}</button>
        ))}
      </div>
      <ol className="mb-3 space-y-1.5">
        {wf.map((s, i) => (
          <li key={s} className="flex items-center gap-2 rounded-xl border border-line bg-surface py-1 pl-3 pr-1 text-sm">
            <span className="w-3 text-xs text-mute">{i + 1}</span><span className="flex-1 break-all">{sim.steps[s].name}</span>
            <button aria-label={`Move ${sim.steps[s].name} up`} disabled={i === 0 || running} onClick={() => edit((w) => { const c = [...w]; [c[i - 1], c[i]] = [c[i], c[i - 1]]; return c; })} className="h-10 w-10 shrink-0 text-mute disabled:opacity-30">↑</button>
            <button aria-label={`Remove ${sim.steps[s].name}`} disabled={running} onClick={() => edit((w) => w.filter((x) => x !== s))} className="h-10 w-10 shrink-0 text-mute">✕</button>
          </li>
        ))}
      </ol>
      <pre className="mb-3 overflow-x-auto rounded-xl border border-line bg-deep p-3 font-mono text-[13px] text-soft">{sim.preview(wf)}</pre>

      {pred === null && (
        <div className="rounded-2xl border border-dashed border-accent bg-surface p-3">
          <div className="mb-2 font-bold">{sim.predict}</div>
          <div className="flex gap-2">
            <button className={ghost} onClick={() => runIt(true)}>✓ It passes</button>
            <button className={ghost} onClick={() => runIt(false)}>✗ It fails</button>
          </div>
        </div>
      )}
      {finished && pred !== null && (
        <p className={`mt-3 rounded-xl border px-3 py-2 text-sm font-semibold ${pred === passed ? "border-ok bg-ok-tint text-ok" : "border-bad bg-bad-tint text-bad"}`}>
          {pred === passed ? "✓ Your prediction was right." : "✗ Your prediction was wrong. Open the red or yellow event to see why."}
        </p>
      )}
      {run && <Timeline events={run.events} shown={shown} selected={selected} onSelect={setSelected} />}
      <p className={`mt-3 rounded-xl border px-3 py-2 text-sm ${passed ? "border-ok text-ok" : "border-dashed border-line text-mute"}`}>{passed ? "✓ Goal reached." : `Goal: ${step.goal}`}</p>
      {failedOrWarned && <button className={`${ghost} mt-3`} onClick={() => setPred(null)}>{sim.retry}</button>}
      {passed && <button className={`${btn} mt-3`} onClick={() => { addXp(40); next(); }}>Continue</button>}
    </>
  );
}

function ChoiceStep({ step, fullGates, recordPick, play, reset, setSay, running, run, shown, selected, setSelected, next, addXp }: Ctx & { step: Extract<Step, { type: "choice" }> }) {
  const [pick, setPick] = useState<number | null>(null);
  const [ran, setRan] = useState(false);
  const base = useCallback(() => reset({ gates: fullGates, target: step.choices[0].run.target, setup: step.setup }), [reset, fullGates, step]);
  useEffect(() => { base(); }, [base]);
  const c = pick !== null ? step.choices[pick] : null;
  useEffect(() => {
    if (pick === null || running || !run) return;
    setRan(true);
    if (c?.say) setSay({ text: c.say, bad: c.stars < 3 });
  }, [running, run, pick, c, setSay]);
  const retry = () => { setPick(null); setRan(false); base(); };

  return (
    <>
      <h1 className="mb-2 font-display text-2xl font-bold">{step.title}</h1>
      <p className="mb-3 text-soft">{step.body}</p>
      {step.error && <pre className="mb-3 overflow-x-auto whitespace-pre-wrap rounded-xl border border-line bg-deep p-3 font-mono text-[13px] text-bad">{step.error}</pre>}
      {step.hint && <div className="mb-3 rounded-xl border border-l-4 border-line border-l-sky bg-surface px-3 py-2.5 text-sm text-soft">{step.hint}</div>}
      {step.choices.map((x, i) => {
        const state = ran ? (x.stars === 3 ? "border-ok bg-ok-tint" : i === pick ? "border-bad bg-bad-tint" : "border-line bg-surface") : i === pick ? "border-sky bg-surface" : "border-line bg-surface";
        return <button key={i} disabled={pick !== null} onClick={() => { setPick(i); recordPick(x.stars); }} className={`mb-2 block min-h-[52px] w-full rounded-2xl border-2 px-3.5 py-3 text-left ${state}`}>{x.text}</button>;
      })}
      {c && !ran && <button className={btn} disabled={running} onClick={() => play(c.run.events, { gates: fullGates, target: c.run.target, bypassGates: c.run.bypassGates, setup: { ...step.setup, ...c.run.setup } })}>{running ? "Running…" : "Run it"}</button>}
      {c && ran && (
        <section className="mt-2 rounded-2xl border border-line bg-surface p-4">
          <h2 className="mb-1 font-display text-lg font-bold">{"★".repeat(c.stars)}{"☆".repeat(3 - c.stars)} {c.stars === 3 ? "Great call" : c.stars === 2 ? "Works, but…" : "Not quite"}</h2>
          {c.stats.length > 0 && <Bars stats={c.stats} />}
          <p className="mb-2 text-soft">{c.feedback}</p>
          {c.code && <pre className="mb-3 overflow-x-auto rounded-xl border border-line bg-deep p-3 font-mono text-[13px] text-soft">{c.code}</pre>}
          <div className="flex gap-2">
            {c.stars < 3 && <button className={ghost} onClick={retry}>Try again</button>}
            <button className={btn} onClick={() => { if (c.stars === 3) addXp(40); next(); }}>Continue</button>
          </div>
        </section>
      )}
      {run && <Timeline events={run.events} shown={shown} selected={selected} onSelect={setSelected} />}
    </>
  );
}

function QuizStep({ step, lesson, nextLesson, explainEnabled, firstPicks, addXp }: Ctx & { step: Extract<Step, { type: "quiz" }>; lesson: Lesson; nextLesson: NextLesson; explainEnabled: boolean; firstPicks: Record<number, number> }) {
  const completeLesson = useProgress((s) => s.completeLesson);
  const [qi, setQi] = useState(0);
  const [answer, setAnswer] = useState<number | null>(null);
  const [results, setResults] = useState<QuizResult[]>([]);
  const [gained, setGained] = useState<number | null>(null);
  const [explained, setExplained] = useState(!lesson.explain || !explainEnabled);
  const finished = qi >= step.questions.length;
  const stars = Math.min(3, 1 + Object.values(firstPicks).filter((x) => x === 3).length);

  useEffect(() => {
    if (!finished || gained !== null) return;
    setGained(completeLesson({ lessonId: lesson.id, title: lesson.title, xp: lesson.xp, stars, note: lesson.notebook ?? lesson.skills.join(" · "), quiz: results }));
  }, [finished, gained, completeLesson, lesson, stars, results]);

  if (finished && !explained) return <ExplainBack lesson={lesson} onDone={() => setExplained(true)} />;

  if (finished) {
    const score = results.filter((r) => r.right).length;
    return (
      <div className="text-center">
        <div className="text-[13px] font-semibold text-accent">Lesson complete</div>
        <div className="font-display text-[56px] font-bold leading-none text-gold">+{gained ?? lesson.xp} XP</div>
        <div className="mt-2 text-2xl text-gold" aria-label={`${stars} of 3 stars`}>{"★".repeat(stars)}<span className="text-line">{"★".repeat(3 - stars)}</span></div>
        <p className="mt-1 text-sm text-mute">Quiz: {score} of {step.questions.length} correct.</p>
        <section className="mt-4 rounded-2xl border border-line bg-surface p-4 text-left">
          <h2 className="mb-2 font-display text-lg font-bold">What you can do now</h2>
          <ul className="space-y-1.5 text-sm text-soft">{lesson.skills.map((s) => <li key={s}><span className="text-ok">✓</span> {s}</li>)}</ul>
        </section>
        {lesson.notebook && (
          <section className="mt-3 rounded-2xl border border-line bg-surface p-4 text-left">
            <div className="mb-1 flex items-baseline justify-between"><h2 className="font-semibold">Saved to your notebook</h2><Link href="/notebook" className="text-sm text-sky">Open</Link></div>
            <p className="font-mono text-[13px] leading-relaxed text-soft">{lesson.notebook}</p>
          </section>
        )}
        <p className="mt-3 text-[13px] text-mute">{step.questions.length} review questions come back in 3 days, just before you’d forget them. Missed ones come back tomorrow.</p>
        {lesson.links.length > 0 && (
          <section className="mt-3 rounded-2xl border border-line bg-surface p-4 text-left">
            <h2 className="mb-2 font-display text-lg font-bold">Go deeper</h2>
            <ul className="space-y-1.5 text-sm">{lesson.links.map((l) => <li key={l.url}><a href={l.url} target="_blank" rel="noreferrer" className="text-sky underline underline-offset-2">{l.title} ↗</a></li>)}</ul>
          </section>
        )}
        <div className="mt-4 flex gap-2">
          <Link href={`/tracks/${lesson.track}`} className={ghost}>Skill tree</Link>
          {nextLesson ? <Link href={`/learn/${nextLesson.id}`} className={btn}>Next: {nextLesson.title}</Link> : <Link href="/" className={btn}>Back home</Link>}
        </div>
      </div>
    );
  }

  const q = step.questions[qi];
  return (
    <>
      <h1 className="mb-2 font-display text-2xl font-bold">{step.title} {qi + 1} of {step.questions.length}</h1>
      <p className="mb-3 text-soft">{q.q}</p>
      {q.answers.map((a, i) => (
        <button key={i} disabled={answer !== null} onClick={() => { setAnswer(i); setResults((r) => [...r, { q: q.q, answers: q.answers, correct: q.correct, why: q.why, right: i === q.correct }]); if (i === q.correct) addXp(10); }}
          className={`mb-2 block min-h-[52px] w-full rounded-2xl border-2 px-3.5 py-3 text-left ${answer === null ? "border-line bg-surface" : i === q.correct ? "border-ok bg-ok-tint" : i === answer ? "border-bad bg-bad-tint" : "border-line bg-surface"}`}>
          {answer !== null && i === q.correct ? "✓ " : answer === i ? "✗ " : ""}{a}
        </button>
      ))}
      {answer !== null && (
        <section className="mt-2 rounded-2xl border border-line bg-surface p-4">
          <h2 className="mb-1 font-display text-lg font-bold">{answer === q.correct ? "Correct" : "Not quite"}</h2>
          <p className="mb-3 text-soft">{q.why}</p>
          <button className={btn} onClick={() => { setQi((x) => x + 1); setAnswer(null); }}>{qi + 1 < step.questions.length ? "Next question" : "Finish lesson"}</button>
        </section>
      )}
      <p className="mt-3 text-[13px] text-mute">These come back in your reviews, mixed with questions from other lessons.</p>
    </>
  );
}
