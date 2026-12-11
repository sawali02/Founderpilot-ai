"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Flag, SlidersHorizontal, Swords, Trophy } from "lucide-react";
import { api } from "@/lib/api";
import type { Idea, Research, ValidationView } from "@/types";
import { Badge, Button, Card, ErrorBox, H, List, SectionNav, SectionTitle, SourceLink, Spinner } from "./ui";
import CriteriaChart from "./CriteriaChart";
import { CompetitorMatrix, EvidenceCards, Sources } from "./ResearchDashboard";

export interface Decision { idea_id: number; reasoning: string; constraints: string; modified_description: string }
const tabs = ["Overview", "Competitors", "Evaluation", "Risks", "Sources"] as const;

function ScoreCard({ score, label }: { score: number; label: string }) {
  return <div className="flex items-center gap-3">
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={5} aria-valuenow={score} className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
      <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-indigo-600 transition-all duration-500" style={{ width: `${score * 20}%` }} />
    </div><span className="whitespace-nowrap text-sm font-semibold tabular-nums">{score} / 5</span>
  </div>;
}

export default function ValidationPanel({ projectId, ideas, research, canDecide, busy, onDecide }: { projectId: number; ideas: Idea[]; research: Research[]; canDecide: boolean; busy: boolean; onDecide: (d: Decision) => void }) {
  const [original, setOriginal] = useState<ValidationView | null>(null);
  const [custom, setCustom] = useState<ValidationView | null>(null);
  const [weights, setWeights] = useState<Record<string, number>>({});
  const [err, setErr] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [scoring, setScoring] = useState(false);
  const [tab, select] = useState<typeof tabs[number]>("Overview");
  const [pick, setPick] = useState<number | null>(null);
  const [reason, setReason] = useState("");
  const [constraints, setConstraints] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    let current = true;
    api.validation(projectId).then(view => { if (current) { setOriginal(view); setWeights(view.weights); } }).catch((e: Error) => { if (current) setErr(e.message); });
    return () => { current = false; };
  }, [projectId, attempt]);

  async function rescore() {
    setErr(null); setScoring(true);
    try { setCustom(await api.rescore(projectId, weights)); } catch (e) { setErr((e as Error).message); } finally { setScoring(false); }
  }

  if (!original) return err ? <><ErrorBox message={err} /><Button variant="secondary" onClick={() => { setErr(null); setAttempt(attempt + 1); }}>Retry loading validation</Button></> : <Spinner label="Loading validation" />;
  const hasWeight = Object.values(weights).some(weight => weight > 0);
  const dirty = Object.keys(weights).some(key => weights[key] !== (custom ?? original).weights[key]);
  return <div className="space-y-5">
    <SectionNav items={tabs} active={tab} select={select} label="Validation sections" />
    <div className="stage-enter space-y-4" key={tab}>
      {tab === "Overview" && <>
        <CriteriaChart view={original} />
        <div className={`grid gap-4 ${custom ? "xl:grid-cols-2" : ""}`}>
          <Card><SectionTitle icon={Trophy} title="Original ranking">The backend combines six preliminary assessments using its default weights.</SectionTitle>
            <ol className="space-y-4">{original.ranking.map(r => <li key={r.idea_id}><p className="font-medium">{r.title}</p><ScoreCard label={r.title} score={r.weighted_score} /><p className="text-xs text-slate-500">{r.evidence_backed_criteria}/{r.total_criteria} criteria evidence-backed</p></li>)}</ol>
          </Card>
          {custom && <Card><SectionTitle icon={SlidersHorizontal} title="Your adjusted ranking">Calculated by the backend using the last applied custom weights.</SectionTitle>
            <ol className="space-y-4">{custom.ranking.map(r => <li key={r.idea_id}><p className="font-medium">{r.title}</p><ScoreCard label={r.title} score={r.weighted_score} /></li>)}</ol></Card>}
        </div>
        <div className="opportunity-ledger"><h3 className="mb-3 text-lg font-semibold">Opportunity overview</h3>{original.assessments.map(a => {
          const idea = ideas.find(i => i.id === a.idea_id);
          return <article key={a.idea_id}><SectionTitle title={a.title}>{idea?.description}</SectionTitle>
            {idea?.target_audience && <p className="mb-3 text-sm text-slate-500">Audience · {idea.target_audience}</p>}
            {!!idea?.pros.length && <><H>Potential advantages</H><List items={idea.pros} tone="green" /></>}
            {a.note && <p className="mt-3 text-sm text-slate-600">{a.note}</p>}
          </article>;
        })}</div></>}
      {tab === "Competitors" && <Card><SectionTitle title="Competitor comparison">Compare verified pricing and inspect the evidence behind each row.</SectionTitle><CompetitorMatrix items={research} /></Card>}
      {tab === "Evaluation" && <>
        <Card><SectionTitle icon={SlidersHorizontal} title="Evaluation weights">Apply your priorities to calculate a separate ranking.</SectionTitle><ErrorBox message={err} />
          <div className="grid gap-4 md:grid-cols-2">{Object.entries(original.criteria_labels).map(([k, label]) => <label key={k} className="text-sm"><span className="flex justify-between gap-2">{label}<b className="text-accent">{weights[k]}</b></span>
            <input type="range" min={0} max={5} step={0.5} value={weights[k]} disabled={scoring} onChange={e => setWeights({ ...weights, [k]: Number(e.target.value) })} className="mt-2 w-full" /></label>)}</div>
          <div className="mt-4 flex flex-wrap gap-3"><Button disabled={!dirty || !hasWeight} loading={scoring} onClick={rescore}>Apply weights</Button><Button variant="secondary" disabled={scoring} onClick={() => { setWeights(original.weights); setCustom(null); setErr(null); }}>Reset to defaults</Button></div>
          {!hasWeight && <p className="mt-3 text-sm text-slate-500">Give at least one criterion a weight above zero.</p>}
          {custom && <div className="mt-4 space-y-2" role="status"><H>Your adjusted ranking</H>{custom.ranking.map(row => <div key={row.idea_id}><p className="text-sm">{row.title}</p><ScoreCard score={row.weighted_score} label={row.title} /></div>)}</div>}
        </Card>
        <Card><SectionTitle title="Compare evaluation criteria">Open any score to see its explanation and sources.</SectionTitle>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Criteria scores by solution"><table className="w-full min-w-[470px] text-left text-sm">
            <thead><tr><th scope="col" className="p-3">Criterion</th>{original.assessments.map(a => <th scope="col" className="p-3" key={a.idea_id}>{a.title}</th>)}</tr></thead>
            <tbody>{Object.entries(original.criteria_labels).map(([key, label]) => <tr key={key} className="border-t border-slate-200 align-top"><th scope="row" className="p-3 font-medium">{label}</th>
              {original.assessments.map(a => { const criterion = a.criteria[key]; return <td className="p-3" key={a.idea_id}>{criterion ? <details><summary><ScoreCard score={criterion.score} label={`${a.title}, ${label}`} /></summary>
                <div className="mt-2 space-y-2"><Badge tone={criterion.evidence_backed ? "green" : "amber"}>{criterion.evidence_backed ? "Evidence-backed" : "AI assessment"}</Badge><p>{criterion.explanation}</p>
                  {criterion.source_urls.map(url => <div key={url}><SourceLink url={url} /></div>)}</div></details> : "Unavailable"}</td>; })}
            </tr>)}</tbody>
          </table></div>
        </Card>
      </>}
      {tab === "Risks" && original.assessments.map(a => <Card key={a.idea_id}><SectionTitle icon={AlertTriangle} title={a.title} />
        <div className="grid gap-4 md:grid-cols-2">{([["Risks", a.risks], ["Feasibility concerns", a.feasibility_concerns], ["Business model weaknesses", a.business_model_weaknesses], ["Unanswered questions", a.unanswered_questions], ["Suggested experiments", a.experiments]] as const).map(([label, values]) =>
          <div className="rounded-lg bg-slate-50 p-3" key={label}><H>{label}</H><List items={values} tone="amber" /></div>)}</div>
        <details className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3"><summary className="font-medium text-red-700"><Swords size={16} className="mr-2 inline" />Challenge My Idea</summary>
          <div className="mt-4 grid gap-4 md:grid-cols-3"><div><H>Counterarguments</H><List items={a.challenge.counterarguments} /></div>
            <div><H>Critical assumptions</H><List items={a.challenge.critical_assumptions} /></div><div><H>Invalidating experiments</H><List items={a.challenge.invalidating_experiments} /></div></div>
        </details></Card>)}
      {tab === "Sources" && <><Card><SectionTitle title="Evidence and hypotheses" /><EvidenceCards items={research} /></Card><Card><SectionTitle title="Source references" /><Sources items={research} /></Card></>}
    </div>
    {canDecide && <Card className="border-indigo-200">
      <SectionTitle icon={Flag} title="Checkpoint 2 · Choose your MVP direction">Choose the solution you want to develop and record your reasoning.</SectionTitle>
      <fieldset disabled={busy}><legend className="sr-only">Select one researched solution</legend><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{original.assessments.map(a => <label key={a.idea_id} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-sm ${pick === a.idea_id ? "border-indigo-500 bg-indigo-50" : "border-slate-200"}`}><input className="shrink-0" type="radio" name="mvp" checked={pick === a.idea_id} onChange={() => setPick(a.idea_id)} />{a.title}</label>)}</div>
      <div className="mt-4 grid gap-3 md:grid-cols-2"><label className="text-sm md:col-span-2">Your reasoning (required)<textarea className="field" rows={2} maxLength={4000} value={reason} onChange={e => setReason(e.target.value)} /></label>
        <label className="text-sm">Business constraints (optional)<textarea className="field" rows={2} maxLength={4000} value={constraints} onChange={e => setConstraints(e.target.value)} /></label>
        <label className="text-sm">Modify the idea (optional)<textarea className="field" rows={2} maxLength={4000} value={description} onChange={e => setDescription(e.target.value)} /></label></div></fieldset>
      <div className="mt-4 flex justify-end"><Button loading={busy} disabled={pick === null || reason.trim().length < 3} onClick={() => pick !== null && onDecide({ idea_id: pick, reasoning: reason.trim(), constraints, modified_description: description })}>Approve MVP Planning</Button></div>
    </Card>}
  </div>;
}
