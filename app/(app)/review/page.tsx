import { getCatalog } from "@/lib/lessons";
import Review from "@/components/screens/Review";

export const metadata = { title: "Review · StackQuest" };

export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ practice?: string }> }) {
  const { practice } = await searchParams;
  return <Review key={practice ?? "due"} catalog={await getCatalog()} practice={practice} />;
}
