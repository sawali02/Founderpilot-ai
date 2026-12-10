"use client";
import { useState } from "react";
import { CheckCircle2, XCircle, Cpu, Globe, Activity } from "lucide-react";
import { api } from "@/lib/api";
import type { Check } from "@/types";
import { Button, ErrorBox } from "./ui";

type Kind = "llm" | "web";

function Row({ title, icon: I, c, busy, onRun, label }: { title: string; icon: typeof Cpu; c: Check | null; busy: boolean; onRun: () => void; label: string }) {
  const state = !c ? "idle" : c.ok ? "ok" : "fail";
  return (<div className={`rounded-xl border p-4 transition ${state === "ok" ? "border-emerald-200 bg-emerald-50/50" : state === "fail" ? "border-red-200 bg-red-50/50" : "border-slate-200 bg-white"}`}>
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100 text-slate-600"><I className="h-[18px] w-[18px]" /></span>
        <div><div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">{title}
          {state === "ok" && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}{state === "fail" && <XCircle className="h-4 w-4 text-red-600" />}</div>
          <div className="text-xs text-slate-500">{!c ? "Not tested yet" : c.ok ? "Working" : "Failed"}</div></div>
      </div>
      <Button size="sm" variant="secondary" onClick={onRun} loading={busy}>{label}</Button>
    </div>
    {c && <div className="mt-3 space-y-1 border-t border-slate-200/70 pt-3 text-xs text-slate-600">
      <div>{c.provider && `${c.provider}${c.model !== undefined ? ` / ${c.model || "(no model set)"}` : ""}`}{c.latency_ms !== undefined && ` · ${c.latency_ms} ms`}{c.results !== undefined && ` · ${c.results} results`}</div>
      {c.sample && <code className="block truncate rounded bg-white/70 px-2 py-1 font-mono text-[11px] text-slate-500 ring-1 ring-slate-200">{c.sample}</code>}
      {c.error && <div className="text-red-700">{c.error}</div>}</div>}
  </div>);
}

export default function SystemCheck() {
  const [llm, setLlm] = useState<Check | null>(null);
  const [web, setWeb] = useState<Check | null>(null);
  const [busy, setBusy] = useState<Kind | null>(null);
  const [err, setErr] = useState<string | null>(null);
  async function run(kind: Kind) {
    setBusy(kind); setErr(null);
    try { if (kind === "llm") setLlm(await api.checkLlm()); else setWeb(await api.checkSearch()); }
    catch (e) { setErr((e as Error).message); }
    finally { setBusy(null); }
  }
  return (<div className="mx-auto max-w-3xl rounded-2xl border border-slate-200/80 bg-gradient-to-b from-white to-slate-50/80 p-6 shadow-card">
    <div className="mb-5 flex items-start gap-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-100"><Activity className="h-[18px] w-[18px]" /></span>
      <div><h2 className="text-lg font-semibold tracking-tight">System check</h2>
        <p className="text-sm text-slate-500">Confirm your LLM key and live web search work before starting a project.</p></div>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      <Row title="LLM" icon={Cpu} c={llm} busy={busy === "llm"} onRun={() => run("llm")} label="Test LLM" />
      <Row title="Web search" icon={Globe} c={web} busy={busy === "web"} onRun={() => run("web")} label="Test web search" />
    </div>
    {err && <div className="mt-3"><ErrorBox message={err} /></div>}
  </div>);
}
