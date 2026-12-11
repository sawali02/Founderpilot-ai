"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Lightbulb, RotateCcw, Sparkles } from "lucide-react";
import { api } from "@/lib/api";
import { stageInfo } from "@/lib/stages";
import type { Idea, Project, Research } from "@/types";
import { Badge, Button, Card, ErrorBox, PageHeader, SectionTitle, Spinner } from "@/components/ui";
import IdeaExplorer from "@/components/IdeaExplorer";
import ResearchDashboard from "@/components/ResearchDashboard";
import ValidationPanel from "@/components/ValidationPanel";
import BlueprintPanel from "@/components/BlueprintPanel";

import ProjectSidebar, { projectSections, type ProjectSection as Tab } from "@/components/ProjectSidebar";

const afterResearch = ["awaiting_mvp_direction", "planning", "planning_failed", "blueprint_ready"];
const running = ["running_ideation", "running_research", "planning"];

function defaultSection(s: string): Tab {
  if (s === "blueprint_ready" || s === "planning" || s === "planning_failed") return "blueprint";
  if (s === "awaiting_mvp_direction") return "validation";
  if (s === "running_research" || s === "research_failed") return "research";
  return s === "created" ? "overview" : "ideas";
}

export default function ProjectPage() {
  const id = Number(useParams<{ id: string }>().id);
  return <ProjectWorkspace key={id} id={id} />;
}

function ProjectWorkspace({ id }: { id: number }) {
  const [p, setProject] = useState<Project | null>(null);
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [research, setResearch] = useState<Research[]>([]);
  const router = useRouter();
  const query = useSearchParams();
  const [notice, setNotice] = useState("");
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
    setBusy(true); setError(null);
    try {
      const project = await action();
      request.current++;
      setProject(project);
      setNotice(stageInfo(project.workflow_status).label);
    } catch (e) { setError((e as Error).message); }
    finally {
      router.replace(`/projects/${id}`, { scroll: false });
      await load();
      pending.current = false;
      setBusy(false);
    }
  }

  const enabled: Record<Tab, boolean> = {
    overview: true, ideas: !!status && status !== "created",
    research: status === "running_research" || status === "research_failed" || afterResearch.includes(status ?? ""),
    validation: afterResearch.includes(status ?? ""), blueprint: ["planning", "planning_failed", "blueprint_ready"].includes(status ?? ""),
  };
  const requested = projectSections.find(section => section.id === query.get("view"))?.id;
  const active = !busy && requested && enabled[requested] ? requested : status ? defaultSection(status) : null;
  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(""), 3600);
    return () => clearTimeout(timeout);
  }, [notice]);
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
  const info = stageInfo(s);
  const metadata = [p.industry, p.geography, p.currency && p.budget !== undefined ? `${p.currency} ${p.budget.toLocaleString()} budget` : ""].filter(x => x && x !== "Unspecified");

  return <div className="project-shell">
    <ProjectSidebar project={p} active={active ?? "overview"} enabled={enabled} />

    <div className="workspace-main">
      <header className="workspace-header">
        <div className="flex flex-wrap items-center justify-between gap-3"><span className="text-sm font-medium text-slate-500">Projects / {projectSections.find(section => section.id === active)?.label}</span><Badge tone={info.tone} dot>{info.label}</Badge></div>
        <h1>{p.name}</h1>
      </header>
      {notice && <div className="workspace-toast no-print" role="status">{notice}</div>}
      <ErrorBox message={error} />
      {loadError && <><ErrorBox message={loadError} /><Button variant="secondary" onClick={load}>Refresh project data</Button></>}
      {busy && !running.includes(s) && <p className="rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-sm text-accent" role="status">Request submitted. Waiting for the backend to respond.</p>}
      <div ref={stageContent} tabIndex={-1} className="stage-enter space-y-5 outline-none" key={active}>
        {active === "overview" && <><PageHeader level="h2" title="Overview">Your project brief and current workflow status.</PageHeader>
          <Card><SectionTitle icon={Lightbulb} title="Problem statement" /><p className="whitespace-pre-wrap text-slate-600">{p.problem_statement}</p>
            {!!metadata.length && <div className="mt-4 flex flex-wrap gap-2">{metadata.map(item => <Badge key={item}>{item}</Badge>)}</div>}</Card>
          {s === "created" ? <Card><SectionTitle icon={Sparkles} title="Generate solution directions">The workflow will pause so you can shortlist up to three ideas for research.</SectionTitle>
            <Button loading={busy} onClick={() => run(() => api.start(id))}>Generate ideas</Button></Card> :
            <Button onClick={() => router.push(`/projects/${id}?view=${defaultSection(s)}`, { scroll:false })}>Open current stage</Button>}</>}
        {active === "ideas" && <><PageHeader level="h2" title="Solution explorer">Compare possible ways to address your project brief.</PageHeader>
          {s === "running_ideation" ? <Spinner label="The ideation agent is generating solutions" /> : <IdeaExplorer ideas={ideas} editable={s === "awaiting_idea_selection"} busy={busy} onSubmit={(ids, notes) => run(() => api.approveIdeas(id, ids, notes))} />}</>}
        {active === "research" && <><PageHeader level="h2" title="Research workspace">Inspect market evidence and the activity recorded for each shortlisted solution.</PageHeader>
          {s === "research_failed" && <Card><SectionTitle icon={RotateCcw} title="Research or validation stopped">Your shortlist is saved. Retry resumes from the failed step.</SectionTitle>
            <Button loading={busy} onClick={() => run(() => api.retryResearch(id))}>Retry research</Button></Card>}
          <ResearchDashboard items={research} status={s} /></>}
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
