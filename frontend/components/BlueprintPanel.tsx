"use client";
import { useEffect, useState } from "react";
import { Target, Layers, Cpu, Calculator, Map as MapIcon, Users, TrendingUp, Printer, Info } from "lucide-react";
import { api } from "@/lib/api";
import type { BlueprintData, BudgetAssumptions } from "@/types";
import { Badge, Button, Card, ErrorBox, H, List, SectionTitle, Spinner, Stat } from "./ui";

const FIELDS: [keyof BudgetAssumptions, string][] = [["hours_per_person_per_week", "Hours / person / week"], ["hourly_rate", "Hourly rate"], ["one_time_tools", "One-time tools"],
  ["monthly_hosting", "Monthly hosting"], ["monthly_database", "Monthly database"], ["monthly_ai_inference", "Monthly AI inference"], ["monthly_marketing", "Monthly marketing"],
  ["contingency_pct", "Contingency %"], ["months_of_runway", "Months of runway"]];

const Col = ({ title, items, tone, accent }: { title: string; items: string[]; tone: "green" | "indigo" | "slate" | "red"; accent: string }) => (
  <div className={`rounded-xl border-t-4 bg-slate-50/70 p-4 ring-1 ring-inset ring-slate-200/70 ${accent}`}>
    <div className="mb-2.5 flex items-center justify-between"><b className="text-sm text-slate-900">{title}</b><span className="text-xs text-slate-400">{items.length}</span></div>
    <List items={items} tone={tone} /></div>);

