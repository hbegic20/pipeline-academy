import { z } from "zod";

/** One thing that happened during a run, shown in the timeline and in 3D. */
export const RunEvent = z.object({
  node: z.string(),              // scene object it happened at: laptop, github, g0..gN, preview, prod (ci); user, app, model, mcp, db (agent)
  title: z.string(),
  ok: z.union([z.literal(0), z.literal(1), z.literal(2)]), // 0 failed, 1 passed, 2 warning
  t: z.string(),                 // timestamp shown in the timeline
  log: z.string(),               // the real log line(s)
  why: z.string(),               // the explanation
  code: z.string().optional(),   // the line of code / YAML that caused it
});
export type RunEvent = z.infer<typeof RunEvent>;

const Choice = z.object({
  text: z.string(),
  stars: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  feedback: z.string(),
  code: z.string().optional(),
  /** Scripted run for this choice: the scene plays these events in order. */
  run: z.object({
    target: z.enum(["preview", "prod"]).default("preview"),
    bypassGates: z.boolean().default(false),
    events: z.array(RunEvent),
  }),
});
export type Choice = z.infer<typeof Choice>;

const QuizQuestion = z.object({
  q: z.string(),
  answers: z.array(z.string()).min(2),
  correct: z.number().int(),
  why: z.string(),
});

export const Step = z.discriminatedUnion("type", [
  z.object({ type: z.literal("concept"), title: z.string(), body: z.string(), terms: z.array(z.object({ term: z.string(), meaning: z.string() })).default([]) }),
  z.object({ type: z.literal("build"), title: z.string(), body: z.string(), start: z.array(z.string()), goal: z.string() }),
  z.object({ type: z.literal("choice"), label: z.string(), title: z.string(), body: z.string(), error: z.string().optional(), choices: z.array(Choice).min(2) }),
  z.object({ type: z.literal("quiz"), title: z.string(), questions: z.array(QuizQuestion).min(1) }),
]);
export type Step = z.infer<typeof Step>;

export const Lesson = z.object({
  id: z.string(),
  track: z.string(),
  title: z.string(),
  summary: z.string(),
  minutes: z.number(),
  xp: z.number(),
  kind: z.enum(["ci", "agent"]).default("ci"), // picks the 3D scene and the rules engine
  skills: z.array(z.string()),
  links: z.array(z.object({ title: z.string(), url: z.url() })).default([]), // "go deeper" after the lesson
  steps: z.array(Step).length(5),
});
export type Lesson = z.infer<typeof Lesson>;
