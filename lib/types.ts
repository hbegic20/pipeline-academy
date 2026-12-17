import { z } from "zod";

export const RunEvent = z.object({
  node: z.string(),
  title: z.string(),
  ok: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  t: z.string(),
  log: z.string(),
  why: z.string(),
  code: z.string().optional(),
});
export type RunEvent = z.infer<typeof RunEvent>;

export const KINDS = ["ci", "agent", "docker", "render", "cache"] as const;
export type Kind = (typeof KINDS)[number];

const Setup = z.record(z.string(), z.unknown()).default({});
export type Setup = Record<string, unknown>;

const BuildBlock = z.object({
  id: z.string(),
  name: z.string(),
  code: z.string().optional(),
  node: z.string().optional(),
  log: z.string(),
  why: z.string(),
  missing: z.string().optional(),
  needs: z.array(z.object({ id: z.string(), log: z.string(), why: z.string() })).default([]),
});
export type BuildBlock = z.infer<typeof BuildBlock>;

const Stat = z.object({ label: z.string(), value: z.string(), score: z.number().min(0).max(100) });

const Choice = z.object({
  text: z.string(),
  stars: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  feedback: z.string(),
  code: z.string().optional(),
  stats: z.array(Stat).default([]),
  say: z.string().optional(),
  run: z.object({
    target: z.enum(["preview", "prod"]).default("preview"),
    bypassGates: z.boolean().default(false),
    setup: Setup,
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
  z.object({ type: z.literal("concept"), title: z.string(), body: z.string(), code: z.string().optional(), terms: z.array(z.object({ term: z.string(), meaning: z.string() })).default([]) }),
  z.object({
    type: z.literal("build"), title: z.string(), body: z.string(), start: z.array(z.string()), goal: z.string(),
    blocks: z.array(BuildBlock).optional(), intro: z.array(RunEvent).default([]), predict: z.string().optional(),
    done: z.object({ node: z.string().optional(), title: z.string(), log: z.string(), why: z.string() }).optional(),
    setup: Setup, target: z.enum(["preview", "prod"]).default("preview"),
  }),
  z.object({ type: z.literal("explore"), title: z.string(), body: z.string(), goal: z.string() }),
  z.object({ type: z.literal("choice"), label: z.string(), title: z.string(), body: z.string(), error: z.string().optional(), hint: z.string().optional(), setup: Setup, choices: z.array(Choice).min(2) }),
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
  kind: z.enum(KINDS).default("ci"),
  skills: z.array(z.string()),
  notebook: z.string().optional(),
  explain: z.object({ question: z.string(), ideas: z.array(z.string()).min(2).max(5) }).optional(),
  links: z.array(z.object({ title: z.string(), url: z.url() })).default([]),
  steps: z.array(Step).length(5),
});
export type Lesson = z.infer<typeof Lesson>;
