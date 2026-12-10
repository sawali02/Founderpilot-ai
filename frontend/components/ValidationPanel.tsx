"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { Assessment, ValidationView } from "@/types";
import { Badge, Button, Card, ErrorBox, H, List, Spinner } from "./ui";

export interface Decision { idea_id: number; reasoning: string; constraints: string; modified_description: string }

export default function ValidationPanel({ projectId, canDecide, busy, onDecide }: { projectId: number; canDecide: boolean; busy: boolean; onDecide: (d: Decision) => void }) {
  const [v, setV] = useState<ValidationView | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<number | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  const [reason, setReason] = useState(""); const [cons, setCons] = useState(""); const [mod, setMod] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { api.validation(projectId).then(setV).catch((e: Error) => setErr(e.message)); }, [projectId]);
  function setWeight(k: string, val: number) {
    if (!v) return;
    const weights = { ...v.weights, [k]: val };
    setV({ ...v, weights });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => api.rescore(projectId, weights).then(setV).catch((e: Error) => setErr(e.message)), 250);
  }
  if (err) return <ErrorBox message={err} />;
  if (!v) return <Spinner label="Loading validation" />;
  const byId = (id: number): Assessment | undefined => v.assessments.find((a) => a.idea_id === id);
  const ch = challenge !== null ? byId(challenge) : undefined;
  return (<div className="space-y-6">
    <Card><H>Scoring weights (recalculated on the server, no AI call)</H>
      <div className="grid gap-3 md:grid-cols-3">{Object.entries(v.criteria_labels).map(([k, label]) => (
        <label key={k} className="text-sm">{label}: <b>{v.weights[k]}</b>
          <input type="range" min={0} max={5} step={0.5} value={v.weights[k]} onChange={(e) => setWeight(k, Number(e.target.value))} className="w-full" /></label>))}</div></Card>
    <Card><H>Ranking</H><div className="space-y-2">{v.ranking.map((r) => (
      <div key={r.idea_id} className="text-sm"><div className="flex justify-between"><span className="font-medium">{r.title}</span>
        <span>{r.weighted_score} / 5 <span className="text-xs text-slate-500">({r.evidence_backed_criteria}/{r.total_criteria} criteria evidence-backed)</span></span></div>
        <div className="h-2 rounded bg-slate-100"><div className="h-2 rounded bg-indigo-500" style={{ width: `${(r.weighted_score / 5) * 100}%` }} /></div></div>))}</div>
      <p className="mt-3 text-xs text-slate-500">Scores are preliminary AI assessments. Only criteria marked &quot;evidence-backed&quot; cite a verified source. The top score is not an automatic recommendation.</p></Card>
    {v.assessments.map((a) => (<Card key={a.idea_id} className="space-y-4">
      <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">{a.title}</h2>
        <Button variant="secondary" onClick={() => setChallenge(challenge === a.idea_id ? null : a.idea_id)}>Challenge My Idea</Button></div>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm"><tbody>{Object.entries(a.criteria).map(([k, c]) => (
        <tr key={k} className="border-t align-top"><td className="w-52 py-2 pr-3 font-medium">{v.criteria_labels[k]}</td><td className="w-12 pr-3 font-semibold">{c.score}/5</td>
          <td className="pr-3"><Badge tone={c.evidence_backed ? "green" : "amber"}>{c.evidence_backed ? "evidence-backed" : "AI assessment"}</Badge></td>
          <td className="text-slate-700">{c.explanation}{c.source_urls.map((u) => <a key={u} href={u} target="_blank" rel="noreferrer" className="ml-1 text-indigo-600">[source]</a>)}</td></tr>))}</tbody></table></div>
      <div className="grid gap-4 md:grid-cols-2"><div><H>Risks</H><List items={a.risks} /></div><div><H>Feasibility concerns</H><List items={a.feasibility_concerns} /></div>
        <div><H>Business model weaknesses</H><List items={a.business_model_weaknesses} /></div><div><H>Unanswered questions</H><List items={a.unanswered_questions} /></div></div>
      {ch?.idea_id === a.idea_id && <div className="rounded-lg border border-red-200 bg-red-50 p-4 space-y-3"><h3 className="font-semibold text-red-900">The strongest case against this idea</h3>
        <div><H>Counterarguments</H><List items={ch.challenge.counterarguments} /></div><div><H>Assumptions that must be true</H><List items={ch.challenge.critical_assumptions} /></div>
        <div><H>Experiments that could invalidate it</H><List items={ch.challenge.invalidating_experiments} /></div></div>}
    </Card>))}
    {canDecide && <Card className="space-y-3 border-indigo-300"><h2 className="text-lg font-semibold">Checkpoint 2: choose your MVP direction</h2>
      <p className="text-sm text-slate-600">The workflow is paused. Nothing is chosen for you, including the top-ranked idea.</p>
      {v.assessments.map((a) => (<label key={a.idea_id} className="flex items-center gap-2 text-sm"><input type="radio" name="final" checked={pick === a.idea_id} onChange={() => setPick(a.idea_id)} />{a.title}</label>))}
      <textarea placeholder="Your reasoning (required)" className="w-full rounded-lg border border-slate-300 p-2 text-sm" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
      <textarea placeholder="Business constraints (optional)" className="w-full rounded-lg border border-slate-300 p-2 text-sm" rows={2} value={cons} onChange={(e) => setCons(e.target.value)} />
      <textarea placeholder="Modify the idea (optional)" className="w-full rounded-lg border border-slate-300 p-2 text-sm" rows={2} value={mod} onChange={(e) => setMod(e.target.value)} />
      <Button loading={busy} disabled={pick === null || reason.trim().length < 3} onClick={() => pick !== null && onDecide({ idea_id: pick, reasoning: reason, constraints: cons, modified_description: mod })}>Approve MVP Planning</Button></Card>}
  </div>);
}
