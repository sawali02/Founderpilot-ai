"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Check, ChevronDown, FileText, LayoutDashboard, Lightbulb, Lock, Scale, Search, Sparkles } from "lucide-react";
import { stageInfo, stepIndex, STEPS } from "@/lib/stages";
import type { Project } from "@/types";
import { Badge } from "./ui";

export const projectSections = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "ideas", label: "Solutions", icon: Lightbulb },
  { id: "research", label: "Research", icon: Search },
  { id: "validation", label: "Validation", icon: Scale },
  { id: "blueprint", label: "MVP Blueprint", icon: FileText },
] as const;
export type ProjectSection = typeof projectSections[number]["id"];

export default function ProjectSidebar({ project, active, enabled }: { project: Project; active: ProjectSection; enabled: Record<ProjectSection, boolean> }) {
  const [collapsed, setCollapsed] = useState(false);
  const info = stageInfo(project.workflow_status);
  const step = stepIndex(project.workflow_status);
  return <aside className="workspace-rail no-print" data-compact={collapsed}>
    <Link href="/projects" aria-label="All projects" className="workspace-back"><ArrowLeft size={15} /><span>All projects</span></Link>
    <div className="workspace-project"><span className="stage-icon"><Sparkles size={17} /></span><strong title={project.name}>{project.name}</strong>
      <button type="button" className="icon-button" aria-controls="project-navigation" aria-expanded={!collapsed} aria-label={collapsed ? "Expand project navigation" : "Collapse project navigation"} onClick={() => setCollapsed(!collapsed)}><ChevronDown size={16} /></button>
    </div>
    <nav id="project-navigation" className="workspace-nav" aria-label="Project navigation">
      {projectSections.map(({ id, label, icon: Icon }) => {
        const contents = <><Icon size={17} /><span>{label}</span>{!enabled[id] && <Lock size={12} className="workspace-lock" />}</>;
        return enabled[id] ? <Link key={id} href={`/projects/${project.id}?view=${id}`} scroll={false} aria-label={label} title={label} aria-current={active === id ? "page" : undefined}>{contents}</Link> :
          <button key={id} type="button" disabled aria-label={label} title={`${label} becomes available when its workflow stage starts`}>{contents}</button>;
      })}
    </nav>
    <div className="sidebar-progress">
      <Badge tone={info.tone} dot>{info.label}</Badge>
      <ol aria-label="Workflow progress">{STEPS.map((label, i) => <li key={label} aria-current={step === i ? "step" : undefined} data-done={i < step}>
        <span>{i < step ? <Check size={12} aria-label="Completed" /> : i + 1}</span>{label}</li>)}</ol>
    </div>
  </aside>;
}
