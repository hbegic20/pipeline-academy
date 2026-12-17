"use client";

import type { RunEvent } from "@/lib/types";

/** “Replay and explain”: every event of a run, and the real log, reason and line for the selected one. */
export default function Timeline({ events, shown, selected, onSelect }: { events: RunEvent[]; shown: number; selected: number | null; onSelect: (i: number) => void }) {
  if (!shown) return null;
  const e = selected !== null && selected < shown ? events[selected] : null;
  return (
    <div className="mt-4">
      <h3 className="mb-1 font-semibold">Run timeline <span className="text-sm font-normal text-mute">· tap any event to see why</span></h3>
      <ol className="ml-2 border-l-2 border-line">
        {events.slice(0, shown).map((x, i) => (
          <li key={i} className="relative pl-4">
            <span className={`absolute -left-[7px] top-4 h-3 w-3 rounded-full border-2 border-bg ${x.ok === 1 ? "bg-ok" : x.ok === 2 ? "bg-gold" : "bg-bad"}`} />
            <button onClick={() => onSelect(i)} className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-2.5 text-left text-sm ${i === selected ? "bg-surface outline outline-1 outline-accent" : ""}`}>
              <span>{x.ok === 0 ? "✗ " : ""}{x.title}</span>
              <span className="font-mono text-xs text-mute">{x.t}</span>
            </button>
          </li>
        ))}
      </ol>
      {e && (
        <div className="mt-2 rounded-2xl border border-accent bg-surface p-3">
          <div className="mb-1.5 font-display font-bold">{e.title}</div>
          <pre className="mb-2 overflow-x-auto rounded-xl border border-line bg-deep p-2.5 font-mono text-[13px] leading-relaxed">
            {e.log.split("\n").map((l, i) => (
              <span key={i} className={/error|ENOENT|not found|FAIL|required|Missing|500/i.test(l) ? "text-bad" : /✓/.test(l) ? "text-ok" : "text-soft"}>{l}{"\n"}</span>
            ))}
          </pre>
          <p className="text-[15px] text-soft">{e.why}</p>
          {e.code && (
            <>
              <p className="mt-2 text-xs text-mute">The line that ran this:</p>
              <pre className="mt-1 overflow-x-auto rounded-xl border border-line bg-deep p-2.5 font-mono text-[13px] text-soft">{e.code}</pre>
            </>
          )}
        </div>
      )}
    </div>
  );
}
