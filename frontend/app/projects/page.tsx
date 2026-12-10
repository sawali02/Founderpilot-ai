"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import type { Project } from "@/types";
import { Badge, Card, ErrorBox, Spinner } from "@/components/ui";
import { stageInfo } from "@/lib/stages";

export default function Projects() {
  const [list, setList] = useState<Project[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { api.projects().then(setList).catch((e: Error) => setErr(e.message)); }, []);
  return (<div className="space-y-4"><h1 className="text-2xl font-semibold">Projects</h1>
    <ErrorBox message={err} />{!list && !err && <Spinner label="Loading projects" />}
    {list?.length === 0 && <p className="text-slate-600">No projects yet. <Link className="text-indigo-600" href="/new">Create one</Link>.</p>}
    <div className="grid gap-3">{list?.map((p) => { const s = stageInfo(p.workflow_status); return (
      <Card key={p.id} className="flex items-center justify-between">
        <div><div className="font-medium">{p.name}</div><div className="text-xs text-slate-500">Updated {new Date(p.updated_at).toLocaleString()}</div></div>
        <div className="flex items-center gap-3"><Badge tone={s.tone}>{s.label}</Badge>
          <Link href={`/projects/${p.id}`} className="text-sm font-medium text-indigo-600">{s.done ? "View" : "Continue"}</Link></div>
      </Card>); })}</div></div>);
}
