export type Topic = { id: string; name: string; blurb: string };
export type Section = { name: string; topics: Topic[] };
export type TrackId = "devops" | "next" | "ai";
export type Track = { id: TrackId; name: string; tagline: string; color: "ok" | "sky" | "gold"; sections: Section[] };

const t = (id: string, name: string, blurb: string): Topic => ({ id, name, blurb });

export const TRACKS: Track[] = [
  {
    id: "devops",
    name: "DevOps",
    tagline: "Ship code safely: CI, Docker, cloud, monitoring",
    color: "ok",
    sections: [
      { name: "Foundations", topics: [
        t("linux-shell", "Linux and the shell", "Processes, files, permissions, SSH"),
        t("networking", "Networking basics", "DNS, HTTP, ports, TLS"),
        t("git-workflows", "Git workflows", "Branches, PRs, reviews"),
      ] },
      { name: "Ship your code", topics: [
        t("ci-github-actions", "CI with GitHub Actions", "Every push is checked automatically"),
        t("docker", "Docker", "Package the app with its environment"),
        t("secrets", "Environments and secrets", "dev, staging, production; keys"),
        t("deploys", "Deploy strategies and rollbacks", "Rolling, blue-green, canary"),
      ] },
      { name: "Run it in the cloud", topics: [
        t("cloud", "Cloud basics", "Compute, storage, managed DBs, IAM"),
        t("scaling", "Load balancing and autoscaling", "Handle traffic spikes"),
        t("iac", "Infrastructure as code", "Terraform: servers defined in files"),
        t("k8s", "Kubernetes basics", "Pods, deployments, services"),
      ] },
      { name: "Observe and respond", topics: [
        t("observability", "Logs, metrics and traces", "See what production is doing"),
        t("incidents", "Alerts and incidents", "On-call, runbooks, postmortems"),
        t("devsecops", "Security basics", "Least privilege, scanning, patching"),
      ] },
    ],
  },
  {
    id: "next",
    name: "React and Next.js",
    tagline: "From components to caching and deploys",
    color: "sky",
    sections: [
      { name: "React foundations", topics: [
        t("jsx-components", "JSX and components", "Build UI from small functions"),
        t("props", "Props", "Pass data into components"),
        t("use-state", "State with useState", "Make components remember things"),
        t("events-forms", "Events and forms", "onClick, onChange, controlled inputs"),
        t("lists-keys", "Lists and keys", "Render arrays the right way"),
        t("use-effect", "useEffect, and when not to", "Sync with the outside world"),
        t("context", "Context", "Share data without prop drilling"),
        t("custom-hooks", "Custom hooks", "Reuse logic between components"),
        t("typescript-react", "TypeScript for React", "Type props, state and events"),
        t("react-compiler", "React Compiler and memo", "Why re-renders happen and how they are avoided"),
      ] },
      { name: "Next.js core", topics: [
        t("app-router", "App Router and files", "page, layout, route folders"),
        t("layouts-navigation", "Layouts and navigation", "Shared UI, Link, prefetching"),
        t("dynamic-routes", "Dynamic routes", "[slug], params, generateStaticParams"),
        t("server-client-components", "Server and Client Components", "What runs where, and “use client”"),
        t("loading-errors", "Loading and errors", "loading.tsx, error.tsx, not-found"),
        t("metadata-seo", "Metadata and SEO", "Titles, Open Graph, sitemaps"),
        t("images-fonts", "Images and fonts", "next/image, next/font"),
      ] },
      { name: "Data and rendering", topics: [
        t("server-fetching", "Fetching data on the server", "async Server Components"),
        t("static-dynamic", "Static vs dynamic rendering", "When a page is built"),
        t("streaming-suspense", "Streaming and Suspense", "Show parts of the page early"),
        t("use-cache", "Caching with “use cache”", "Cache Components, revalidate, tags"),
        t("server-actions", "Server Actions", "Forms and mutations without an API"),
        t("route-handlers", "Route handlers", "Build API endpoints in app/api"),
      ] },
      { name: "Production", topics: [
        t("env-vars", "Environment variables", "Secrets vs NEXT_PUBLIC_"),
        t("auth-proxy", "Auth and proxy.ts", "Protect pages (formerly middleware)"),
        t("state-forms-scale", "State and forms at scale", "Zustand, React Hook Form, Zod"),
        t("testing", "Testing", "Vitest, Testing Library, Playwright"),
        t("performance", "Performance", "Bundle size, Core Web Vitals"),
        t("deploy-ci", "Deploy and CI", "Vercel, previews, GitHub Actions"),
      ] },
    ],
  },
  {
    id: "ai",
    name: "AI architecture",
    tagline: "RAG, agents, caching, cost and evals",
    color: "gold",
    sections: [
      { name: "Foundations", topics: [
        t("tokens-context", "Tokens and context", "What the model sees and what it costs"),
        t("prompts", "Prompts", "Clear instructions, examples, structure"),
        t("choosing-model", "Choosing a model", "Quality, speed and price trade-offs"),
        t("llm-apis", "LLM APIs and streaming", "Requests, responses, tokens as they arrive"),
      ] },
      { name: "RAG", topics: [
        t("rag-basics", "RAG basics", "Answer from your own documents"),
        t("embeddings-chunking", "Embeddings and chunking", "Turn text into searchable vectors"),
        t("vector-dbs", "Vector databases", "Store and search embeddings"),
        t("reranking", "Reranking", "Put the best passages first"),
      ] },
      { name: "Agents and tools", topics: [
        t("llm-tools-mcp", "LLMs, tools and MCP", "Give a model real data, safely"),
        t("agent-loops", "Agent loops", "Plan, act, observe, repeat"),
        t("agent-memory", "Memory", "What an agent keeps between turns"),
        t("guardrails", "Guardrails", "Limits, approvals and safe tools"),
      ] },
      { name: "Production", topics: [
        t("semantic-caching", "Semantic caching", "Reuse answers to similar questions"),
        t("streaming-ux", "Streaming", "Show answers as they are written"),
        t("queues-rate-limits", "Queues and rate limits", "Survive traffic spikes"),
        t("fallbacks", "Fallbacks", "Keep working when a provider fails"),
      ] },
      { name: "Cost and quality", topics: [
        t("evals", "Evals", "Measure whether a change helped"),
        t("monitoring-llm", "Monitoring", "Cost, latency and quality in production"),
        t("model-routing", "Model routing", "Send each request to the right model"),
        t("prompt-caching", "Prompt caching", "Pay less for repeated context"),
      ] },
      { name: "Security and ops", topics: [
        t("prompt-injection", "Prompt injection", "When the data gives orders"),
        t("pii-logging", "PII and logging", "Keep personal data out of places it shouldn't be"),
        t("deploying-ai", "Deploying AI apps", "Keys, limits and rollouts"),
        t("ci-for-prompts", "CI for prompts", "Test prompt changes before they ship"),
      ] },
    ],
  },
];

export const trackById = (id: string) => TRACKS.find((x) => x.id === id);
export const topicsOf = (track: Track) => track.sections.flatMap((s) => s.topics);

export function findTopic(id: string) {
  for (const track of TRACKS) for (const topic of topicsOf(track)) if (topic.id === id) return { track, topic };
  return null;
}

export function nextPlayable(lessonId: string, playable: Set<string>) {
  const found = findTopic(lessonId);
  if (!found) return null;
  const list = topicsOf(found.track).filter((x) => playable.has(x.id));
  const i = list.findIndex((x) => x.id === lessonId);
  return list[i + 1] ?? null;
}
