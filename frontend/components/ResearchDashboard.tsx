import { ExternalLink } from "lucide-react";
import type { Research } from "@/types";
import { Badge, Card, H, List } from "./ui";

export default function ResearchDashboard({ items }: { items: Research[] }) {
  if (!items.length) return <p className="text-sm text-slate-600">No research yet.</p>;
  return (<div className="space-y-6">{items.map((r) => (
    <Card key={r.idea_id} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">{r.idea_title}</h2>
        <span className="text-xs text-slate-500">{r.iterations} search round(s) · {r.sources.length} pages · {r.duration_seconds}s · {new Date(r.created_at).toLocaleString()}</span></div>
      <div><H>Competitors (only those found in a fetched page)</H>
        {r.competitors.length === 0 ? <p className="text-sm text-amber-700">No competitors could be verified. This is not proof that none exist.</p> :
          <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs text-slate-500"><tr><th className="py-1 pr-3">Name</th><th className="pr-3">Pricing</th><th className="pr-3">Features</th><th>Source</th></tr></thead>
            <tbody>{r.competitors.map((c) => (<tr key={c.name} className="border-t align-top"><td className="py-2 pr-3 font-medium">{c.name}</td>
              <td className="pr-3">{c.pricing ?? <span className="text-slate-400">not found</span>}</td>
              <td className="pr-3">{c.features.slice(0, 4).join(", ") || <span className="text-slate-400">none extracted</span>}</td>
              <td><a className="inline-flex items-center gap-1 text-indigo-600" href={c.source_url} target="_blank" rel="noreferrer">open<ExternalLink className="h-3 w-3" /></a></td></tr>))}</tbody></table></div>}</div>
      <div><H>Claims</H>{r.claims.length === 0 ? <p className="text-sm text-slate-400">No claims extracted</p> :
        <ul className="space-y-2 text-sm">{r.claims.map((c, i) => (<li key={i} className="flex gap-2">
          <Badge tone={c.status === "source_supported" ? "green" : "amber"}>{c.status === "source_supported" ? "source-supported" : "unverified"}</Badge>
          <span>{c.claim} <a className="text-indigo-600" href={c.source_url} target="_blank" rel="noreferrer">[source]</a></span></li>))}</ul>}</div>
      <div className="grid gap-4 md:grid-cols-2"><div><H>Missing evidence</H><List items={r.missing_information} /></div>
        <div><H>Problems during research</H><List items={r.failures} /></div></div>
      <div><H>Sources</H><ul className="space-y-1 text-sm">{r.sources.map((s) => (<li key={s.url} className="flex flex-wrap items-center gap-2">
        <Badge tone={s.verification_status === "fetched_verified" ? "green" : s.verification_status === "failed" ? "red" : "slate"}>{s.verification_status.replace(/_/g, " ")}</Badge>
        <a className="text-indigo-600 break-all" href={s.url} target="_blank" rel="noreferrer">{s.title || s.url}</a>
        <span className="text-xs text-slate-400">{new Date(s.retrieved_at).toLocaleTimeString()}</span></li>))}</ul></div>
    </Card>))}</div>);
}
