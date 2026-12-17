import { test, expect } from "@playwright/test";
import { simFor, demoOf } from "../lib/simulators";
import { findTopic } from "../lib/tracks";
import { lessonIds, loadLesson } from "./helpers";

const NODES: Record<string, RegExp> = {
  ci: /^(laptop|github|g\d+|preview|prod)$/,
  agent: /^(user|app|model|mcp|db)$/,
  render: /^(browser|server|db)$/,
  cache: /^(user|server|llm|db|docs|cache)$/,
  docker: /^(L\d+|img|host|C\d+|db)$/,
};

for (const id of lessonIds()) {
  test.describe(`lesson ${id}`, () => {
    const lesson = loadLesson(id);

    test("matches a topic in its track", () => {
      const found = findTopic(id);
      expect(found, "lesson id must equal a topic id in lib/tracks.ts").not.toBeNull();
      expect(found!.track.id).toBe(lesson.track);
    });

    test("build step: correct order passes, starting order does not", () => {
      const build = lesson.steps.find((s) => s.type === "build");
      test.skip(build?.type !== "build", "no build step");
      const sim = simFor(lesson)!;
      if (build?.type !== "build") return;
      for (const s of build.start) expect(sim.steps[s], `start id ${s}`).toBeDefined();
      for (const b of build.blocks ?? []) for (const n of b.needs) expect(sim.steps[n.id], `${b.id} needs ${n.id}`).toBeDefined();
      expect(sim.run(sim.all).every((e) => e.ok === 1)).toBe(true);
      expect(sim.run(build.start).every((e) => e.ok === 1)).toBe(false);
    });

    test("every event targets an object in its scene", () => {
      const build = lesson.steps.find((s) => s.type === "build");
      const sim = simFor(lesson);
      const events = [
        ...demoOf(lesson).events,
        ...lesson.steps.flatMap((s) => (s.type === "choice" ? s.choices.flatMap((c) => c.run.events) : [])),
        ...(build?.type === "build" && sim ? sim.run(sim.all) : []),
      ];
      for (const e of events) expect(e.node, `"${e.title}"`).toMatch(NODES[lesson.kind]);
    });

    test("each choice step has exactly one best answer and quiz answers exist", () => {
      for (const s of lesson.steps) {
        if (s.type === "choice") expect(s.choices.filter((c) => c.stars === 3)).toHaveLength(1);
        if (s.type === "quiz") for (const q of s.questions) expect(q.correct).toBeLessThan(q.answers.length);
      }
      expect(lesson.explain, "explain-it-back question").toBeDefined();
    });
  });
}
