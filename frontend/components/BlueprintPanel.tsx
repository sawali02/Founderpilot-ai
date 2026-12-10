"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { BlueprintData, BudgetAssumptions } from "@/types";
import { Badge, Button, Card, ErrorBox, H, List, Spinner } from "./ui";

const FIELDS: [keyof BudgetAssumptions, string][] = [["hours_per_person_per_week", "Hours / person / week"], ["hourly_rate", "Hourly rate"], ["one_time_tools", "One-time tools"],
  ["monthly_hosting", "Monthly hosting"], ["monthly_database", "Monthly database"], ["monthly_ai_inference", "Monthly AI inference"], ["monthly_marketing", "Monthly marketing"],
  ["contingency_pct", "Contingency %"], ["months_of_runway", "Months of runway"]];

export default function BlueprintPanel({ projectId }: { projectId: number }) {
  const [d, setD] = useState<BlueprintData | null>(null);
  const [a, setA] = useState<BudgetAssumptions | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { api.blueprint(projectId).then((x) => { setD(x); setA(x.budget_assumptions); }).catch((e: Error) => setErr(e.message)); }, [projectId]);
  if (err) return <ErrorBox message={err} />;
  if (!d || !a) return <Spinner label="Loading blueprint" />;
  const { blueprint: b, budget: bud } = d;
  async function save() { if (!a) return; setSaving(true); setErr(null); try { setD(await api.setBudget(projectId, a)); } catch (e) { setErr((e as Error).message); } finally { setSaving(false); } }
  return (<div className="space-y-6">
    <Card className="space-y-3"><h2 className="text-xl font-semibold">Problem and solution</h2><p className="text-sm">{b.problem}</p>
      <p className="text-sm"><b>Target customer:</b> {b.target_audience}</p><p className="text-sm"><b>Value proposition:</b> {b.value_proposition}</p>
      <div><H>Customer segments</H><List items={b.customer_segments} /></div></Card>
    <Card><H>Feature priorities</H><div className="grid gap-4 md:grid-cols-4"><div><b className="text-sm">Must have</b><List items={b.must_have} /></div><div><b className="text-sm">Should have</b><List items={b.should_have} /></div>
      <div><b className="text-sm">Future</b><List items={b.future} /></div><div><b className="text-sm">Excluded from MVP</b><List items={b.excluded} /></div></div></Card>
    <Card><H>Technical architecture</H><div className="grid gap-4 md:grid-cols-4"><div><b className="text-sm">Stack</b><List items={b.tech_stack} /></div><div><b className="text-sm">Components</b><List items={b.components} /></div>
      <div><b className="text-sm">Integrations</b><List items={b.integrations} /></div><div><b className="text-sm">Dependencies</b><List items={b.dependencies} /></div></div></Card>
    <Card className="space-y-4"><H>Budget calculator</H>
      {bud.all_prices_zero && <p className="rounded bg-amber-50 p-2 text-sm text-amber-800">All prices are 0 because no vendor pricing is invented. Enter your own assumptions below.</p>}
      <div className="grid gap-3 md:grid-cols-3">{FIELDS.map(([k, label]) => (<label key={k} className="text-sm">{label}
        <input type="number" min={0} step="any" value={a[k]} onChange={(e) => setA({ ...a, [k]: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1" /></label>))}</div>
      <Button onClick={save} loading={saving}>Recalculate</Button>
      <div className="grid gap-3 text-sm md:grid-cols-4"><div><b>{bud.dev_hours} h</b><br />development effort</div><div><b>{bud.currency} {bud.one_time_total}</b><br />one-time</div>
        <div><b>{bud.currency} {bud.monthly_operating}</b><br />monthly operating</div><div><b>{bud.currency} {bud.total}</b><br />total incl. {bud.runway_months} months + contingency {bud.contingency}</div></div>
      <p className="text-sm">Your budget: {bud.currency} {bud.project_budget} <Badge tone={bud.within_budget ? "green" : "red"}>{bud.within_budget ? "within budget" : "over budget"}</Badge></p>
      <p className="text-xs text-slate-500">Basis: {bud.basis}</p></Card>
    <Card><H>Development roadmap</H><div className="space-y-3">{b.roadmap.map((w) => (<div key={w.week} className="rounded-lg border border-slate-200 p-3">
      <div className="flex justify-between"><b className="text-sm">Week {w.week}: {w.goal}</b><Badge>{w.complexity}</Badge></div>
      <List items={w.tasks} />{w.deliverables.length > 0 && <p className="mt-1 text-xs text-slate-500">Deliverables: {w.deliverables.join("; ")}</p>}
      {w.dependencies.length > 0 && <p className="text-xs text-slate-500">Depends on: {w.dependencies.join("; ")}</p>}</div>))}</div></Card>
    <Card className="space-y-3"><H>Customer validation</H><div><b className="text-sm">Interview questions</b><List items={b.interview_questions} /></div>
      <div><b className="text-sm">Experiments</b><ul className="space-y-2 text-sm">{b.experiments.map((e) => <li key={e.name}><b>{e.name}</b>: {e.method}<br /><span className="text-slate-500">Success: {e.success_criteria}</span></li>)}</ul></div>
      <div><b className="text-sm">Assumptions to test before investing further</b><List items={b.key_assumptions} /></div></Card>
    <Card><H>Business model</H><div className="grid gap-4 md:grid-cols-3"><div><b className="text-sm">Monetization options</b><List items={b.monetization} /></div>
      <div><b className="text-sm">Acquisition channels</b><List items={b.acquisition_channels} /></div><div><b className="text-sm">Business risks</b><List items={b.business_risks} /></div></div>
      <p className="mt-3 text-xs text-slate-500">These are options to test, not forecasts. Nothing here guarantees revenue or market success.</p></Card>
    <Button className="no-print" variant="secondary" onClick={() => window.print()}>Print / save as PDF (interim; full report export comes in Phase 5)</Button>
  </div>);
}
