"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, FolderOpen, Plus, Rocket } from "lucide-react";
import { api } from "@/lib/api";
import type { Project } from "@/types";
import { Badge, ErrorBox, PageHeader, Spinner } from "@/components/ui";
import { stageInfo, stepIndex, STEPS } from "@/lib/stages";

export default function Projects() {
  const [list, setList] = useState<Project[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { api.projects().then(setList).catch((e: Error) => setErr(e.message)); }, []);
  return (<div className="space-y-8">
    <PageHeader eyebrow="Workspace" title="Projects" action={list && list.length > 0 ?
      <Link href="/new" className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500 hover:shadow-glow"><Plus className="h-4 w-4" />New project</Link> : undefined}>
      Every idea you have explored, and where each one stands.</PageHeader>
    <ErrorBox message={err} />{!list && !err && <Spinner label="Loading projects" />}
    {list?.length === 0 && <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-600"><FolderOpen className="h-6 w-6" /></span>
      <h2 className="mt-4 font-semibold text-slate-900">No projects yet</h2>
      <p className="mt-1 text-sm text-slate-500">Describe an idea and FounderPilot will explore it with you.</p>
      <Link href="/new" className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500"><Plus className="h-4 w-4" />Create one</Link>
    </div>}
    <div className="grid gap-3">{list?.map((p) => {
      const s = stageInfo(p.workflow_status), pct = Math.round((Math.min(stepIndex(p.workflow_status), STEPS.length) / STEPS.length) * 100);
      return (<Link key={p.id} href={`/projects/${p.id}`} className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lift">
        <span className="hidden h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-100 sm:grid"><Rocket className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold text-slate-900">{p.name}</div>
          <div className="mt-2 flex items-center gap-3">
            <div className="h-1.5 w-32 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${s.done ? "bg-emerald-500" : "bg-indigo-500"}`} style={{ width: `${pct}%` }} /></div>
            <span className="text-xs text-slate-500">Updated {new Date(p.updated_at).toLocaleString()}</span>
          </div>
        </div>
        <Badge tone={s.tone} dot>{s.label}</Badge>
        <span className="hidden items-center gap-0.5 text-sm font-medium text-indigo-600 sm:inline-flex">{s.done ? "View" : "Continue"}<ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></span>
      </Link>); })}</div>
  </div>);
}
