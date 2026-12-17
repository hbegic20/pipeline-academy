import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import { expect, type BrowserContext, type Page } from "@playwright/test";
import { Lesson } from "../lib/types";

const DIR = path.join(__dirname, "..", "content", "lessons");
export const lessonIds = () => readdirSync(DIR).filter((f) => f.endsWith(".yaml")).map((f) => f.replace(/\.yaml$/, "")).sort();
export const loadLesson = (id: string) => Lesson.parse(parse(readFileSync(path.join(DIR, `${id}.yaml`), "utf8")));

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const baseState = (extra: Record<string, unknown> = {}) => ({
  onboarded: true, tracks: ["devops", "next", "ai"], name: "Test", experience: "junior", goal: 3, xp: 0,
  log: [], completed: {}, cards: [], notes: [], answered: { right: 0, total: 0 }, current: null, ...extra,
});

export async function seed(ctx: BrowserContext, state: Record<string, unknown>) {
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem("seeded")) return;
    localStorage.setItem("stackquest-progress", JSON.stringify({ state: s, version: 1 }));
    sessionStorage.setItem("seeded", "1");
  }, state);
}

export const readState = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("stackquest-progress")!).state);

export function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error" && !/status of 503/.test(m.text())) errors.push(m.text());
  });
  return errors;
}

export const enabled = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" }).and(page.locator(":not([disabled])"));

export { today, expect };
