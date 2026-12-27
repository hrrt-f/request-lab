import type { Settings } from "./network";

export type Step = { wait: number; type?: string; settings?: Partial<Settings> };
export type ScenarioId = "typing" | "hiccup" | "outage";
export type Scenario = { settings: Settings; steps: Step[] };

export const scenarios: Record<ScenarioId, Scenario> = {
  typing: {
    settings: { speed: "uneven", server: "ok" },
    steps: ["l", "la", "lam", "lamp"].map((type) => ({ wait: 260, type })),
  },
  hiccup: {
    settings: { speed: "fast", server: "hiccup" },
    steps: [{ wait: 200, type: "tent" }],
  },
  outage: {
    settings: { speed: "fast", server: "down" },
    steps: [
      { wait: 200, type: "stove" },
      { wait: 3200, settings: { server: "ok" } },
    ],
  },
};

export function play(steps: Step[], perform: (step: Step) => void) {
  let elapsed = 0;
  const timers = steps.map((step) => setTimeout(() => perform(step), (elapsed += step.wait)));
  return () => timers.forEach(clearTimeout);
}
