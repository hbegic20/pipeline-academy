import type { Kind, RunEvent, Setup } from "../types";
import { ALL_CI_STEPS, CI_STEPS, simulateCi, workflowYaml, type CiStep } from "./ci";
import { AGENT_STEPS, ALL_AGENT_STEPS, agentCode, simulateAgent, type AgentStep } from "./agent";
import { ALL_DOCKER_STEPS, DOCKER_STEPS, dockerfile, simulateDocker, type DockerStep } from "./docker";
import { renderDemo } from "./render";
import { cacheDemo } from "./cache";

export type Simulator = {
  steps: Record<string, { name: string }>;
  all: string[];
  preview: (steps: string[]) => string;
  run: (steps: string[]) => RunEvent[];
  setup?: (steps: string[]) => Setup;
  predict: string;
  retry: string;
};

export const SIMS: Partial<Record<Kind, Simulator>> = {
  ci: {
    steps: CI_STEPS, all: ALL_CI_STEPS,
    preview: (s) => workflowYaml(s as CiStep[]), run: (s) => simulateCi(s as CiStep[]),
    predict: "Before you run it: will this workflow pass?", retry: "Change the workflow and run again",
  },
  agent: {
    steps: AGENT_STEPS, all: ALL_AGENT_STEPS,
    preview: (s) => agentCode(s as AgentStep[]), run: (s) => simulateAgent(s as AgentStep[]),
    predict: "Before you run it: will the customer get a real answer?", retry: "Change the code and run again",
  },
  docker: {
    steps: DOCKER_STEPS, all: ALL_DOCKER_STEPS,
    preview: dockerfile, run: (s) => simulateDocker(s as DockerStep[]), setup: (s) => ({ layers: s }),
    predict: "You changed one line in src/cart.ts. Will the rebuild pass in under 30 seconds?", retry: "Change the Dockerfile and rebuild",
  },
};

export function demoOf(kind: Kind): { events: RunEvent[]; setup: Setup } {
  if (kind === "render") return renderDemo();
  if (kind === "cache") return cacheDemo();
  const sim = SIMS[kind]!;
  return { events: sim.run(sim.all), setup: sim.setup?.(sim.all) ?? {} };
}
