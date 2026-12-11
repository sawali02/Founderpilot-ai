"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Check, ChevronDown, FileText, LayoutDashboard, Lightbulb, Lock, RotateCcw, Scale, Search, Sparkles } from "lucide-react";
import { api } from "@/lib/api";
import { stageInfo, stepIndex, STEPS } from "@/lib/stages";
import type { Idea, Project, Research } from "@/types";
import { Badge, Button, Card, ErrorBox, PageHeader, SectionTitle, Spinner } from "@/components/ui";
import IdeaExplorer from "@/components/IdeaExplorer";
import ResearchDashboard, { ResearchTimeline } from "@/components/ResearchDashboard";
import ValidationPanel from "@/components/ValidationPanel";
import BlueprintPanel from "@/components/BlueprintPanel";

const sections = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "ideas", label: "Solutions", icon: Lightbulb },
  { id: "research", label: "Research", icon: Search },
  { id: "validation", label: "Validation", icon: Scale },
  { id: "blueprint", label: "MVP Blueprint", icon: FileText },
] as const;
type Tab = typeof sections[number]["id"];
const afterResearch = ["awaiting_mvp_direction", "planning", "planning_failed", "blueprint_ready"];
const running = ["running_ideation", "running_research", "planning"];

function defaultSection(s: string): Tab {
  if (s === "blueprint_ready" || s === "planning" || s === "planning_failed") return "blueprint";
  if (s === "awaiting_mvp_direction") return "validation";
  if (s === "running_research" || s === "research_failed") return "research";
  return s === "created" ? "overview" : "ideas";
}

function ProgressStepper({ step }: { step: number }) {
  return <ol className="progress-steps" aria-label="Workflow progress">{STEPS.map((label, i) => <li key={label} aria-current={step === i ? "step" : undefined} data-done={i < step}>
    <span>{i < step ? <Check size={14} aria-label="Completed" /> : i + 1}</span>{label}
  </li>)}</ol>;
}

export default function ProjectPage() {
  const id = Number(useParams<{ id: string }>().id);
  return <ProjectWorkspace key={id} id={id} />;
}

