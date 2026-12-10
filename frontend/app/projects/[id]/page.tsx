"use client";
import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Check, Lightbulb, Search, Scale, FileText, Sparkles, RotateCcw, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import type { Idea, Project, Research } from "@/types";
import { Badge, Button, ErrorBox, Spinner } from "@/components/ui";
import IdeaExplorer from "@/components/IdeaExplorer";
import ResearchDashboard from "@/components/ResearchDashboard";
import ValidationPanel, { Decision } from "@/components/ValidationPanel";
import BlueprintPanel from "@/components/BlueprintPanel";
import { STEPS, stageInfo, stepIndex } from "@/lib/stages";

type Tab = "ideas" | "research" | "validation" | "blueprint";
const AFTER_RESEARCH = ["awaiting_mvp_direction", "planning", "planning_failed", "blueprint_ready"];
const TAB_ICON = { ideas: Lightbulb, research: Search, validation: Scale, blueprint: FileText };

function Stepper({ step }: { step: number }) {
  return (<ol className="flex items-center gap-1 overflow-x-auto pb-1">{STEPS.map((l, i) => {
    const done = i < step, cur = i === step;
    return (<li key={l} className="flex flex-1 items-center gap-1 last:flex-none">
      <div className="flex shrink-0 items-center gap-2">
        <span className={`grid h-7 w-7 place-items-center rounded-full text-xs font-semibold transition ${done ? "bg-emerald-500 text-white" : cur ? "bg-indigo-600 text-white ring-4 ring-indigo-100" : "bg-slate-100 text-slate-400 ring-1 ring-inset ring-slate-200"}`}>
          {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}</span>
        <span className={`whitespace-nowrap text-sm ${cur ? "font-semibold text-slate-900" : done ? "font-medium text-slate-700" : "text-slate-400"}`}>{l}</span>
      </div>
      {i < STEPS.length - 1 && <span className={`mx-2 h-px min-w-4 flex-1 ${done ? "bg-emerald-300" : "bg-slate-200"}`} />}
    </li>); })}</ol>);
}

function ActionCard({ tone, icon: I, title, children }: { tone: "indigo" | "red"; icon: typeof Sparkles; title: string; children: ReactNode }) {
  const t = tone === "red" ? "border-red-200 bg-gradient-to-br from-red-50 to-white" : "border-indigo-200 bg-gradient-to-br from-indigo-50 to-white";
  const ic = tone === "red" ? "bg-red-100 text-red-600" : "bg-indigo-100 text-indigo-600";
  return (<div className={`flex flex-col gap-4 rounded-2xl border p-6 shadow-card sm:flex-row sm:items-center ${t}`}>
    <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${ic}`}><I className="h-5 w-5" /></span>
    <div className="flex-1"><div className="font-semibold text-slate-900">{title}</div></div>
    <div className="flex flex-col gap-2 sm:items-end">{children}</div>
  </div>);
}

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
  const meta = [p.industry, p.geography, p.budget !== undefined && p.currency ? `${p.currency} ${p.budget.toLocaleString()} budget` : null].filter(Boolean) as string[];

  return (<div className="space-y-6">
    <Link href="/projects" className="no-print inline-flex items-center gap-1 text-sm text-slate-500 transition hover:text-slate-900"><ArrowLeft className="h-4 w-4" />All projects</Link>

    <header className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">{p.name}</h1>
        <Badge tone={info.tone} dot>{info.label}</Badge>
      </div>
      {p.problem_statement && <p className="mt-2 max-w-3xl leading-relaxed text-slate-600">{p.problem_statement}</p>}
      {meta.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{meta.map((m) => <span key={m} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{m}</span>)}</div>}
      <div className="no-print mt-6 border-t border-slate-100 pt-5"><Stepper step={step} /></div>
    </header>
    <ErrorBox message={err} />

    {s === "created" && <ActionCard tone="indigo" icon={Sparkles} title="Ready. The Ideation Agent will generate 5-10 solutions, then pause for your selection.">
      <Button size="lg" loading={busy} onClick={() => run(() => api.start(id))}>Generate ideas</Button>{busy && <p className="text-xs text-slate-500">Calling the LLM...</p>}</ActionCard>}
    {s === "research_failed" && <ActionCard tone="red" icon={RotateCcw} title="Research or validation hit an LLM error. Your selection is saved; retry resumes from the failed step.">
      <Button variant="danger" loading={busy} onClick={() => run(() => api.retryResearch(id))}>Retry</Button></ActionCard>}
    {s === "planning_failed" && <ActionCard tone="red" icon={RotateCcw} title="Planning hit an LLM error. Your decision is saved.">
      <Button variant="danger" loading={busy} onClick={() => run(() => api.retryPlanning(id))}>Retry planning</Button></ActionCard>}
    {busy && ["awaiting_idea_selection", "awaiting_mvp_direction"].includes(s) && <div className="flex items-center gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-800">
      <Loader2 className="h-4 w-4 animate-spin" />Working... this can take a few minutes. Keep this tab open.</div>}

    {tabs.some(([, , on]) => on) && <div className="no-print inline-flex gap-1 rounded-xl border border-slate-200/80 bg-white p-1 shadow-card">{tabs.filter(([, , on]) => on).map(([t, l]) => {
      const I = TAB_ICON[t];
      return (<button key={t} onClick={() => setTab(t)} className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${active === t ? "bg-indigo-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}>
        <I className="h-4 w-4" />{l}</button>); })}</div>}

    {active === "ideas" && s !== "created" && <IdeaExplorer ideas={ideas} editable={s === "awaiting_idea_selection"} busy={busy} onSubmit={(ids, notes) => run(() => api.approveIdeas(id, ids, notes))} />}
    {active === "research" && <ResearchDashboard items={research} />}
    {active === "validation" && <ValidationPanel projectId={id} canDecide={s === "awaiting_mvp_direction"} busy={busy} onDecide={(d: Decision) => run(() => api.approveMvp(id, d))} />}
    {active === "blueprint" && <BlueprintPanel projectId={id} />}
  </div>);
}
