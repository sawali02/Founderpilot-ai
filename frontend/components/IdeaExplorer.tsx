"use client";
import { useState } from "react";
import { Check, Users, ThumbsUp, ThumbsDown, FlaskConical, ArrowRight } from "lucide-react";
import type { Idea } from "@/types";
import { Badge, Button, List } from "./ui";

export default function IdeaExplorer({ ideas, editable, busy, onSubmit }: { ideas: Idea[]; editable: boolean; busy: boolean; onSubmit: (ids: number[], notes: string) => void }) {
  const [sel, setSel] = useState<number[]>([]);
  const [notes, setNotes] = useState("");
  const chosen = (i: Idea) => (editable ? sel.includes(i.id) : i.selected);
  const toggle = (id: number) => setSel((s) => s.includes(id) ? s.filter((x) => x !== id) : s.length < 3 ? [...s, id] : s);
  const tone = { low: "green", medium: "amber", high: "red" } as const;
  const full = editable && sel.length >= 3;
  return (<div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-slate-600">{editable ? "Select up to 3 ideas to research. The workflow is paused until you approve." : "Ideas shortlisted for research are highlighted."}</p>
      {editable && <div className="flex items-center gap-1.5">{[0, 1, 2].map((n) => <span key={n} className={`h-2 w-6 rounded-full transition ${n < sel.length ? "bg-indigo-600" : "bg-slate-200"}`} />)}
        <span className="ml-1.5 text-sm font-medium text-slate-700">{sel.length}/3</span></div>}
    </div>

    <div className="grid gap-4 md:grid-cols-2">{ideas.map((i, idx) => {
      const on = chosen(i), dim = full && !on;
      return (<div key={i.id} role={editable ? "button" : undefined} tabIndex={editable ? 0 : undefined} aria-pressed={editable ? on : undefined}
        onClick={() => editable && toggle(i.id)} onKeyDown={(e) => { if (editable && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); toggle(i.id); } }}
        className={`relative flex flex-col rounded-2xl border bg-white p-6 shadow-card transition ${on ? "border-indigo-500 ring-4 ring-indigo-500/10" : "border-slate-200/80"}
          ${editable ? "cursor-pointer hover:-translate-y-0.5 hover:shadow-lift focus:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/30" : ""} ${dim ? "opacity-60" : ""} ${!editable && !on ? "opacity-70" : ""}`}>
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-xs font-semibold ${on ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500"}`}>
              {on ? <Check className="h-4 w-4" strokeWidth={3} /> : idx + 1}</span>
            <h3 className="pt-0.5 font-semibold leading-snug text-slate-900">{i.title}</h3>
          </div>
          <Badge tone={tone[i.complexity as keyof typeof tone] ?? "slate"}>{i.complexity} complexity</Badge>
        </div>
        <p className="text-sm leading-relaxed text-slate-600">{i.description}</p>
        <p className="mt-3 inline-flex items-start gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600"><Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" /><span><b className="font-medium text-slate-700">For:</b> {i.target_audience}</span></p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700"><ThumbsUp className="h-3.5 w-3.5" />Pros</div><List items={i.pros} tone="green" /></div>
          <div><div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-red-700"><ThumbsDown className="h-3.5 w-3.5" />Cons</div><List items={i.cons} tone="red" /></div>
        </div>
        <div className="mt-4 border-t border-slate-100 pt-4"><div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500"><FlaskConical className="h-3.5 w-3.5" />Assumptions to validate</div><List items={i.assumptions} tone="amber" /></div>
      </div>); })}</div>

    {editable && <div className="sticky bottom-4 z-20 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-lift backdrop-blur">
      <div className="flex flex-col gap-3 md:flex-row md:items-end">
        <label className="block flex-1 text-sm font-medium text-slate-800">Notes for the researcher (optional)
          <textarea className="field resize-y" rows={1} placeholder="e.g. focus on European competitors" value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
        <Button size="lg" disabled={sel.length === 0} loading={busy} onClick={() => onSubmit(sel, notes)}>Research Selected Ideas{!busy && <ArrowRight className="h-4 w-4" />}</Button>
      </div>
      {busy && <p className="mt-2 text-sm text-slate-600">Searching the web and validating. This can take a few minutes; keep this tab open.</p>}
    </div>}
  </div>);
}
