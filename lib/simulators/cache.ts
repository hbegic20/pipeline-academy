import type { RunEvent } from "../types";

export const COST_GOAL = 0.8;

export function cacheReport(hitPercent: number) {
  const h = hitPercent / 100;
  const cost = (1 - h) * 2;
  const latency = h * 0.04 + (1 - h) * 1.9;
  return {
    cost, latency,
    goal: cost <= COST_GOAL,
    stats: [
      { label: "Cost / 1k questions", value: `$${cost.toFixed(2)}`, score: Math.round((1 - cost / 2) * 100) },
      { label: "Avg. latency", value: `${latency.toFixed(2)} s`, score: Math.round((1 - latency / 1.9) * 100) },
    ],
  };
}

export function cacheDemo() {
  const events: RunEvent[] = [
    { node: "user", title: "A question", ok: 1, t: "0.0s", log: 'User: "How many vacation days do I get?"', why: "An employee asks the HR bot a question." },
    { node: "server", title: "Your server", ok: 1, t: "0.0s", log: "POST /api/ask", why: "Your backend checks the cache before paying for an LLM call." },
    { node: "cache", title: "Cache miss", ok: 1, t: "0.0s", log: "embedding similarity 0.41 · below 0.90 threshold · MISS", why: "Nothing similar has been asked before, so there is no saved answer." },
    { node: "llm", title: "LLM call", ok: 1, t: "1.9s", log: "✓ 1,240 tokens · $0.002 · 1.9 s", why: "Every LLM call costs money and takes one to three seconds." },
    { node: "cache", title: "Answer saved", ok: 1, t: "1.9s", log: "✓ SET vacation-days → \"25 vacation days\"", why: "The answer is saved with the question’s meaning (its embedding) as the key." },
    { node: "user", title: "Answer", ok: 1, t: "1.9s", log: '✓ "You get 25 vacation days a year."', why: "The first time, the user waits for the LLM." },
    { node: "user", title: "Same meaning, new words", ok: 1, t: "5.0s", log: 'User: "Vacation days I get?"', why: "A different person asks the same thing in different words." },
    { node: "cache", title: "Cache hit", ok: 1, t: "5.0s", log: "✓ embedding similarity 0.96 · HIT", why: "A semantic cache matches by meaning, not exact text. Gold means reused." },
    { node: "user", title: "Instant answer", ok: 1, t: "5.04s", log: '✓ "You get 25 vacation days a year." · 40 ms · $0', why: "No LLM call: the answer comes back in 40 ms and costs nothing." },
  ];
  return { events, setup: { nodes: ["user", "server", "llm", "cache"], traffic: 60 } };
}
