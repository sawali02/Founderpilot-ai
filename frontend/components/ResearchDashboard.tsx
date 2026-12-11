"use client";

import { useState } from "react";
import { Activity, Building2, CheckCircle2, Link2, Search } from "lucide-react";
import type { Research } from "@/types";
import { Badge, Card, H, List, SectionNav, SectionTitle, SourceLink, Stat } from "./ui";

const tabs = ["Findings", "Competitors", "Sources", "Search activity"] as const;

export function ResearchTimeline({ status }: { status: string }) {
  const active = status === "running_research", failed = status === "research_failed";
  return <Card>
    <SectionTitle icon={Activity} title="Workflow activity" />
    <ol className="space-y-3 border-l border-indigo-200 pl-4 text-sm" aria-label="Research workflow">
      <li className="flex flex-wrap items-center gap-2"><CheckCircle2 size={16} className="text-emerald-600" /> Founder approved the shortlist</li>
      <li className="flex flex-wrap items-center gap-2"><Search size={16} className="text-accent" /> Market research and validation
        <Badge tone={active ? "indigo" : failed ? "red" : "green"} dot>{active ? "Running" : failed ? "Interrupted" : "Results saved"}</Badge></li>
    </ol>
    {active && <p className="mt-3 text-xs text-slate-500">The backend reports research and validation as a single running stage.</p>}
  </Card>;
}

function CompetitorCards({ item }: { item: Research }) {
  if (!item.competitors.length) return <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">No competitors could be verified in the reviewed sources.</p>;
  return <div className="grid gap-3 xl:grid-cols-2">{item.competitors.map((competitor, index) => <article key={index} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{competitor.name}</h3><Badge tone="green">Verified mention</Badge></div>
    <p className="my-2 text-sm text-slate-600">Pricing · {competitor.pricing ?? "Unavailable"}</p>
    {competitor.evidence_quote && <blockquote className="my-3 border-l border-indigo-200 pl-3 text-sm text-slate-600">“{competitor.evidence_quote}”</blockquote>}
    <SourceLink url={competitor.source_url} />
    <details className="mt-3 border-t border-slate-200 pt-3"><summary className="text-sm text-accent">Features, strengths, and weaknesses</summary>
      <div className="mt-3 space-y-3"><div><H>Features</H><List items={competitor.features} /></div>
        <div><H>Strengths</H><List items={competitor.strengths} tone="green" /></div>
        <div><H>Weaknesses</H><List items={competitor.weaknesses} tone="amber" /></div></div>
    </details>
  </article>)}</div>;
}

export function CompetitorMatrix({ items }: { items: Research[] }) {
  const rows = items.flatMap(item => item.competitors.map((competitor, i) => ({ item, competitor, i })));
  if (!rows.length) return <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">No competitors could be verified in the reviewed sources.</p>;
  return <div className="overflow-x-auto rounded-xl border border-slate-200" role="region" aria-label="Competitor comparison" tabIndex={0}>
    <table className="w-full min-w-[600px] text-left text-sm">
      <thead className="bg-slate-50 text-slate-500"><tr>{["Competitor", "Verified pricing", "Features", "Strengths and weaknesses"].map(label => <th key={label} scope="col" className="p-3 font-medium">{label}</th>)}</tr></thead>
      <tbody>{rows.map(({ item, competitor: c, i }) => <tr key={`${item.idea_id}-${i}`} className="border-t border-slate-200 align-top">
        <th scope="row" className="p-3 text-left font-semibold">{c.name}{items.length > 1 && <span className="block text-xs font-normal text-slate-500">{item.idea_title}</span>}<SourceLink url={c.source_url} /></th>
        <td className="p-3">{c.pricing ?? "Unavailable"}</td><td className="p-3"><List items={c.features} /></td>
        <td className="p-3"><details><summary className="text-accent">Analysis & evidence</summary><div className="mt-2 space-y-2"><List items={c.strengths} tone="green" /><List items={c.weaknesses} tone="red" />{c.evidence_quote && <blockquote className="border-l border-indigo-200 pl-2 text-slate-500">“{c.evidence_quote}”</blockquote>}</div></details></td>
      </tr>)}</tbody>
    </table>
  </div>;
}

