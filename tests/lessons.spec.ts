import { test } from "@playwright/test";
import { baseState, enabled, expect, lessonIds, loadLesson, readState, seed, trackErrors } from "./helpers";

test.describe("every lesson's concept step", () => {
  for (const id of lessonIds()) {
    test(id, async ({ browser }) => {
      const ctx = await browser.newContext();
      await seed(ctx, baseState());
      const page = await ctx.newPage();
      const errors = trackErrors(page);
      await page.goto(`/learn/${id}`);
      await expect(page.locator("canvas").first()).toBeVisible();
      await expect(page.getByText("Run timeline")).toBeVisible({ timeout: 60_000 });
      await expect(enabled(page, "I get it")).toBeVisible();
      expect(errors).toEqual([]);
      await ctx.close();
    });
  }
});

const ONE_PER_KIND = ["ci-github-actions", "docker", "llm-tools-mcp", "server-client-components", "semantic-caching", "rag-basics", "secrets"];

test.describe("full playthrough", () => {
  for (const id of ONE_PER_KIND) {
    test(id, async ({ browser }) => {
      const lesson = loadLesson(id);
      const ctx = await browser.newContext();
      await seed(ctx, baseState());
      const page = await ctx.newPage();
      const errors = trackErrors(page);
      await page.goto(`/learn/${id}`);
      await page.getByRole("button", { name: "I get it" }).click();

      for (const step of lesson.steps) {
        if (step.type === "build") {
          while (await page.getByRole("button", { name: /^Remove / }).count()) await page.getByRole("button", { name: /^Remove / }).first().click();
          while (await page.getByRole("button", { name: /^\+ / }).count()) await page.getByRole("button", { name: /^\+ / }).first().click();
          await page.getByRole("button", { name: "✓ It passes" }).click();
          await expect(page.getByText("✓ Your prediction was right.")).toBeVisible({ timeout: 90_000 });
          await enabled(page, "Continue").click();
        } else if (step.type === "explore") {
          if (lesson.kind === "render") {
            for (const c of ["Header", "ProductList", "Reviews"]) await page.getByRole("group", { name: `${c} runs on` }).getByRole("button", { name: "Server" }).click();
          } else {
            await page.locator("#hit").fill("70");
          }
          await expect(page.getByText(/✓ Goal reached/)).toBeVisible();
          await enabled(page, "Continue").click();
        } else if (step.type === "choice") {
          const best = step.choices.find((c) => c.stars === 3)!;
          await page.getByRole("button", { name: best.text, exact: true }).click();
          await page.getByRole("button", { name: "Run it", exact: true }).click();
          await expect(page.getByText("★★★ Great call")).toBeVisible({ timeout: 90_000 });
          await enabled(page, "Continue").click();
        } else if (step.type === "quiz") {
          for (const q of step.questions) {
            await page.getByRole("button", { name: q.answers[q.correct], exact: true }).click();
            await page.getByRole("button", { name: /Next question|Finish lesson/ }).click();
          }
          await expect(page.getByText("Lesson complete")).toBeVisible();
          await expect(page.getByText("★★★")).toBeVisible();
        }
      }

      const state = await readState(page);
      expect(state.completed[id]).toMatchObject({ stars: 3 });
      expect(state.xp).toBe(lesson.xp);
      const quiz = lesson.steps.find((s) => s.type === "quiz");
      expect(state.cards.filter((c: { lessonId: string }) => c.lessonId === id)).toHaveLength(quiz?.type === "quiz" ? quiz.questions.length : 0);
      expect(state.notes.find((n: { lessonId: string }) => n.lessonId === id)).toBeTruthy();
      await expect(page.getByText("Explain it back")).toHaveCount(0);
      expect(errors).toEqual([]);
      await ctx.close();
    });
  }
});

test("lessons and home work offline after a visit", async ({ browser }) => {
  const ctx = await browser.newContext();
  await seed(ctx, baseState());
  const page = await ctx.newPage();
  await page.goto("/learn/docker");
  await expect(page.locator("canvas").first()).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(async () => (await (await caches.open("pages-v3")).keys()).some((r) => r.url.endsWith("/learn/docker")))).toBe(true);
  await page.waitForTimeout(1000);
  await ctx.setOffline(true);
  await page.goto("/learn/docker");
  await expect(page.locator("canvas").first()).toBeVisible();
  await page.goto("/");
  await expect(page.getByText(/Daily goal/)).toBeVisible();
  await ctx.close();
});
