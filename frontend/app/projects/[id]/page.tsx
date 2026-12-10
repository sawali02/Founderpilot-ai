"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import type { Idea, Project, Research } from "@/types";
import { Badge, Button, Card, ErrorBox, Spinner } from "@/components/ui";
import IdeaExplorer from "@/components/IdeaExplorer";
import ResearchDashboard from "@/components/ResearchDashboard";
import ValidationPanel, { Decision } from "@/components/ValidationPanel";
import BlueprintPanel from "@/components/BlueprintPanel";
import { STEPS, stageInfo, stepIndex } from "@/lib/stages";

type Tab = "ideas" | "research" | "validation" | "blueprint";
const AFTER_RESEARCH = ["awaiting_mvp_direction", "planning", "planning_failed", "blueprint_ready"];

export default function ProjectPage() {
  const id = Number(useParams<{ id: string }>().id);
  const [p, setP] = useState<Project | null>(null);
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [research, setResearch] = useState<Research[]>([]);
  const [tab, setTab] = useState<Tab | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const proj = await api.project(id); setP(proj);
      if (proj.workflow_status !== "created") setIdeas(await api.ideas(id));
      if (AFTER_RESEARCH.includes(proj.workflow_status)) setResearch(await api.research(id));
    } catch (e) { setErr((e as Error).message); }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  async function run(fn: () => Promise<unknown>) {
    setBusy(true); setErr(null);
    try { await fn(); } catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); await load(); setTab(null); }
  }
  if (!p) return err ? <ErrorBox message={err} /> : <Spinner label="Loading project" />;

  const s = p.workflow_status, info = stageInfo(s), step = stepIndex(s);
  const tabs: [Tab, string, boolean][] = [["ideas", "Ideas", s !== "created"], ["research", "Research", AFTER_RESEARCH.includes(s)],
    ["validation", "Validation", AFTER_RESEARCH.includes(s)], ["blueprint", "Blueprint", s === "blueprint_ready"]];
  const defaultTab: Tab = s === "blueprint_ready" ? "blueprint" : s === "awaiting_mvp_direction" ? "validation" : "ideas";
  const active = tab ?? defaultTab;

  return (<div className="space-y-6">
    <div><div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-semibold">{p.name}</h1><Badge tone={info.tone}>{info.label}</Badge></div>
      <p className="mt-1 text-sm text-slate-600">{p.problem_statement}</p></div>
    <ol className="flex flex-wrap gap-2 text-xs">{STEPS.map((l, i) => (<li key={l} className={`rounded-full px-3 py-1 ${i < step ? "bg-emerald-100 text-emerald-800" : i === step ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500"}`}>{l}</li>))}</ol>
    <ErrorBox message={err} />

    {s === "created" && <Card className="space-y-3"><p className="text-sm">Ready. The Ideation Agent will generate 5-10 solutions, then pause for your selection.</p>
      <Button loading={busy} onClick={() => run(() => api.start(id))}>Generate ideas</Button>{busy && <p className="text-sm text-slate-600">Calling the LLM...</p>}</Card>}
    {s === "research_failed" && <Card className="space-y-3 border-red-300"><p className="text-sm">Research or validation hit an LLM error. Your selection is saved; retry resumes from the failed step.</p>
      <Button loading={busy} onClick={() => run(() => api.retryResearch(id))}>Retry</Button></Card>}
    {s === "planning_failed" && <Card className="space-y-3 border-red-300"><p className="text-sm">Planning hit an LLM error. Your decision is saved.</p>
      <Button loading={busy} onClick={() => run(() => api.retryPlanning(id))}>Retry planning</Button></Card>}
    {busy && ["awaiting_idea_selection", "awaiting_mvp_direction"].includes(s) && <Spinner label="Working..." />}

    <div className="no-print flex gap-1 border-b border-slate-200">{tabs.filter(([, , on]) => on).map(([t, l]) => (
      <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 text-sm ${active === t ? "border-b-2 border-indigo-600 font-medium text-indigo-700" : "text-slate-500"}`}>{l}</button>))}</div>

    {active === "ideas" && s !== "created" && <IdeaExplorer ideas={ideas} editable={s === "awaiting_idea_selection"} busy={busy} onSubmit={(ids, notes) => run(() => api.approveIdeas(id, ids, notes))} />}
    {active === "research" && <ResearchDashboard items={research} />}
    {active === "validation" && <ValidationPanel projectId={id} canDecide={s === "awaiting_mvp_direction"} busy={busy} onDecide={(d: Decision) => run(() => api.approveMvp(id, d))} />}
    {active === "blueprint" && <BlueprintPanel projectId={id} />}
  </div>);
}
