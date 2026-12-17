"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Experience = "new" | "junior" | "mid" | "senior";
export type Card = { id: string; lessonId: string; q: string; answers: string[]; correct: number; why: string; due: string; stage: number; misses: number };
export type Note = { lessonId: string; title: string; text: string; at: string; mine?: string };
export type QuizResult = { q: string; answers: string[]; correct: number; why: string; right: boolean };
export type Mastery = "New" | "Learning" | "Solid" | "Mastered";

const STAGES = [3, 7, 21, 60];

function toDay(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export const today = () => toDay(new Date());
export function addDays(day: string, n: number) {
  const d = new Date(`${day}T12:00:00`);
  d.setDate(d.getDate() + n);
  return toDay(d);
}
export function daysBetween(a: string, b: string) {
  return Math.round((new Date(`${b}T12:00:00`).getTime() - new Date(`${a}T12:00:00`).getTime()) / 86400000);
}

type Profile = { name: string; tracks: string[]; experience: Experience; goal: number };

type State = Profile & {
  onboarded: boolean;
  xp: number;
  log: { day: string; lessonId: string }[];
  completed: Record<string, { stars: number; at: string }>;
  cards: Card[];
  notes: Note[];
  answered: { right: number; total: number };
  current: { lessonId: string; step: number } | null;
  onboard: (p: Pick<Profile, "name" | "tracks" | "experience">) => void;
  update: (p: Partial<Profile>) => void;
  setCurrent: (lessonId: string, step: number) => void;
  completeLesson: (o: { lessonId: string; title: string; xp: number; stars: number; note: string; quiz: QuizResult[] }) => number;
  answerCard: (id: string, right: boolean) => void;
  saveExplanation: (lessonId: string, text: string, xp: number) => void;
  reset: () => void;
};

const initial = {
  name: "", tracks: [] as string[], experience: "junior" as Experience, goal: 3, onboarded: false,
  xp: 0, log: [], completed: {}, cards: [], notes: [], answered: { right: 0, total: 0 }, current: null,
};

export const useProgress = create<State>()(
  persist(
    (set, get) => ({
      ...initial,
      onboard: (p) => set({ ...p, onboarded: true }),
      update: (p) => set(p),
      setCurrent: (lessonId, step) => set({ current: { lessonId, step } }),
      completeLesson: ({ lessonId, title, xp, stars, note, quiz }) => {
        const s = get();
        const day = today();
        const first = !s.completed[lessonId];
        const gained = first ? xp : 25;
        const prev = s.completed[lessonId]?.stars ?? 0;
        const cards = [...s.cards];
        quiz.forEach((r, i) => {
          const id = `${lessonId}:${i}`;
          if (cards.some((c) => c.id === id)) return;
          cards.push({ id, lessonId, q: r.q, answers: r.answers, correct: r.correct, why: r.why, due: addDays(day, r.right ? STAGES[0] : 1), stage: 0, misses: r.right ? 0 : 1 });
        });
        const right = quiz.filter((r) => r.right).length;
        set({
          xp: s.xp + gained,
          log: [...s.log, { day, lessonId }],
          completed: { ...s.completed, [lessonId]: { stars: Math.max(prev, stars), at: day } },
          cards,
          notes: [...s.notes.filter((n) => n.lessonId !== lessonId), { lessonId, title, text: note, at: day }],
          answered: { right: s.answered.right + right, total: s.answered.total + quiz.length },
          current: s.current?.lessonId === lessonId ? null : s.current,
        });
        return gained;
      },
      answerCard: (id, right) => {
        const s = get();
        const day = today();
        set({
          xp: s.xp + (right ? 10 : 0),
          answered: { right: s.answered.right + (right ? 1 : 0), total: s.answered.total + 1 },
          cards: s.cards.map((c) => {
            if (c.id !== id) return c;
            if (!right) return { ...c, stage: 0, misses: c.misses + 1, due: addDays(day, 1) };
            const stage = Math.min(c.stage + 1, STAGES.length - 1);
            return { ...c, stage, due: addDays(day, STAGES[stage]) };
          }),
        });
      },
      saveExplanation: (lessonId, text, xp) => {
        const s = get();
        set({ xp: s.xp + xp, notes: s.notes.map((n) => (n.lessonId === lessonId ? { ...n, mine: text } : n)) });
      },
      reset: () => set(initial),
    }),
    { name: "stackquest-progress", version: 1 },
  ),
);

export function useHydrated() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready;
}

export function streakOf(log: { day: string }[]) {
  const days = new Set(log.map((l) => l.day));
  let d = today();
  if (!days.has(d)) d = addDays(d, -1);
  let n = 0;
  while (days.has(d)) { n++; d = addDays(d, -1); }
  return n;
}

export const lessonsOn = (log: { day: string }[], day: string) => log.filter((l) => l.day === day).length;
export const dueCards = (cards: Card[]) => cards.filter((c) => c.due <= today());

export function masteryOf(lessonId: string, completed: Record<string, unknown>, cards: Card[]): Mastery {
  if (!completed[lessonId]) return "New";
  const own = cards.filter((c) => c.lessonId === lessonId);
  if (!own.length) return "Learning";
  const low = Math.min(...own.map((c) => c.stage));
  const missed = own.some((c) => c.misses > 0 && c.stage === 0);
  if (missed) return "Learning";
  return low >= 2 ? "Mastered" : low >= 1 ? "Solid" : "Learning";
}

const LEVELS: [number, string][] = [[0, "Intern"], [500, "Junior developer"], [1500, "Developer"], [3000, "Senior developer"], [6000, "Staff engineer"], [10000, "Principal architect"]];
export function levelOf(xp: number) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1][0]) i++;
  const next = LEVELS[i + 1];
  return { title: LEVELS[i][1], next: next ? { title: next[1], at: next[0] } : null, from: LEVELS[i][0] };
}

export function weekOf(log: { day: string }[]) {
  const end = today();
  return Array.from({ length: 7 }, (_, i) => {
    const day = addDays(end, i - 6);
    return { day, label: new Date(`${day}T12:00:00`).toLocaleDateString("en", { weekday: "narrow" }), count: lessonsOn(log, day) };
  });
}
