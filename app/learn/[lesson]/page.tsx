import { notFound } from "next/navigation";
import { getLesson, listLessons } from "@/lib/lessons";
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
  return <LessonPlayer lesson={lesson} />;
}
