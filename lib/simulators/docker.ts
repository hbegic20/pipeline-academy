import type { RunEvent } from "../types";

export const LAYERS = {
  from: { name: "FROM node:22-alpine", sec: 0, mb: 180, color: "#7cc4ff", why: "The base image: a tiny Linux with Node.js 22 already installed. Every image starts from one." },
  workdir: { name: "WORKDIR /app", sec: 0, mb: 0, color: "#9db0c0", why: "Sets the folder inside the image where the next commands run." },
  pkg: { name: "COPY package*.json ./", sec: 1, mb: 1, color: "#ffd36b", why: "Copies only the dependency list. It rarely changes, so the slow install after it can stay cached." },
  ci: { name: "RUN npm ci", sec: 38, mb: 620, color: "#ff8a5c", why: "Installs dependencies. It’s slow and big, so you want Docker to reuse this layer whenever package.json hasn’t changed." },
  src: { name: "COPY . .", sec: 2, mb: 40, color: "#ffd36b", why: "Copies your source code. It changes on almost every commit, so every layer after it must be rebuilt." },
  build: { name: "RUN npm run build", sec: 24, mb: 480, color: "#ff8a5c", why: "Builds the Next.js app for production." },
  cmd: { name: "CMD [\"npm\",\"start\"]", sec: 0, mb: 0, color: "#5fd3a3", why: "The command a container runs when it starts. It adds no files." },
  rm: { name: "RUN rm -rf node_modules", sec: 3, mb: 0, color: "#9db0c0", why: "Deletes files, but only in this new layer. The files still exist in the layer below, so the image is not smaller." },
  rt: { name: "FROM node:22-alpine AS runner", sec: 0, mb: 180, color: "#7cc4ff", why: "A fresh, clean stage. Nothing from the build stage comes along unless you copy it." },
  out: { name: "COPY --from=build /app/.next/standalone ./", sec: 1, mb: 60, color: "#5fd3a3", why: "Copies only the built app from the build stage. No dev dependencies, no source code." },
} as const;
export type LayerId = keyof typeof LAYERS;

const PALETTE = ["from", "workdir", "pkg", "ci", "src", "build", "cmd"] as const;
export type DockerStep = (typeof PALETTE)[number];
export const DOCKER_STEPS = Object.fromEntries(PALETTE.map((id) => [id, { name: LAYERS[id].name }])) as Record<DockerStep, { name: string }>;
export const ALL_DOCKER_STEPS = [...PALETTE] as DockerStep[];

export const imageMb = (layers: string[]) => layers.reduce((n, id) => n + (LAYERS[id as LayerId]?.mb ?? 0), 0);
export const dockerfile = (layers: string[]) => layers.map((id) => LAYERS[id as LayerId].name).join("\n");

const clock = (s: number) => `0:${String(s).padStart(2, "0")}`;

export function simulateDocker(list: DockerStep[]): RunEvent[] {
  const ev: RunEvent[] = [{ node: "L0", title: "Code change", ok: 1, t: "0:00", log: '$ git commit -m "fix cart total"\n 1 file changed (src/cart.ts)', why: "You changed one line of source code and rebuild the image. Docker reuses every layer it can, from the bottom up, until it reaches the first layer whose input changed." }];
  if (list[0] !== "from") {
    ev.push({ node: "L0", title: list[0] ? LAYERS[list[0]].name : "Empty Dockerfile", ok: 0, t: "0:00", code: list[0] ? LAYERS[list[0]].name : "", log: "ERROR: failed to solve: no build stage in current context", why: "Every Dockerfile must start with FROM, the base image everything else is stacked on." });
    return ev;
  }
  const has = new Set<string>();
  let dirty = false, total = 0;
  for (let i = 0; i < list.length; i++) {
    const id = list[i], d = LAYERS[id];
    const e: RunEvent = { node: `L${i}`, title: d.name, code: d.name, ok: 1, t: clock(total), log: "", why: "" };
    if (id === "ci" && !has.has("pkg") && !has.has("src")) Object.assign(e, { ok: 0, log: "npm error code ENOENT\nnpm error Could not read package.json", why: "The image has no package.json yet. Copy it in before running npm ci." });
    else if (id === "build" && !has.has("ci")) Object.assign(e, { ok: 0, log: "sh: next: not found", why: "Next.js is a dependency. It only exists after npm ci, so the build must come after the install." });
    else if (id === "build" && !has.has("src")) Object.assign(e, { ok: 0, log: "Error: Couldn’t find any `pages` or `app` directory", why: "Only package.json was copied, not your source code. Add COPY . . before the build." });
    if (e.ok === 0) { ev.push(e); return ev; }
    if (id === "src") dirty = true;
    const rebuilt = dirty && d.sec > 0;
    if (rebuilt) total += d.sec;
    e.t = clock(total);
    e.log = `[${i + 1}/${list.length}] ${d.name}\n  ${rebuilt ? `rebuilt in ${d.sec}s` : "✓ CACHED"}`;
    e.why = d.why + (rebuilt && id !== "src" ? " It was rebuilt because a layer below it changed." : !rebuilt && d.sec ? " Reused from cache: nothing below it changed." : "");
    has.add(id);
    ev.push(e);
  }
  const fast = total <= 30, missingCmd = !has.has("cmd");
  ev.push({
    node: "img",
    title: fast && !missingCmd ? "Image ready" : "Image ready, but…",
    ok: fast && !missingCmd ? 1 : 2,
    t: clock(total),
    log: `${fast && !missingCmd ? "✓ " : "⚠ "}Rebuild took ${total}s · image ${imageMb(list)} MB`,
    why: missingCmd
      ? "There’s no CMD, so a container from this image would start and exit immediately."
      : fast
        ? "Only the layers after your code change were rebuilt. The slow npm ci came straight from cache."
        : "npm ci ran again although no dependency changed. It sits above COPY . ., and a code change invalidates every layer after it. Copy package*.json first and install before copying the source.",
  });
  return ev;
}
