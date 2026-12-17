import { notFound } from "next/navigation";
import { getLesson, listLessons } from "@/lib/lessons";
import { nextPlayable } from "@/lib/tracks";
import LessonPlayer from "@/components/lesson/LessonPlayer";

export async function generateStaticParams() {
  return (await listLessons()).map((l) => ({ lesson: l.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ lesson: string }> }) {
  const lesson = await getLesson((await params).lesson);
  return { title: lesson ? `${lesson.title} · StackQuest` : "StackQuest" };
}

export default async function LessonPage({ params }: { params: Promise<{ lesson: string }> }) {
  const lesson = await getLesson((await params).lesson);
  if (!lesson) notFound();
  const all = await listLessons();
  const next = nextPlayable(lesson.id, new Set(all.map((l) => l.id)));
  const nextLesson = next ? { id: next.id, title: all.find((l) => l.id === next.id)!.title } : null;
  return <LessonPlayer lesson={lesson} nextLesson={nextLesson} explainEnabled={!!process.env.ANTHROPIC_API_KEY} />;
}
