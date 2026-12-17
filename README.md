# StackQuest

Learn how software systems work by watching them run in 3D. Two tracks so far: **DevOps** (playable: *CI with GitHub Actions*) and **AI engineering** (playable: *LLMs, tools and MCP*).

## Run it

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build (also checks every lesson file)
```

## Push it to your GitHub repo

```bash
git init
git add .
git commit -m "Starter: lesson engine, 3D pipeline scene, CI lesson"
git branch -M main
git remote add origin https://github.com/<you>/<your-repo>.git
git push -u origin main
```

Then import the repo on vercel.com to get a live URL with a preview for every pull request.

## How it fits together

```
app/
  page.tsx                  skill tree (lessons with a file are playable)
  learn/[lesson]/page.tsx   loads a lesson file on the server, renders the player
  manifest.ts               PWA manifest
components/
  lesson/LessonPlayer.tsx   the five steps: concept, build, ticket, incident, quiz
  lesson/Timeline.tsx       "replay and explain": every event, its log, why, and the line behind it
  scene/PipelineScene.tsx   React Three Fiber scene: laptop, repo, gates, preview, production (+ shared Stage, Label, Pipe, Commit)
  scene/AgentScene.tsx      LLM tool-use loop: customer, your app (MCP client), Claude, MCP server, orders DB
content/lessons/*.yaml      one file per lesson: text, choices and scripted runs
lib/
  types.ts                  lesson schema (zod); a bad lesson file fails the build
  lessons.ts                reads and validates lesson files
  simulators/index.ts       picks a lesson's rules engine from its `kind`
  simulators/ci.ts          the CI rules engine: decides pass or fail, never AI
  simulators/agent.ts       the LLM + MCP rules engine: tool_use needs a tool_result, tools must be listed, and so on
```

## Adding a lesson

1. Copy a lesson in `content/lessons/` and change the text, choices and run events. `kind` (`ci` or `agent`) picks the scene and rules engine; `links` adds a "Go deeper" list to the end screen.
2. Add its id to a track in `app/page.tsx`.
3. `npm run build` validates it.

A lesson needing a new kind of 3D scene (Docker image tower, cache) gets a new `kind`, a simulator in `lib/simulators/` and a component in `components/scene/`; the look follows the design system (colour = meaning, objects on round plinths, labels over objects).

## Next steps

- Service worker for offline play (Serwist)
- Supabase for login and saving progress
- Docker lesson and its scene
- Review (spaced repetition) and progress screens from the designs

The AI lessons link to the free Anthropic Academy courses (academy.claude.com) for depth. Academy content may be linked but not copied or rehosted, so lesson text here is our own.