export default function BlueprintPanel({ projectId }: { projectId: number }) {
  const [d, setD] = useState<BlueprintData | null>(null);
  const [a, setA] = useState<BudgetAssumptions | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { api.blueprint(projectId).then((x) => { setD(x); setA(x.budget_assumptions); }).catch((e: Error) => setErr(e.message)); }, [projectId]);
  if (err && !d) return <ErrorBox message={err} />;
  if (!d || !a) return <Spinner label="Loading blueprint" />;
  const { blueprint: b, budget: bud } = d;
  const money = (n: number) => `${bud.currency} ${n.toLocaleString()}`;
  async function save() { if (!a) return; setSaving(true); setErr(null); try { setD(await api.setBudget(projectId, a)); } catch (e) { setErr((e as Error).message); } finally { setSaving(false); } }
  return (<div className="space-y-6">
    <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-800 p-8 text-white shadow-lift">
      <div className="text-xs font-semibold uppercase tracking-wider text-indigo-200">MVP blueprint · Problem and solution</div>
      <p className="mt-3 max-w-3xl font-display text-2xl leading-snug">{b.value_proposition}</p>
      <div className="mt-6 grid gap-4 text-sm md:grid-cols-2">
        <div className="rounded-xl bg-white/10 p-4 ring-1 ring-inset ring-white/15"><div className="text-xs font-semibold uppercase tracking-wider text-indigo-200">Problem</div><p className="mt-1 leading-relaxed text-indigo-50">{b.problem}</p></div>
        <div className="rounded-xl bg-white/10 p-4 ring-1 ring-inset ring-white/15"><div className="text-xs font-semibold uppercase tracking-wider text-indigo-200">Target customer</div><p className="mt-1 leading-relaxed text-indigo-50">{b.target_audience}</p></div>
      </div>
      {b.customer_segments.length > 0 && <div className="mt-4 flex flex-wrap gap-2"><span className="text-xs font-semibold uppercase tracking-wider text-indigo-200">Segments</span>
        {b.customer_segments.map((s) => <span key={s} className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs text-white">{s}</span>)}</div>}
    </div>

    <Card><SectionTitle icon={Layers} title="Feature priorities">What goes into the first version, and what deliberately stays out.</SectionTitle>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Col title="Must have" items={b.must_have} tone="green" accent="border-emerald-500" /><Col title="Should have" items={b.should_have} tone="indigo" accent="border-indigo-500" />
        <Col title="Future" items={b.future} tone="slate" accent="border-slate-400" /><Col title="Excluded from MVP" items={b.excluded} tone="red" accent="border-red-400" /></div></Card>

    <Card><SectionTitle icon={Cpu} title="Technical architecture" />
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <div><H>Stack</H>{b.tech_stack.length ? <div className="flex flex-wrap gap-1.5">{b.tech_stack.map((t) => <span key={t} className="rounded-md bg-slate-900 px-2 py-1 font-mono text-xs text-white">{t}</span>)}</div> : <List items={[]} />}</div>
        <div><H>Components</H><List items={b.components} /></div><div><H>Integrations</H><List items={b.integrations} /></div><div><H>Dependencies</H><List items={b.dependencies} /></div></div></Card>

    <Card><SectionTitle icon={Calculator} title="Budget calculator">Deterministic maths from your own assumptions. No vendor prices are invented.</SectionTitle>
      {bud.all_prices_zero && <p className="mb-5 flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-inset ring-amber-200"><Info className="mt-0.5 h-4 w-4 shrink-0" />All prices are 0 because no vendor pricing is invented. Enter your own assumptions below.</p>}
      <div className="grid gap-4 md:grid-cols-4">
        <Stat label="Development effort" value={`${bud.dev_hours} h`} />
        <Stat label="One-time" value={money(bud.one_time_total)} />
        <Stat label="Monthly operating" value={money(bud.monthly_operating)} />
        <Stat label="Total" value={money(bud.total)} hint={`incl. ${bud.runway_months} months + contingency ${bud.contingency}`} accent />
      </div>
      <div className={`mt-4 flex flex-wrap items-center gap-2 rounded-xl p-3 text-sm ${bud.within_budget ? "bg-emerald-50 ring-1 ring-inset ring-emerald-200" : "bg-red-50 ring-1 ring-inset ring-red-200"}`}>
        Your budget: <b>{money(bud.project_budget)}</b><Badge tone={bud.within_budget ? "green" : "red"} dot>{bud.within_budget ? "within budget" : "over budget"}</Badge></div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 md:grid-cols-3">{FIELDS.map(([k, label]) => (<label key={k} className="text-sm text-slate-700">{label}
        <input type="number" min={0} step="any" value={a[k]} onChange={(e) => setA({ ...a, [k]: Number(e.target.value) })} className="field" /></label>))}</div>
      {err && <div className="mt-4"><ErrorBox message={err} /></div>}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-slate-500">Basis: {bud.basis}</p><Button onClick={save} loading={saving}>Recalculate</Button></div></Card>

    <Card><SectionTitle icon={MapIcon} title="Development roadmap">{b.roadmap.length} week{b.roadmap.length === 1 ? "" : "s"}</SectionTitle>
      <ol className="relative space-y-4 border-l-2 border-indigo-100 pl-6">{b.roadmap.map((w) => (<li key={w.week} className="relative">
        <span className="absolute -left-[37px] top-3 grid h-6 w-6 place-items-center rounded-full bg-indigo-600 text-[11px] font-semibold text-white ring-4 ring-white">{w.week}</span>
        <div className="rounded-xl border border-slate-200 p-4 transition hover:border-indigo-200 hover:shadow-card">
          <div className="flex flex-wrap items-start justify-between gap-2"><b className="text-sm text-slate-900"><span className="text-indigo-600">Week {w.week}:</span> {w.goal}</b>
            <Badge tone={w.complexity === "low" ? "green" : w.complexity === "high" ? "red" : "amber"}>{w.complexity}</Badge></div>
          <div className="mt-3"><List items={w.tasks} tone="indigo" /></div>
          {(w.deliverables.length > 0 || w.dependencies.length > 0) && <div className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-500">
            {w.deliverables.length > 0 && <p><b className="font-medium text-slate-700">Deliverables:</b> {w.deliverables.join("; ")}</p>}
            {w.dependencies.length > 0 && <p><b className="font-medium text-slate-700">Depends on:</b> {w.dependencies.join("; ")}</p>}</div>}
        </div></li>))}</ol></Card>

    <Card><SectionTitle icon={Users} title="Customer validation">Test these before investing further.</SectionTitle>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6"><div><H>Interview questions</H><ol className="space-y-2 text-sm text-slate-700">{b.interview_questions.map((q, i) => <li key={i} className="flex gap-3"><span className="font-semibold tabular-nums text-indigo-600">{String(i + 1).padStart(2, "0")}</span>{q}</li>)}</ol></div>
          <div><H>Assumptions to test before investing further</H><List items={b.key_assumptions} tone="amber" /></div></div>
        <div><H>Experiments</H><ul className="space-y-3">{b.experiments.map((e) => <li key={e.name} className="rounded-xl border border-slate-200 p-4 text-sm">
          <b className="text-slate-900">{e.name}</b><p className="mt-1 text-slate-600">{e.method}</p>
          <p className="mt-2 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs text-emerald-800"><b className="font-medium">Success:</b> {e.success_criteria}</p></li>)}</ul></div>
      </div></Card>

    <Card><SectionTitle icon={TrendingUp} title="Business model">These are options to test, not forecasts. Nothing here guarantees revenue or market success.</SectionTitle>
      <div className="grid gap-4 md:grid-cols-3"><div className="rounded-xl bg-slate-50/70 p-4 ring-1 ring-inset ring-slate-200/70"><H>Monetization options</H><List items={b.monetization} tone="green" /></div>
        <div className="rounded-xl bg-slate-50/70 p-4 ring-1 ring-inset ring-slate-200/70"><H>Acquisition channels</H><List items={b.acquisition_channels} tone="indigo" /></div>
        <div className="rounded-xl bg-slate-50/70 p-4 ring-1 ring-inset ring-slate-200/70"><H>Business risks</H><List items={b.business_risks} tone="red" /></div></div></Card>

    <div className="no-print flex justify-end"><Button variant="secondary" onClick={() => window.print()}><Printer className="h-4 w-4" />Print / save as PDF</Button></div>
  </div>);
}
