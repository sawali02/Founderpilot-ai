type Tone = "slate" | "green" | "amber" | "red" | "indigo";
const MAP: Record<string, { label: string; tone: Tone; done?: boolean }> = {
  created: { label: "Not started", tone: "slate" },
  running_ideation: { label: "Generating ideas", tone: "indigo" },
  awaiting_idea_selection: { label: "Your turn: pick ideas", tone: "amber" },
  running_research: { label: "Researching", tone: "indigo" },
  research_failed: { label: "Research failed (retry)", tone: "red" },
  awaiting_mvp_direction: { label: "Your turn: choose MVP", tone: "amber" },
  planning: { label: "Planning", tone: "indigo" },
  planning_failed: { label: "Planning failed (retry)", tone: "red" },
  blueprint_ready: { label: "Blueprint ready", tone: "green", done: true },
};
export const stageInfo = (s: string) => MAP[s] ?? { label: s, tone: "slate" as Tone };
export const STEPS = ["Ideas", "Select", "Research", "Validate", "Decide", "Blueprint"];
export function stepIndex(s: string): number {
  if (["created", "running_ideation"].includes(s)) return 0;
  if (s === "awaiting_idea_selection") return 1;
  if (["running_research", "research_failed"].includes(s)) return 2;
  if (s === "awaiting_mvp_direction") return 4;
  if (["planning", "planning_failed"].includes(s)) return 5;
  return 6;
}
