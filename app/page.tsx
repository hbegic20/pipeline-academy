import Link from "next/link";
import { listLessons } from "@/lib/lessons";

// The tracks; lessons with a file in content/lessons are playable, the rest are planned.
const TRACKS = [
  {
    name: "DevOps for developers",
    stages: [
      { stage: "Ship your code", topics: [["ci-github-actions", "CI with GitHub Actions"], ["docker", "Docker"], ["secrets", "Environments and secrets"], ["deploys", "Deploy strategies and rollbacks"]] },
      { stage: "Run it in the cloud", topics: [["cloud", "Cloud basics"], ["scaling", "Load balancing and autoscaling"], ["iac", "Infrastructure as code"], ["k8s", "Kubernetes basics"]] },
    ],
  },
  {
    name: "AI engineering",
    stages: [
      { stage: "Build with LLMs", topics: [["llm-tools-mcp", "LLMs, tools and MCP"], ["prompts-evals", "Prompts and evals"], ["rag", "RAG: answer from your docs"], ["agents", "Agents and workflows"]] },
    ],
  },
];

export default async function Home() {
  const lessons = await listLessons();
  const byId = new Map(lessons.map((l) => [l.id, l]));
  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <h1 className="mb-6 font-display text-4xl font-bold">Your skill tree</h1>
      {TRACKS.map((track) => (
        <div key={track.name} className="mb-10">
          <p className="mb-3 text-sm font-semibold text-mute">{track.name}</p>
          {track.stages.map((s) => (
            <section key={s.stage} className="mb-8">
              <h2 className="mb-3 font-display text-lg font-bold">{s.stage}</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {s.topics.map(([id, name]) => {
                  const l = byId.get(id);
                  return l ? (
                    <Link key={id} href={`/learn/${id}`} className="rounded-2xl border-2 border-accent bg-surface p-4">
                      <div className="font-semibold">{name}</div>
                      <div className="text-sm text-mute">{l.summary}</div>
                      <div className="mt-1 text-xs font-semibold text-accent">▶ Play · {l.minutes} min · +{l.xp} XP</div>
                    </Link>
                  ) : (
                    <div key={id} className="rounded-2xl border-2 border-line bg-surface p-4 opacity-60">
                      <div className="font-semibold">{name}</div>
                      <div className="text-xs font-semibold text-mute">Coming soon</div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ))}
    </main>
  );
}
