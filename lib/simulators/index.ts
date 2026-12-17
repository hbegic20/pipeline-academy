import type { RunEvent } from "../types";
import { ALL_CI_STEPS, CI_STEPS, simulateCi, workflowYaml, type CiStep } from "./ci";
import { AGENT_STEPS, ALL_AGENT_STEPS, agentCode, simulateAgent, type AgentStep } from "./agent";

/** What the build step needs from a lesson's rules engine. */
export type Simulator = {
  steps: Record<string, { name: string }>;
  all: string[];                          // every step, in an order that passes
  preview: (steps: string[]) => string;   // the code or config the player's steps produce
  run: (steps: string[]) => RunEvent[];
  predict: string;                        // the question asked before a run
  retry: string;
};

export const SIMS: Record<"ci" | "agent", Simulator> = {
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
};
