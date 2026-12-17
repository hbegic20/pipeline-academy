import type { RunEvent } from "../types";

export type Side = "s" | "c";
export type RenderComp = { id: string; side: Side; kb: number; err?: boolean };

export const COMPONENTS = [
  { id: "Header", why: "Logo and links", kb: 8, data: false, needsBrowser: false },
  { id: "ProductList", why: "Reads products from the database", kb: 24, data: true, needsBrowser: false },
  { id: "Reviews", why: "Reads reviews from the database", kb: 18, data: true, needsBrowser: false },
  { id: "LikeButton", why: "onClick + useState", kb: 4, data: false, needsBrowser: true },
  { id: "SearchBox", why: "Updates as you type", kb: 6, data: false, needsBrowser: true },
];
export const RUNTIME_KB = 40;
export const JS_BUDGET = 55;

export type Sides = Record<string, Side>;
export const allClient = (): Sides => Object.fromEntries(COMPONENTS.map((c) => [c.id, "c"]));

export function renderReport(sides: Sides) {
  const client = COMPONENTS.filter((c) => sides[c.id] === "c");
  const kb = (client.length ? RUNTIME_KB : 0) + client.reduce((n, c) => n + c.kb, 0);
  const broken = COMPONENTS.filter((c) => c.needsBrowser && sides[c.id] === "s");
  const dataInBrowser = COMPONENTS.filter((c) => c.data && sides[c.id] === "c");
  return {
    kb, broken, dataInBrowser,
    goal: !broken.length && kb <= JS_BUDGET,
    stats: [
      { label: "JS to browser", value: `${kb} KB`, score: Math.max(5, 100 - kb) },
      { label: "Interactive parts", value: broken.length ? "broken" : "working", score: broken.length ? 10 : 95 },
      { label: "Data fetching", value: dataInBrowser.length ? "in browser" : "on server", score: dataInBrowser.length ? 35 : 95 },
    ],
  };
}

export const renderSetup = (sides: Sides) => ({ components: COMPONENTS.map((c) => ({ id: c.id, side: sides[c.id], kb: c.kb })) });

export function simulateRender(sides: Sides): RunEvent[] {
  const r = renderReport(sides);
  const server = COMPONENTS.filter((c) => sides[c.id] === "s");
  const client = COMPONENTS.filter((c) => sides[c.id] === "c");
  const ev: RunEvent[] = [{ node: "browser", title: "Request the page", ok: 1, t: "0.00s", log: "GET /products", why: "The browser asks the Next.js server for the page." }];
  if (r.broken.length) {
    ev.push({ node: "server", title: "Build failed", ok: 0, t: "0.01s", log: `Error: useState only works in Client Components.\nAdd the "use client" directive at the top of ${r.broken[0].id}.tsx`, why: `${r.broken.map((c) => c.id).join(" and ")} handle clicks or typing. That needs JavaScript in the browser, so they must be Client Components.` });
    return ev;
  }
  ev.push({ node: "server", title: "Render on the server", ok: 1, t: "0.05s", log: server.length ? `✓ Server Components: ${server.map((c) => c.id).join(", ")}` : "No Server Components: everything waits for JavaScript", why: "Server Components run only here. Their code never reaches the browser; only the HTML they produce does." });
  if (server.some((c) => c.data)) ev.push({ node: "db", title: "Read from the database", ok: 1, t: "0.12s", log: "✓ SELECT * FROM products · 24 rows", why: "Server code can talk to the database directly, with secrets that never leave the server." });
  ev.push({ node: "browser", title: "HTML arrives", ok: 1, t: "0.40s", log: "✓ 200 OK · first paint 0.4 s", why: "The browser can show the page as soon as the HTML arrives." });
  if (client.length) ev.push({ node: "browser", title: "Download JavaScript", ok: r.kb > JS_BUDGET ? 2 : 1, t: "0.60s", log: `${r.kb > JS_BUDGET ? "⚠" : "✓"} ${r.kb} KB: React ${RUNTIME_KB} KB + ${client.map((c) => `${c.id} ${c.kb} KB`).join(" + ")}`, why: "Every Client Component ships its JavaScript to the browser so it can react to clicks and typing. More client code means a slower start on phones." });
  for (const c of r.dataInBrowser) ev.push({ node: "browser", title: `${c.id} fetches in the browser`, ok: 2, t: "1.40s", log: `⚠ useEffect → GET /api/${c.id.toLowerCase()} · spinner for 0.8 s`, why: "A Client Component can’t read the database. It has to wait for JavaScript, then make a second request, so the user sees a spinner first." });
  ev.push({ node: "browser", title: r.goal && !r.dataInBrowser.length ? "Page ready" : "Page ready, but…", ok: r.goal && !r.dataInBrowser.length ? 1 : 2, t: r.dataInBrowser.length ? "1.40s" : "0.70s", log: `${r.goal ? "✓" : "⚠"} Interactive · ${r.kb} KB of JavaScript`, why: r.goal ? "Data is read on the server and only the interactive parts ship JavaScript." : `The goal is under ${JS_BUDGET} KB of JavaScript. Move components that only show data back to the server.` });
  return ev;
}

export function renderDemo() {
  const comps = [{ id: "Header", side: "s", kb: 8 }, { id: "ProductList", side: "s", kb: 24 }, { id: "LikeButton", side: "c", kb: 4 }];
  const events: RunEvent[] = [
    { node: "browser", title: "Request the page", ok: 1, t: "0.00s", log: "GET /products", why: "The browser asks the Next.js server for the page." },
    { node: "server", title: "Render Server Components", ok: 1, t: "0.05s", log: "✓ Header, ProductList", why: "Blue cubes are Server Components. They run only on the server." },
    { node: "db", title: "ProductList reads the database", ok: 1, t: "0.12s", log: "✓ SELECT * FROM products · 24 rows", why: "A Server Component can be async and query the database directly." },
    { node: "server", title: "HTML is ready", ok: 1, t: "0.30s", log: "✓ <ul><li>Trail shoes</li>…</ul>", why: "The server turns the components into plain HTML." },
    { node: "browser", title: "HTML arrives", ok: 1, t: "0.40s", log: "✓ first paint 0.4 s", why: "The page is visible before any JavaScript has loaded." },
    { node: "browser", title: "JavaScript for LikeButton", ok: 1, t: "0.60s", log: "✓ 44 KB: React 40 KB + LikeButton 4 KB", why: "The gold cube is a Client Component. Its code is sent to the browser so the button can react to clicks." },
  ];
  return { events, setup: { components: comps } };
}
