import { ExternalLink, CheckCircle2, HelpCircle, Building2, MessageSquareQuote, Link2, AlertCircle } from "lucide-react";
import type { Research } from "@/types";
import { Badge, Card, H, List, Stat } from "./ui";

const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };

export default function ResearchDashboard({ items }: { items: Research[] }) {
  if (!items.length) return <Card className="text-center text-sm text-slate-500">No research yet.</Card>;
  return (<div className="space-y-8">{items.map((r) => {
    const verified = r.sources.filter((s) => s.verification_status === "fetched_verified").length;
    const supported = r.claims.filter((c) => c.status === "source_supported").length;
    return (<Card key={r.idea_id} className="space-y-7">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><div className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Market research</div>
          <h2 className="mt-1 text-xl font-semibold tracking-tight">{r.idea_title}</h2></div>
        <span className="text-xs text-slate-500">{new Date(r.created_at).toLocaleString()}</span>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Verified competitors" value={r.competitors.length} accent />
        <Stat label="Source-supported claims" value={`${supported}/${r.claims.length}`} />
        <Stat label="Pages verified" value={`${verified}/${r.sources.length}`} />
        <Stat label="Research time" value={`${r.duration_seconds}s`} hint={`${r.iterations} search round(s)`} />
      </div>

      <section><H><span className="inline-flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5" />Competitors (only those found in a fetched page)</span></H>
        {r.competitors.length === 0 ? <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-inset ring-amber-200">No competitors could be verified. This is not proof that none exist.</p> :
          <div className="overflow-x-auto rounded-xl border border-slate-200"><table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500"><tr><th className="px-4 py-2.5 font-medium">Name</th><th className="px-4 font-medium">Pricing</th><th className="px-4 font-medium">Features</th><th className="px-4 font-medium">Source</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{r.competitors.map((c) => (<tr key={c.name} className="align-top transition hover:bg-slate-50/60">
              <td className="px-4 py-3 font-medium text-slate-900">{c.name}</td>
              <td className="px-4 py-3">{c.pricing ?? <span className="italic text-slate-400">not found</span>}</td>
              <td className="px-4 py-3"><div className="flex flex-wrap gap-1">{c.features.length ? c.features.slice(0, 4).map((f) => <span key={f} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-xs text-slate-700">{f}</span>) : <span className="italic text-slate-400">none extracted</span>}</div></td>
              <td className="px-4 py-3"><a className="inline-flex items-center gap-1 whitespace-nowrap text-indigo-600 hover:underline" href={c.source_url} target="_blank" rel="noreferrer">{host(c.source_url)}<ExternalLink className="h-3 w-3" /></a></td></tr>))}</tbody></table></div>}</section>

      <section><H><span className="inline-flex items-center gap-1.5"><MessageSquareQuote className="h-3.5 w-3.5" />Claims</span></H>
        {r.claims.length === 0 ? <p className="text-sm italic text-slate-400">No claims extracted</p> :
        <ul className="space-y-2">{r.claims.map((c, i) => { const ok = c.status === "source_supported"; return (
          <li key={i} className={`flex gap-3 rounded-xl border p-3 text-sm ${ok ? "border-emerald-200 bg-emerald-50/40" : "border-amber-200 bg-amber-50/40"}`}>
            {ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />}
            <div className="flex-1"><span className="text-slate-800">{c.claim}</span>
              <div className="mt-1 flex flex-wrap items-center gap-2"><Badge tone={ok ? "green" : "amber"}>{ok ? "source-supported" : "unverified"}</Badge>
                <a className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline" href={c.source_url} target="_blank" rel="noreferrer">{host(c.source_url)}<ExternalLink className="h-3 w-3" /></a></div></div>
          </li>); })}</ul>}</section>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 p-4"><H>Missing evidence</H><List items={r.missing_information} tone="amber" /></div>
        <div className="rounded-xl border border-slate-200 p-4"><H><span className="inline-flex items-center gap-1.5"><AlertCircle className="h-3.5 w-3.5" />Problems during research</span></H><List items={r.failures} tone="red" /></div>
      </div>

      <section><H><span className="inline-flex items-center gap-1.5"><Link2 className="h-3.5 w-3.5" />Sources</span></H>
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">{r.sources.map((s) => (<li key={s.url} className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm">
          <Badge tone={s.verification_status === "fetched_verified" ? "green" : s.verification_status === "failed" ? "red" : "slate"} dot>{s.verification_status.replace(/_/g, " ")}</Badge>
          <a className="min-w-0 flex-1 truncate text-slate-800 hover:text-indigo-600 hover:underline" href={s.url} target="_blank" rel="noreferrer" title={s.url}>{s.title || s.url}</a>
          <span className="text-xs text-slate-400">{host(s.url)} · {new Date(s.retrieved_at).toLocaleTimeString()}</span></li>))}</ul></section>
    </Card>); })}</div>);
}
