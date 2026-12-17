import { getCatalog } from "@/lib/lessons";
import Home from "@/components/screens/Home";

export default async function HomePage() {
  return <Home catalog={await getCatalog()} />;
}
