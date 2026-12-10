"use client";
import { useEffect, useRef, useState } from "react";
import { SlidersHorizontal, Trophy, Swords, ExternalLink, Flag, AlertTriangle, Wrench, Coins, HelpCircle } from "lucide-react";
import { api } from "@/lib/api";
import type { Assessment, ValidationView } from "@/types";
import { Badge, Button, Card, ErrorBox, H, List, SectionTitle, Spinner } from "./ui";

export interface Decision { idea_id: number; reasoning: string; constraints: string; modified_description: string }

function Pips({ score }: { score: number }) {
  return (<div className="flex items-center gap-2"><div className="flex gap-0.5">{[1, 2, 3, 4, 5].map((n) =>
    <span key={n} className={`h-2 w-4 rounded-sm ${n <= Math.round(score) ? (score >= 4 ? "bg-emerald-500" : score >= 3 ? "bg-indigo-500" : "bg-amber-500") : "bg-slate-200"}`} />)}</div>
    <span className="text-sm font-semibold tabular-nums text-slate-900">{score}/5</span></div>);
}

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
    <div className="grid gap-6 lg:grid-cols-5">
      <Card className="lg:col-span-3"><SectionTitle icon={Trophy} title="Ranking">Weighted by the sliders. The top score is not an automatic recommendation.</SectionTitle>
        <div className="space-y-4">{v.ranking.map((r, i) => (<div key={r.idea_id}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
            <span className="flex items-center gap-2 font-medium text-slate-900"><span className={`grid h-6 w-6 place-items-center rounded-md text-xs font-semibold ${i === 0 ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500"}`}>{i + 1}</span>{r.title}</span>
            <span className="whitespace-nowrap"><b className="tabular-nums">{r.weighted_score}</b><span className="text-slate-400"> / 5</span></span></div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-indigo-600 transition-all duration-500" style={{ width: `${(r.weighted_score / 5) * 100}%` }} /></div>
          <div className="mt-1 text-xs text-slate-500">{r.evidence_backed_criteria}/{r.total_criteria} criteria evidence-backed</div></div>))}</div>
        <p className="mt-5 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">Scores are preliminary AI assessments. Only criteria marked &quot;evidence-backed&quot; cite a verified source.</p></Card>
      <Card className="lg:col-span-2"><SectionTitle icon={SlidersHorizontal} title="Scoring weights">Recalculated on the server, no AI call.</SectionTitle>
        <div className="space-y-4">{Object.entries(v.criteria_labels).map(([k, label]) => (
          <label key={k} className="block text-sm"><div className="flex justify-between"><span className="text-slate-700">{label}</span><b className="tabular-nums text-indigo-700">{v.weights[k]}</b></div>
            <input type="range" min={0} max={5} step={0.5} value={v.weights[k]} onChange={(e) => setWeight(k, Number(e.target.value))} className="mt-1 w-full cursor-pointer" /></label>))}</div></Card>
    </div>

    {v.assessments.map((a) => (<Card key={a.idea_id} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><div className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Validation</div><h2 className="mt-1 text-xl font-semibold tracking-tight">{a.title}</h2></div>
        <Button variant={challenge === a.idea_id ? "danger" : "secondary"} onClick={() => setChallenge(challenge === a.idea_id ? null : a.idea_id)}><Swords className="h-4 w-4" />Challenge My Idea</Button></div>

      {ch?.idea_id === a.idea_id && <div className="space-y-4 rounded-xl border border-red-200 bg-gradient-to-br from-red-50 to-white p-5">
        <h3 className="flex items-center gap-2 font-semibold text-red-900"><Swords className="h-4 w-4" />The strongest case against this idea</h3>
        <div className="grid gap-4 md:grid-cols-3"><div><H>Counterarguments</H><List items={ch.challenge.counterarguments} tone="red" /></div><div><H>Assumptions that must be true</H><List items={ch.challenge.critical_assumptions} tone="amber" /></div>
          <div><H>Experiments that could invalidate it</H><List items={ch.challenge.invalidating_experiments} tone="indigo" /></div></div></div>}

      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">{Object.entries(a.criteria).map(([k, c]) => (
        <div key={k} className="grid gap-2 p-4 md:grid-cols-[200px_150px_1fr] md:items-start md:gap-4">
          <div className="font-medium text-slate-900">{v.criteria_labels[k]}<div className="mt-1"><Badge tone={c.evidence_backed ? "green" : "amber"} dot>{c.evidence_backed ? "evidence-backed" : "AI assessment"}</Badge></div></div>
          <Pips score={c.score} />
          <p className="text-sm leading-relaxed text-slate-600">{c.explanation}{c.source_urls.map((u) => <a key={u} href={u} target="_blank" rel="noreferrer" className="ml-1.5 inline-flex items-center gap-0.5 text-xs font-medium text-indigo-600 hover:underline">source<ExternalLink className="h-3 w-3" /></a>)}</p>
        </div>))}</div>

      <div className="grid gap-4 md:grid-cols-2">{([["Risks", a.risks, AlertTriangle, "red"], ["Feasibility concerns", a.feasibility_concerns, Wrench, "amber"],
        ["Business model weaknesses", a.business_model_weaknesses, Coins, "amber"], ["Unanswered questions", a.unanswered_questions, HelpCircle, "slate"]] as const).map(([t, items, I, tone]) => (
        <div key={t} className="rounded-xl bg-slate-50/70 p-4 ring-1 ring-inset ring-slate-200/70"><H><span className="inline-flex items-center gap-1.5"><I className="h-3.5 w-3.5" />{t}</span></H><List items={[...items]} tone={tone} /></div>))}</div>
    </Card>))}

    {canDecide && <div className="rounded-2xl border-2 border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-white p-6 shadow-lift">
      <SectionTitle icon={Flag} title="Checkpoint 2: choose your MVP direction">The workflow is paused. Nothing is chosen for you, including the top-ranked idea.</SectionTitle>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{v.assessments.map((a) => (
        <label key={a.idea_id} className={`flex cursor-pointer items-center gap-3 rounded-xl border bg-white p-4 text-sm font-medium transition ${pick === a.idea_id ? "border-indigo-500 ring-4 ring-indigo-500/10" : "border-slate-200 hover:border-slate-300"}`}>
          <input type="radio" name="final" className="h-4 w-4" checked={pick === a.idea_id} onChange={() => setPick(a.idea_id)} />{a.title}</label>))}</div>
      <div className="mt-5 space-y-4">
        <label className="block text-sm font-medium text-slate-800">Your reasoning <span className="text-red-500">*</span>
          <textarea placeholder="Why this direction? (required)" className="field resize-y" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} /></label>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="block text-sm font-medium text-slate-800">Business constraints <span className="font-normal text-slate-400">(optional)</span>
            <textarea placeholder="e.g. must launch without a mobile app" className="field resize-y" rows={2} value={cons} onChange={(e) => setCons(e.target.value)} /></label>
          <label className="block text-sm font-medium text-slate-800">Modify the idea <span className="font-normal text-slate-400">(optional)</span>
            <textarea placeholder="Adjust scope, audience or approach" className="field resize-y" rows={2} value={mod} onChange={(e) => setMod(e.target.value)} /></label>
        </div>
        <div className="flex justify-end"><Button size="lg" loading={busy} disabled={pick === null || reason.trim().length < 3} onClick={() => pick !== null && onDecide({ idea_id: pick, reasoning: reason, constraints: cons, modified_description: mod })}>Approve MVP Planning</Button></div>
      </div>
    </div>}
  </div>);
}
