"use client";
import { useState } from "react";
import type { Idea } from "@/types";
import { Badge, Button, Card, H, List } from "./ui";

export default function IdeaExplorer({ ideas, editable, busy, onSubmit }: { ideas: Idea[]; editable: boolean; busy: boolean; onSubmit: (ids: number[], notes: string) => void }) {
  const [sel, setSel] = useState<number[]>([]);
  const [notes, setNotes] = useState("");
  const chosen = (i: Idea) => (editable ? sel.includes(i.id) : i.selected);
  const toggle = (id: number) => setSel((s) => s.includes(id) ? s.filter((x) => x !== id) : s.length < 3 ? [...s, id] : s);
  const tone = { low: "green", medium: "amber", high: "red" } as const;
  return (<div className="space-y-4">
    <p className="text-sm text-slate-600">{editable ? `Select up to 3 ideas to research (${sel.length}/3). The workflow is paused until you approve.` : "Ideas shortlisted for research are highlighted."}</p>
    <div className="grid gap-4 md:grid-cols-2">{ideas.map((i) => (
      <Card key={i.id} className={`${chosen(i) ? "ring-2 ring-indigo-500" : ""} ${editable ? "cursor-pointer" : ""}`}>
        <div onClick={() => editable && toggle(i.id)}>
          <div className="mb-1 flex items-start justify-between gap-2"><h3 className="font-semibold">{i.title}</h3>
            <Badge tone={tone[i.complexity as keyof typeof tone] ?? "slate"}>{i.complexity} complexity</Badge></div>
          <p className="text-sm text-slate-700">{i.description}</p>
          <p className="mt-2 text-xs text-slate-500">For: {i.target_audience}</p>
          <div className="mt-3 grid grid-cols-2 gap-3"><div><H>Pros</H><List items={i.pros} /></div><div><H>Cons</H><List items={i.cons} /></div></div>
          <div className="mt-3"><H>Assumptions to validate</H><List items={i.assumptions} /></div>
        </div></Card>))}</div>
    {editable && <Card className="space-y-3">
      <label className="block text-sm font-medium">Notes for the researcher (optional)
        <textarea className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
      <Button disabled={sel.length === 0} loading={busy} onClick={() => onSubmit(sel, notes)}>Research Selected Ideas</Button>
      {busy && <p className="text-sm text-slate-600">Searching the web and validating. This can take a few minutes; keep this tab open.</p>}
    </Card>}
  </div>);
}
