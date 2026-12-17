"use client";

import { useEffect, useState } from "react";
import type { Step } from "@/lib/types";
import { allClient, COMPONENTS, JS_BUDGET, renderReport, renderSetup, simulateRender, type Side, type Sides } from "@/lib/simulators/render";
import { cacheReport } from "@/lib/simulators/cache";
import type { Ctx } from "./LessonPlayer";
import Timeline from "./Timeline";

const btn = "flex min-h-[50px] w-full items-center justify-center rounded-2xl bg-accent font-bold text-accent-ink disabled:opacity-40";
const ghost = "flex min-h-[50px] w-full items-center justify-center rounded-2xl border border-line font-bold disabled:opacity-40";
type ExploreStep = Extract<Step, { type: "explore" }>;

export function Bars({ stats }: { stats: { label: string; value: string; score: number }[] }) {
  return (
    <div className="my-3 grid gap-2">
      {stats.map((s) => (
        <div key={s.label} className="grid grid-cols-[120px_minmax(0,1fr)_80px] items-center gap-2 text-[13px]">
          <span>{s.label}</span>
          <div className="h-[9px] overflow-hidden rounded-full bg-deep">
            <div className={`h-full rounded-full transition-[width] duration-300 ${s.score < 45 ? "bg-bad" : s.score > 70 ? "bg-ok" : "bg-sky"}`} style={{ width: `${s.score}%` }} />
          </div>
          <span className={s.score < 45 ? "text-bad" : "text-soft"}>{s.value}</span>
        </div>
      ))}
    </div>
  );
}

function Goal({ ok, done, goal }: { ok: boolean; done: string; goal: string }) {
  return <p className={`mt-3 rounded-xl border px-3 py-2 text-sm ${ok ? "border-ok text-ok" : "border-dashed border-line text-mute"}`}>{ok ? `✓ Goal reached: ${done}` : `Goal: ${goal}`}</p>;
}

export function RenderExplore({ step, play, reset, run, shown, running, selected, setSelected, next, addXp }: Ctx & { step: ExploreStep }) {
  const [sides, setSides] = useState<Sides>(allClient);
  const r = renderReport(sides);
  useEffect(() => { reset({ setup: renderSetup(sides) }); }, [sides, reset]);
  const flip = (id: string, side: Side) => setSides((s) => ({ ...s, [id]: side }));

  return (
    <>
      <h1 className="mb-2 font-display text-2xl font-bold">{step.title}</h1>
      <p className="mb-3 text-soft">{step.body}</p>
      {COMPONENTS.map((c) => {
        const warn = c.needsBrowser && sides[c.id] === "s";
        return (
          <div key={c.id} className={`mb-1.5 flex items-center justify-between gap-2 rounded-xl border bg-surface py-2 pl-3 pr-2 ${warn ? "border-bad" : "border-line"}`}>
            <div className="min-w-0">
              <div className="font-mono text-sm font-semibold">&lt;{c.id}&gt;</div>
              <div className="text-xs text-mute">{c.why}{warn ? " · needs the browser!" : ""}</div>
            </div>
            <div className="flex shrink-0 rounded-[10px] bg-deep p-[3px]" role="group" aria-label={`${c.id} runs on`}>
              <button aria-pressed={sides[c.id] === "s"} disabled={running} onClick={() => flip(c.id, "s")} className={`min-h-[38px] rounded-lg px-2.5 text-[13px] font-semibold ${sides[c.id] === "s" ? "bg-sky text-[#06131f]" : "text-mute"}`}>Server</button>
              <button aria-pressed={sides[c.id] === "c"} disabled={running} onClick={() => flip(c.id, "c")} className={`min-h-[38px] rounded-lg px-2.5 text-[13px] font-semibold ${sides[c.id] === "c" ? "bg-gold text-[#1a1405]" : "text-mute"}`}>Client</button>
            </div>
          </div>
        );
      })}
      <Bars stats={r.stats} />
      <button className={ghost} disabled={running} onClick={() => play(simulateRender(sides), { setup: renderSetup(sides) })}>{running ? "Loading…" : "Load the page"}</button>
      {run && <Timeline events={run.events} shown={shown} selected={selected} onSelect={setSelected} />}
      <Goal ok={r.goal} done={`everything works and the browser gets only ${r.kb} KB of JavaScript`} goal={`${step.goal} (now ${r.kb} KB, budget ${JS_BUDGET} KB)`} />
      <button className={`${btn} mt-3`} disabled={!r.goal || running} onClick={() => { addXp(40); next(); }}>Continue</button>
    </>
  );
}

export function CacheExplore({ step, demo, reset, next, addXp }: Ctx & { step: ExploreStep }) {
  const [hit, setHit] = useState(20);
  const r = cacheReport(hit);
  const [reached, setReached] = useState(false);
  useEffect(() => { reset({ setup: { ...demo.setup, traffic: hit } }); if (r.goal) setReached(true); }, [hit, reset, demo, r.goal]);

  return (
    <>
      <h1 className="mb-2 font-display text-2xl font-bold">{step.title}</h1>
      <p className="mb-3 text-soft">{step.body}</p>
      <label htmlFor="hit" className="flex justify-between text-sm font-semibold"><span>Cache hit rate</span><span className="font-mono">{hit}%</span></label>
      <input id="hit" type="range" min={0} max={90} step={10} value={hit} onChange={(e) => setHit(+e.target.value)} className="mt-1 h-11 w-full accent-[#ffd36b]" />
      <Bars stats={r.stats} />
      <p className="text-[13px] text-mute">Gold requests are cache hits and come straight back. Blue ones go all the way to the LLM.</p>
      <Goal ok={reached} done="cost under $0.80 per 1,000 questions" goal={step.goal} />
      <button className={`${btn} mt-3`} disabled={!reached} onClick={() => { addXp(40); next(); }}>Continue</button>
    </>
  );
}
