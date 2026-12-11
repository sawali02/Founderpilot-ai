"use client";

import { useState } from "react";
import { ArrowRight, Check, Columns3, Lightbulb, Users } from "lucide-react";
import type { Idea } from "@/types";
import { Badge, Button, Card, H, List, SectionTitle } from "./ui";

function SolutionCard({ idea, selected, editable, disabled, toggle }: { idea: Idea; selected: boolean; editable: boolean; disabled: boolean; toggle: () => void }) {
  const tones = { low: "green", medium: "amber", high: "red" } as const;
  return <article className={`rounded-2xl border bg-panel p-5 shadow-card transition hover:border-indigo-300 ${selected ? "border-indigo-500 ring-2 ring-indigo-500/20" : "border-slate-200"}`}>
    <div className="flex flex-wrap items-center justify-between gap-2"><span className="stage-icon">{selected ? <Check size={16} /> : <Lightbulb size={16} />}</span>
      {idea.complexity && <Badge tone={tones[idea.complexity as keyof typeof tones] ?? "slate"}>{idea.complexity} complexity</Badge>}</div>
    <h3 className="mb-2 mt-3 text-lg font-semibold">{idea.title}</h3>
    <p className="text-sm leading-relaxed text-slate-600">{idea.description}</p>
    {idea.target_audience && <p className="mt-3 flex gap-2 text-xs text-slate-500"><Users size={15} className="shrink-0" />{idea.target_audience}</p>}
    <details className="mt-4 border-t border-slate-200 pt-3">
      <summary className="text-sm font-medium text-accent">View advantages, challenges, and assumptions</summary>
      <div className="mt-4 grid gap-3 sm:grid-cols-2"><div><H>Advantages</H><List items={idea.pros} tone="green" /></div><div><H>Challenges</H><List items={idea.cons} tone="red" /></div></div>
      <div className="mt-4"><H>Assumptions to validate</H><List items={idea.assumptions} tone="amber" /></div>
    </details>
    {editable ? <Button className="mt-4" variant={selected ? "primary" : "secondary"} aria-pressed={selected} disabled={disabled} onClick={toggle}>{selected ? "Shortlisted" : "Add to shortlist"}</Button> :
      selected && <div className="mt-4"><Badge tone="green">Shortlisted</Badge></div>}
  </article>;
}

export default function IdeaExplorer({ ideas, editable, busy, onSubmit }: { ideas: Idea[]; editable: boolean; busy: boolean; onSubmit: (ids: number[], notes: string) => void }) {
  const [selected, setSelected] = useState<number[]>([]);
  const [notes, setNotes] = useState("");
  const [compare, setCompare] = useState(false);
  const shortlist = ideas.filter(idea => editable ? selected.includes(idea.id) : idea.selected);
  if (!ideas.length) return <Card><SectionTitle icon={Lightbulb} title="No solutions yet">Generated directions will appear here when they are available.</SectionTitle></Card>;
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-slate-600" role="status">{editable ? `${shortlist.length} of 3 shortlisted. Choose which solutions to research.` : `${shortlist.length} shortlisted for research.`}</p>
      <Button variant="secondary" aria-expanded={compare && shortlist.length >= 2} disabled={shortlist.length < 2} onClick={() => setCompare(!compare)}><Columns3 size={16} />{compare && shortlist.length >= 2 ? "Hide comparison" : "Compare shortlist"}</Button>
    </div>
    {compare && shortlist.length >= 2 && <div className="overflow-x-auto rounded-xl border border-slate-200 bg-panel" tabIndex={0} role="region" aria-label="Shortlisted solutions comparison">
      <table className="w-full min-w-[520px] text-left text-sm"><thead><tr><th scope="col" className="p-3">Criteria</th>{shortlist.map(i => <th scope="col" className="p-3" key={i.id}>{i.title}</th>)}</tr></thead>
        <tbody>{([["Description", "description"], ["Audience", "target_audience"], ["Complexity", "complexity"], ["Advantages", "pros"], ["Challenges", "cons"], ["Assumptions", "assumptions"]] as const).map(([label, key]) => <tr key={key} className="border-t border-slate-200 align-top">
          <th scope="row" className="p-3 font-medium text-slate-500">{label}</th>{shortlist.map(idea => { const value = idea[key]; return <td className="p-3" key={idea.id}>{Array.isArray(value) ? <List items={value} /> : value || "Unavailable"}</td>; })}</tr>)}</tbody>
      </table>
    </div>}
    <div className="grid gap-4 lg:grid-cols-2">{ideas.map(idea => {
      const on = shortlist.includes(idea);
      return <SolutionCard key={idea.id} idea={idea} selected={on} editable={editable} disabled={busy || (!on && shortlist.length === 3)}
        toggle={() => setSelected(ids => ids.includes(idea.id) ? ids.filter(id => id !== idea.id) : ids.length < 3 ? [...ids, idea.id] : ids)} />;
    })}</div>
    {editable && <div className="rounded-xl border border-indigo-200 bg-panel p-4 shadow-card">
      <SectionTitle title="Checkpoint 1 · Review your shortlist">Research starts after you approve these directions.</SectionTitle>
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-[13rem] flex-1 text-sm">Research notes (optional)<textarea className="field resize-y" rows={2} maxLength={4000} value={notes} onChange={e => setNotes(e.target.value)} /></label>
        <Button size="lg" loading={busy} disabled={!shortlist.length} onClick={() => onSubmit(shortlist.map(idea => idea.id), notes)}>Continue with Selected Solutions <ArrowRight size={16} /></Button>
      </div>
    </div>}
  </div>;
}
