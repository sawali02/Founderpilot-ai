"use client";
import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { api } from "@/lib/api";
import type { Check } from "@/types";
import { Button, Card, ErrorBox } from "./ui";

function Row({ title, c }: { title: string; c: Check | null }) {
  if (!c) return null;
  return (<div className="flex items-start gap-2 text-sm">
    {c.ok ? <CheckCircle2 className="h-5 w-5 text-emerald-600" /> : <XCircle className="h-5 w-5 text-red-600" />}
    <div><div className="font-medium">{title}: {c.ok ? "working" : "failed"}</div>
      <div className="text-slate-600">{c.provider && `${c.provider}${c.model !== undefined ? ` / ${c.model || "(no model set)"}` : ""} · `}{c.latency_ms !== undefined && `${c.latency_ms} ms`}{c.results !== undefined && ` · ${c.results} results`}</div>
      {c.sample && <code className="text-xs text-slate-500">{c.sample}</code>}
      {c.error && <div className="text-red-700">{c.error}</div>}</div></div>);
}

export default function SystemCheck() {
  const [llm, setLlm] = useState<Check | null>(null);
  const [web, setWeb] = useState<Check | null>(null);
  const [busy, setBusy] = useState<"llm" | "web" | null>(null);
  const [err, setErr] = useState<string | null>(null);
  async function run(kind: "llm" | "web") {
    setBusy(kind); setErr(null);
    try { if (kind === "llm") setLlm(await api.checkLlm()); else setWeb(await api.checkSearch()); }
    catch (e) { setErr((e as Error).message); }
    finally { setBusy(null); }
  }
  return (<Card className="mx-auto max-w-xl text-left">
    <h2 className="font-semibold">System check</h2>
    <p className="mb-3 text-sm text-slate-600">Confirm your LLM key and live web search work before starting a project.</p>
    <div className="mb-3 flex gap-2">
      <Button onClick={() => run("llm")} loading={busy === "llm"} variant="secondary">Test LLM</Button>
      <Button onClick={() => run("web")} loading={busy === "web"} variant="secondary">Test web search</Button></div>
    <div className="space-y-3"><ErrorBox message={err} /><Row title="LLM" c={llm} /><Row title="Web search" c={web} /></div>
  </Card>);
}
