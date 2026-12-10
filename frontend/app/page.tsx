import Link from "next/link";
import { Search, Scale, UserCheck, FileText, ArrowRight, Sparkles, ShieldCheck } from "lucide-react";
import SystemCheck from "@/components/SystemCheck";

const features = [
  { icon: Search, t: "Real research", d: "Live web search and page extraction. Every claim is tied to a quote found in the source." },
  { icon: Scale, t: "Honest scoring", d: "Six transparent criteria. Scores without verified evidence are labelled and capped." },
  { icon: UserCheck, t: "You decide", d: "The workflow pauses at two checkpoints. It never picks your MVP for you." },
  { icon: FileText, t: "Actionable plan", d: "Prioritised features, roadmap, budget calculator and customer experiments." },
];
const steps = [
  { t: "Describe your idea", d: "A problem, a market and your constraints." },
  { t: "Pick up to 3 solutions", d: "From 5-10 distinct directions.", you: true },
  { t: "Review research", d: "Competitors, claims and challenges." },
  { t: "Choose your MVP", d: "Weigh the scores your way.", you: true },
  { t: "Get your blueprint", d: "Features, roadmap and budget." },
];

export default function Home() {
  return (<div className="space-y-20">
    <section className="relative -mt-10 pb-6 pt-16 text-center sm:pt-24">
      <div className="hero-glow pointer-events-none absolute inset-y-0 left-1/2 w-screen -translate-x-1/2" /><div className="grid-fade pointer-events-none absolute inset-y-0 left-1/2 w-screen -translate-x-1/2" />
      <div className="relative">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-white/80 px-3 py-1 text-xs font-medium text-indigo-700 shadow-sm">
          <Sparkles className="h-3.5 w-3.5" />AI research partner, with you in control</span>
        <h1 className="mx-auto mt-6 max-w-3xl font-display text-5xl font-semibold leading-[1.05] tracking-tight text-slate-900 sm:text-6xl">
          From startup idea to <span className="italic text-indigo-600">evidence-backed</span> MVP.</h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-600">Explore solutions, study competitors, challenge your assumptions and draft an MVP plan, while you stay in control of every strategic decision.</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/new" className="group inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 font-medium text-white shadow-glow transition hover:bg-indigo-500">
            Validate Your Idea<ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></Link>
          <Link href="/projects" className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 font-medium text-slate-800 shadow-sm transition hover:border-slate-400 hover:bg-slate-50">View projects</Link>
        </div>
        <p className="mt-5 inline-flex items-center gap-1.5 text-xs text-slate-500"><ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />Quotes are verified against the source page. Nothing is auto-picked.</p>
      </div>
    </section>

    <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{features.map(({ icon: I, t, d }) => (
      <div key={t} className="group rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card transition hover:-translate-y-0.5 hover:shadow-lift">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-100 transition group-hover:bg-indigo-600 group-hover:text-white"><I className="h-5 w-5" /></span>
        <h3 className="mt-4 font-semibold text-slate-900">{t}</h3><p className="mt-1.5 text-sm leading-relaxed text-slate-600">{d}</p></div>))}</section>

    <section>
      <div className="text-center"><div className="text-xs font-semibold uppercase tracking-wider text-indigo-600">How it works</div>
        <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight">Five steps, two of them yours</h2></div>
      <ol className="relative mt-10 grid gap-6 md:grid-cols-5">
        <div className="absolute left-[10%] right-[10%] top-5 hidden h-px bg-gradient-to-r from-indigo-200 via-indigo-300 to-indigo-200 md:block" />
        {steps.map((s, i) => (<li key={s.t} className="relative flex flex-col items-center text-center">
          <span className={`relative grid h-10 w-10 place-items-center rounded-full text-sm font-semibold ring-4 ring-slate-50 ${s.you ? "bg-amber-400 text-amber-950" : "bg-indigo-600 text-white"}`}>{i + 1}</span>
          <div className="mt-3 font-medium text-slate-900">{s.t}</div>
          <div className="mt-1 text-sm text-slate-500">{s.d}</div>
          {s.you && <span className="mt-2 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-200">Your decision</span>}
        </li>))}
      </ol>
    </section>

    <section><SystemCheck /></section>
  </div>);
}
