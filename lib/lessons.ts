import "server-only";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { parse } from "yaml";
import { Lesson } from "./types";

const DIR = path.join(process.cwd(), "content", "lessons");

export async function getLesson(id: string): Promise<Lesson | null> {
  try {
    const raw = await readFile(path.join(DIR, `${id}.yaml`), "utf8");
    return Lesson.parse(parse(raw));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}

export async function listLessons(): Promise<Lesson[]> {
  const files = (await readdir(DIR)).filter((f) => f.endsWith(".yaml"));
  const all = await Promise.all(files.map((f) => getLesson(f.replace(/\.yaml$/, ""))));
  return all.filter((l): l is Lesson => l !== null);
}

export type LessonInfo = Pick<Lesson, "id" | "title" | "summary" | "minutes" | "xp" | "track" | "skills">;

export async function getCatalog(): Promise<Record<string, LessonInfo>> {
  const all = await listLessons();
  return Object.fromEntries(all.map(({ id, title, summary, minutes, xp, track, skills }) => [id, { id, title, summary, minutes, xp, track, skills }]));
}
