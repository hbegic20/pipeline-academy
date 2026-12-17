import type { BuildBlock, Kind, RunEvent, Setup } from "../types";
import type { Simulator } from "./index";

type SequenceStep = {
  blocks: BuildBlock[];
  intro: RunEvent[];
  done?: { node?: string; title: string; log: string; why: string };
  predict?: string;
  setup: Setup;
  target: "preview" | "prod";
};

export function sequenceSim(kind: Kind, step: SequenceStep): Simulator {
  const byId = Object.fromEntries(step.blocks.map((b) => [b.id, b]));
  const endNode = kind === "ci" ? step.target : step.done?.node ?? "app";
  return {
    steps: Object.fromEntries(step.blocks.map((b) => [b.id, { name: b.name }])),
    all: step.blocks.map((b) => b.id),
    preview: (ids) => ids.map((id) => byId[id].code ?? byId[id].name).join("\n"),
    setup: () => step.setup,
    predict: step.predict ?? "Before you run it: will this work?",
    retry: "Change the order and run again",
    run: (ids) => {
      const ev: RunEvent[] = [...step.intro];
      for (let i = 0; i < ids.length; i++) {
        const b = byId[ids[i]];
        const node = kind === "ci" ? `g${i}` : b.node ?? "app";
        const t = `${i + 1}/${ids.length}`;
        const unmet = b.needs.find((n) => !ids.slice(0, i).includes(n.id));
        if (unmet) {
          ev.push({ node, title: b.name, ok: 0, t, log: unmet.log, why: unmet.why, code: b.code });
          return ev;
        }
        ev.push({ node, title: b.name, ok: 1, t, log: b.log, why: b.why, code: b.code });
      }
      const missing = step.blocks.filter((b) => !ids.includes(b.id));
      if (missing.length) {
        ev.push({ node: endNode, title: "Works, but…", ok: 2, t: "end", log: `⚠ Missing: ${missing.map((m) => m.name).join(", ")}`, why: missing[0].missing ?? "A step you left out is a check you don’t have." });
      } else if (step.done) {
        ev.push({ node: endNode, title: step.done.title, ok: 1, t: "end", log: step.done.log, why: step.done.why });
      }
      return ev;
    },
  };
}
