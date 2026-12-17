import type { RunEvent } from "../types";

/** The workflow steps a player can add, with the YAML each one writes. */
export const CI_STEPS = {
  checkout: { name: "Check out code", yaml: "- uses: actions/checkout@v4" },
  node: { name: "Set up Node 22", yaml: "- uses: actions/setup-node@v4\n  with:\n    node-version: 22" },
  install: { name: "Install deps", yaml: "- run: npm ci" },
  lint: { name: "Lint", yaml: "- run: npm run lint" },
  test: { name: "Test", yaml: "- run: npm test" },
  build: { name: "Build", yaml: "- run: npm run build" },
} as const;
export type CiStep = keyof typeof CI_STEPS;
export const ALL_CI_STEPS = Object.keys(CI_STEPS) as CiStep[];

export function workflowYaml(steps: CiStep[]): string {
  const head = "name: CI\non: pull_request\njobs:\n  check:\n    runs-on: ubuntu-latest\n    steps:\n";
  return head + steps.map((s) => CI_STEPS[s].yaml.split("\n").map((l) => "      " + l).join("\n")).join("\n");
}

const TIMES = ["0:05", "0:14", "0:32", "0:41", "0:58", "1:20"];

/**
 * The rules engine for the CI lesson. The outcome is decided here, never by AI:
 * a runner starts empty, tools come from node_modules, Next.js 16 needs Node >= 20.9.
 */
export function simulateCi(steps: CiStep[], opts: { missingEnv?: boolean; hasSecret?: boolean } = {}): RunEvent[] {
  const ev: RunEvent[] = [
    { node: "laptop", title: "git push", ok: 1, t: "0:00", log: "$ git push origin feature/cart\nTo github.com:acme/shop.git", why: "Your commits leave your laptop. Because this branch has an open pull request, GitHub starts the CI workflow." },
    { node: "github", title: "Workflow triggered", ok: 1, t: "0:01", log: "Run CI · triggered by pull_request #42\nRequested runner: ubuntu-latest", why: "GitHub reads .github/workflows/ci.yml and starts a brand-new, empty virtual machine called a runner." },
  ];
  let code = false, node = false, deps = false;
  const noCode = { ok: 0 as const, log: "npm error code ENOENT\nnpm error Could not read package.json", why: "The runner starts completely empty. Add “Check out code” as the first step." };

  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    const e: RunEvent = { node: `g${i}`, title: CI_STEPS[s].name, ok: 1, t: TIMES[i] ?? "1:30", log: "", why: "", code: CI_STEPS[s].yaml };
    if (s === "checkout") { code = true; Object.assign(e, { log: "✓ Checked out feature/cart (a1f9c2e)", why: "Copies your repository onto the empty runner." }); }
    else if (s === "node") { node = true; Object.assign(e, { log: "✓ Node.js v22.12.0 added to PATH", why: "Pins the Node.js version so CI matches your laptop. Next.js 16 needs Node 20.9 or newer." }); }
    else if (s === "install") {
      if (!code) Object.assign(e, noCode);
      else { deps = true; Object.assign(e, { log: "$ npm ci\nadded 412 packages in 18s", why: "npm ci installs exactly what package-lock.json says, so every run is identical." }); }
    } else {
      const tool = { lint: "eslint", test: "vitest", build: "next" }[s];
      if (!code) Object.assign(e, noCode);
      else if (!deps) Object.assign(e, { ok: 0, log: `sh: 1: ${tool}: not found`, why: `${tool} lives in node_modules, which only exists after “Install deps”.` });
      else if (s === "build" && !node) Object.assign(e, { ok: 0, log: 'You are using Node.js 18.19.0. For Next.js,\nNode.js version ">=20.9.0" is required.', why: "The runner’s default Node.js is too old. Add “Set up Node 22” before the build." });
      else if (s === "test" && opts.missingEnv && !opts.hasSecret) Object.assign(e, { ok: 0, log: " FAIL  tests/orders.test.ts\nError: Missing environment variable DATABASE_URL", why: "Your laptop has DATABASE_URL in a local .env file, which Git ignores. The runner never gets it." });
      else Object.assign(e, {
        lint: { log: "✓ No ESLint warnings or errors", why: "Linting catches likely bugs before a human reviews the code." },
        test: { log: "✓ 48 tests passed (6 files)", why: "If any test fails, the check turns red and the pull request can’t be merged." },
        build: { log: "✓ Compiled successfully", why: "Proves the app compiles in a clean environment, exactly like the deploy will." },
      }[s]);
    }
    ev.push(e);
    if (e.ok === 0) return ev;
  }
  ev.push({ node: "preview", title: "Preview deployed", ok: 1, t: "1:35", log: "✓ All checks have passed", why: "With every check green, a preview of this branch goes live for reviewers." });
  const missing = !steps.includes("test") ? "No tests ran, so nothing checked that the code works." : !steps.includes("build") ? "Nothing checked that the app builds." : "";
  if (missing) ev.push({ node: "preview", title: "Warning", ok: 2, t: "1:35", log: "⚠ " + missing, why: "Green only means every step you added passed. A missing step is a missing check." });
  return ev;
}
