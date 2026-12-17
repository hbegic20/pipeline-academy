import { getCatalog } from "@/lib/lessons";
import ProgressScreen from "@/components/screens/ProgressScreen";

export const metadata = { title: "Progress · StackQuest" };

export default async function ProgressPage() {
  return <ProgressScreen catalog={await getCatalog()} />;
}
