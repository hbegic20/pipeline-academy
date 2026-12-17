import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/lessons";
import { TRACKS, trackById } from "@/lib/tracks";
import TrackTree from "@/components/screens/TrackTree";

export function generateStaticParams() {
  return TRACKS.map((t) => ({ track: t.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ track: string }> }) {
  const track = trackById((await params).track);
  return { title: track ? `${track.name} · StackQuest` : "StackQuest" };
}

export default async function TrackPage({ params }: { params: Promise<{ track: string }> }) {
  const { track } = await params;
  if (!trackById(track)) notFound();
  return <TrackTree trackId={track} catalog={await getCatalog()} />;
}
