"use client";

import { useState } from "react";
import type { Budget } from "@/types";
import { H } from "./ui";

export default function BudgetScenario({ budget, hourlyRate, contingencyPct, selected }: { budget: Budget; hourlyRate: number; contingencyPct: number; selected: string[] }) {
  const [hours, setHours] = useState<Record<string, number>>({});
  const [rate, setRate] = useState<number | null>(null);
  const [months, setMonths] = useState<number | null>(null);
  const actualRate = rate ?? hourlyRate;
  const actualMonths = months ?? budget.runway_months;
  const optionalHours = selected.reduce((total, feature) => total + (hours[feature] ?? 0), 0);
  const build = Math.max(0, budget.one_time_total - budget.development_cost) + (budget.dev_hours + optionalHours) * actualRate;
  const run = budget.monthly_operating * actualMonths;
  const contingency = (build + run) * contingencyPct / 100;
  const total = build + run + contingency;
  const money = (amount: number) => `${budget.currency} ${amount.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  const breakdown = [{ label: "Build", value: build }, { label: "Operations", value: run }, { label: "Contingency", value: contingency }];
  return <section className="scenario-panel no-print">
    <div><H>What-if scenario · illustrative</H><p className="text-sm text-slate-600">Starts with saved development hours and operating costs. Enter additional hours only for scope that is outside the saved roadmap. Scenario edits stay separate from the server budget.</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <label className="text-sm">Scenario hourly rate<input className="field" type="number" min={0} value={actualRate} onChange={e => setRate(Math.max(0, Number(e.target.value)))} /></label>
        <label className="text-sm">Operating months<input className="field" type="number" min={1} max={36} value={actualMonths} onChange={e => setMonths(Math.min(36, Math.max(1, Number(e.target.value))))} /></label>
      </div>
      <div className="mt-3 space-y-2">{selected.length ? selected.map(feature => <label key={feature} className="block text-sm">Additional hours · {feature}
        <input className="field" type="number" min={0} value={hours[feature] ?? 0} onChange={e => setHours({ ...hours, [feature]: Math.max(0, Number(e.target.value)) })} /></label>) : <p className="text-xs text-slate-500">Select optional features in Core features to add effort assumptions here.</p>}</div>
    </div>
    <div className="scenario-readout"><H>Scenario total</H><output className="text-3xl font-semibold" aria-live="polite">{money(total)}</output>
      <div className="budget-stack" aria-hidden="true">{breakdown.map((item, i) => <span key={item.label} data-piece={i} style={{ width: `${total ? item.value * 100 / total : 0}%` }} />)}</div>
      <dl>{breakdown.map(item => <div key={item.label}><dt>{item.label}</dt><dd>{money(item.value)}</dd></div>)}
        <div><dt>Saved backend estimate</dt><dd>{money(budget.total)}</dd></div></dl>
    </div>
  </section>;
}