export function EvidenceCards({ items }: { items: Research[] }) {
  const claims = items.flatMap(item => item.claims.map((claim, i) => ({ claim, item, i })));
  if (!claims.length) return <p className="text-sm text-slate-500">No claims were recorded.</p>;
  return <ul className="space-y-3">{claims.map(({ claim, item, i }) => {
    const verified = claim.status === "source_supported";
    return <li key={`${item.idea_id}-${i}`} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <Badge tone={verified ? "green" : "amber"} dot>{verified ? "Source-supported" : "Hypothesis"}</Badge>
      <p className="mt-2 text-sm">{claim.claim}</p>
      {verified && claim.quote && <blockquote className="mt-2 border-l border-indigo-200 pl-3 text-sm text-slate-600">“{claim.quote}”</blockquote>}
      <div className="mt-2"><SourceLink url={claim.source_url} /></div>
    </li>;
  })}</ul>;
}

export function Sources({ items }: { items: Research[] }) {
  const sources = items.flatMap(item => item.sources.map((source, i) => ({ source, item, i })));
  if (!sources.length) return <p className="text-sm text-slate-500">No sources were recorded.</p>;
  return <div className="space-y-3">{sources.map(({ source: s, item, i }) => <details key={`${item.idea_id}-${i}`} className="rounded-xl border border-slate-200 p-3">
    <summary className="text-sm"><span className="mr-2 break-all">{s.title || s.url}</span><Badge tone={s.verification_status === "fetched_verified" ? "green" : s.verification_status === "failed" ? "red" : "slate"}>{s.verification_status.replace(/_/g, " ")}</Badge></summary>
    <div className="mt-3 space-y-2 text-sm text-slate-600"><SourceLink url={s.url} /><p>Retrieved {new Date(s.retrieved_at).toLocaleString()}</p>
      {s.extracted_evidence && <p>{s.extracted_evidence}</p>}{s.error && <p>{s.error}</p>}</div>
  </details>)}</div>;
}

export default function ResearchDashboard({ items }: { items: Research[] }) {
  const [id, setId] = useState<number | null>(null);
  const [tab, select] = useState<typeof tabs[number]>("Findings");
  const item = items.find(r => r.idea_id === id) ?? items[0];
  if (!item) return <Card><SectionTitle icon={Search} title="Research unavailable">Saved findings appear here after research and validation finish.</SectionTitle></Card>;
  const verified = item.sources.filter(s => s.verification_status === "fetched_verified").length;
  const supported = item.claims.filter(c => c.status === "source_supported").length;
  return <div className="space-y-4">
    {items.length > 1 && <label className="block text-sm">Researched solution<select className="field max-w-sm" value={item.idea_id} onChange={e => setId(Number(e.target.value))}>{items.map(r => <option key={r.idea_id} value={r.idea_id}>{r.idea_title}</option>)}</select></label>}
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat label="Verified competitors" value={item.competitors.length} accent /><Stat label="Source-supported claims" value={`${supported}/${item.claims.length}`} />
      <Stat label="Pages verified" value={`${verified}/${item.sources.length}`} /><Stat label="Research time" value={`${item.duration_seconds}s`} hint={`${item.iterations} search rounds`} />
    </div>
    <SectionNav items={tabs} active={tab} select={select} label="Research sections" />
    <Card className="stage-enter" key={tab}>
      {tab === "Findings" && <><SectionTitle title="Claims and evidence" /><EvidenceCards items={[item]} /></>}
      {tab === "Competitors" && <><SectionTitle icon={Building2} title="Verified competitors">Competitor quotes and pricing are checked against fetched pages. Features, strengths, and weaknesses are AI analysis.</SectionTitle><CompetitorCards item={item} /></>}
      {tab === "Sources" && <><SectionTitle icon={Link2} title="Research sources" /><Sources items={[item]} /></>}
      {tab === "Search activity" && <><SectionTitle icon={Activity} title="Recorded search activity">Completed {new Date(item.created_at).toLocaleString()}</SectionTitle>
        <details open><summary className="mb-2 font-medium text-accent">Queries used</summary><List items={item.queries_used} /></details>
        <div className="mt-5 grid gap-4 md:grid-cols-2"><div><H>Missing evidence</H><List items={item.missing_information} tone="amber" /></div><div><H>Research failures</H><List items={item.failures} tone="red" /></div></div></>}
    </Card>
  </div>;
}
