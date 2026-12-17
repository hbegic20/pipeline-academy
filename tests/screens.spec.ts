import { test } from "@playwright/test";
import { baseState, expect, seed, trackErrors } from "./helpers";

for (const [name, viewport] of [["phone", { width: 390, height: 844 }], ["desktop", { width: 1440, height: 900 }]] as const) {
  test(`onboarding and every screen render on ${name}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport });
    const page = await ctx.newPage();
    const errors = trackErrors(page);
    await page.goto("/");
    await page.waitForURL("**/start");
    await page.getByRole("button", { name: /React and Next.js/ }).click();
    await page.getByLabel(/first name/i).fill("Haris");
    await page.getByRole("button", { name: "Start learning" }).click();
    await expect(page.getByText(/Good (morning|afternoon|evening), Haris/)).toBeVisible();
    await expect(page.getByText(/Daily goal/)).toBeVisible();
    for (const [path, heading] of [["/tracks/next", "React and Next.js"], ["/review", "Review"], ["/progress", "Progress"], ["/notebook", "Notebook"], ["/profile", "Profile"]]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    }
    expect(errors).toEqual([]);
    await ctx.close();
  });
}

test("review schedules right and wrong answers", async ({ browser }) => {
  const ctx = await browser.newContext();
  const d = new Date();
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const card = (i: number, q: string, answers: string[], correct: number) => ({ id: `docker:${i}`, lessonId: "docker", q, answers, correct, why: "Because.", due: day, stage: 0, misses: 0 });
  await seed(ctx, baseState({ completed: { docker: { stars: 3, at: day } }, cards: [card(0, "Right one?", ["Yes", "No"], 0), card(1, "Wrong one?", ["Yes", "No"], 0)] }));
  const page = await ctx.newPage();
  await page.goto("/review");
  await page.getByRole("button", { name: "Yes" }).click();
  await page.getByRole("button", { name: "Next card" }).click();
  await page.getByRole("button", { name: "No" }).click();
  await page.getByRole("button", { name: "Finish" }).click();
  const cards = await page.evaluate(() => JSON.parse(localStorage.getItem("stackquest-progress")!).state.cards);
  expect(cards[0]).toMatchObject({ stage: 1, misses: 0 });
  expect(cards[1]).toMatchObject({ stage: 0, misses: 1 });
  expect(cards[0].due > cards[1].due).toBe(true);
  await ctx.close();
});