function ProjectWorkspace({ id }: { id: number }) {
  const [p, setProject] = useState<Project | null>(null);
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [research, setResearch] = useState<Research[]>([]);
  const [tab, setTab] = useState<Tab | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const request = useRef(0);
  const pending = useRef(false);
  const stageContent = useRef<HTMLDivElement>(null);
  const previousSection = useRef<Tab>();

  const load = useCallback(async () => {
    const version = ++request.current;
    try {
      const project = await api.project(id);
      if (version !== request.current) return;
      setProject(project);
      const [solutions, findings] = await Promise.all([
        project.workflow_status === "created" ? [] : api.ideas(id),
        afterResearch.includes(project.workflow_status) ? api.research(id) : [],
      ]);
      if (version !== request.current) return;
      setIdeas(solutions); setResearch(findings); setLoadError(null);
    } catch (e) {
      if (version === request.current) setLoadError((e as Error).message);
    }
  }, [id]);

  useEffect(() => { void load(); return () => { request.current++; }; }, [load]);
  const status = p?.workflow_status;
  useEffect(() => {
    if (!busy && (!status || !running.includes(status))) return;
    const timer = setInterval(load, 3000);
    return () => clearInterval(timer);
  }, [busy, status, load]);

  async function run(action: () => Promise<Project>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true); setError(null); setTab(null);
    try {
      const project = await action();
      request.current++;
      setProject(project);
    } catch (e) { setError((e as Error).message); }
    finally { await load(); pending.current = false; setBusy(false); }
  }

  const active = tab ?? (status ? defaultSection(status) : null);
  useEffect(() => {
    if (!active) return;
    if (previousSection.current && previousSection.current !== active) {
      stageContent.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    previousSection.current = active;
  }, [active]);

  if (!p) return <div>{loadError ? <><ErrorBox message={loadError} /><Button className="mt-3" variant="secondary" onClick={load}>Retry loading project</Button></> : <Spinner label="Loading project" />}</div>;
  const s = p.workflow_status;
  const enabled: Record<Tab, boolean> = {
    overview: true, ideas: s !== "created", research: s === "running_research" || s === "research_failed" || afterResearch.includes(s),
    validation: afterResearch.includes(s), blueprint: ["planning", "planning_failed", "blueprint_ready"].includes(s),
  };
  const info = stageInfo(s);
  const metadata = [p.industry, p.geography, p.currency && p.budget !== undefined ? `${p.currency} ${p.budget.toLocaleString()} budget` : ""].filter(x => x && x !== "Unspecified");

  return <div className="project-shell" data-collapsed={collapsed}>
    <aside className="workspace-rail no-print">
      <Link href="/projects" className="workspace-back"><ArrowLeft size={15} /><span>All projects</span></Link>
      <div className="workspace-project"><span className="stage-icon"><Sparkles size={17} /></span><strong title={p.name}>{p.name}</strong>
        <button type="button" className="icon-button" aria-expanded={!collapsed} aria-label={collapsed ? "Expand project navigation" : "Collapse project navigation"} onClick={() => setCollapsed(!collapsed)}><ChevronDown size={16} /></button></div>
      <nav className="workspace-nav" aria-label="Project navigation">{sections.map(({ id: key, label, icon: Icon }) => <button type="button" key={key} disabled={!enabled[key]} aria-label={label} title={label} aria-current={active === key ? "page" : undefined} onClick={() => setTab(key)}>
        <Icon size={17} /><span>{label}</span>{!enabled[key] && <Lock size={12} className="workspace-lock" />}
      </button>)}</nav>
    </aside>

    <div className="workspace-main">
      <header className="workspace-header">
        <div className="flex flex-wrap items-center justify-between gap-3"><span className="text-sm font-medium text-slate-500">Project workspace</span><Badge tone={info.tone} dot>{info.label}</Badge></div>
        <h1>{p.name}</h1>
        <div className="no-print"><ProgressStepper step={stepIndex(s)} /></div>
      </header>
      <ErrorBox message={error} />
      {loadError && <><ErrorBox message={loadError} /><Button variant="secondary" onClick={load}>Refresh project data</Button></>}
      {busy && !running.includes(s) && <p className="rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-sm text-accent" role="status">Request submitted. Waiting for the backend to respond.</p>}
      <div ref={stageContent} tabIndex={-1} className="stage-enter space-y-5 outline-none" key={active}>
        {active === "overview" && <><PageHeader level="h2" title="Overview">Your project brief and current workflow status.</PageHeader>
          <Card><SectionTitle icon={Lightbulb} title="Problem statement" /><p className="whitespace-pre-wrap text-slate-600">{p.problem_statement}</p>
            {!!metadata.length && <div className="mt-4 flex flex-wrap gap-2">{metadata.map(item => <Badge key={item}>{item}</Badge>)}</div>}</Card>
          {s === "created" ? <Card><SectionTitle icon={Sparkles} title="Generate solution directions">The workflow will pause so you can shortlist up to three ideas for research.</SectionTitle>
            <Button loading={busy} onClick={() => run(() => api.start(id))}>Generate ideas</Button></Card> :
            <Button onClick={() => setTab(defaultSection(s))}>Open current stage</Button>}</>}
        {active === "ideas" && <><PageHeader level="h2" title="Solution explorer">Compare possible ways to address your project brief.</PageHeader>
          {s === "running_ideation" ? <Spinner label="The ideation agent is generating solutions" /> : <IdeaExplorer ideas={ideas} editable={s === "awaiting_idea_selection"} busy={busy} onSubmit={(ids, notes) => run(() => api.approveIdeas(id, ids, notes))} />}</>}
        {active === "research" && <><PageHeader level="h2" title="Research workspace">Inspect market evidence and the activity recorded for each shortlisted solution.</PageHeader>
          <ResearchTimeline status={s} />
          {s === "research_failed" && <Card><SectionTitle icon={RotateCcw} title="Research or validation stopped">Your shortlist is saved. Retry resumes from the failed step.</SectionTitle>
            <Button loading={busy} onClick={() => run(() => api.retryResearch(id))}>Retry research</Button></Card>}
          {s === "running_research" ? <Spinner label="Research and validation are running. Findings appear when the backend saves them." /> : <ResearchDashboard items={research} />}</>}
        {active === "validation" && <><PageHeader level="h2" title="Validation dashboard">Review opportunity scores, market evidence, and risks before committing to an MVP.</PageHeader>
          <ValidationPanel projectId={id} ideas={ideas} research={research} canDecide={s === "awaiting_mvp_direction"} busy={busy} onDecide={decision => run(() => api.approveMvp(id, decision))} /></>}
        {active === "blueprint" && <><PageHeader level="h2" title="MVP blueprint">Plan the scope, effort, and experiments for the direction you chose.</PageHeader>
          {s === "planning" && <Spinner label="The planner is generating your blueprint" />}
          {s === "planning_failed" && <Card><SectionTitle icon={RotateCcw} title="Planning stopped">Your MVP decision is saved.</SectionTitle>
            <Button loading={busy} onClick={() => run(() => api.retryPlanning(id))}>Retry planning</Button></Card>}
          {s === "blueprint_ready" && <BlueprintPanel projectId={id} />}</>}
      </div>
    </div>
  </div>;
}
