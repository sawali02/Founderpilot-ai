import Link from "next/link";
import { Search, Scale, UserCheck, FileText } from "lucide-react";
import SystemCheck from "@/components/SystemCheck";

const features = [
  { icon: Search, t: "Real research", d: "Live web search and page extraction. Every claim is tied to a quote found in the source." },
  { icon: Scale, t: "Honest scoring", d: "Six transparent criteria. Scores without verified evidence are labelled and capped." },
  { icon: UserCheck, t: "You decide", d: "The workflow pauses at two checkpoints. It never picks your MVP for you." },
  { icon: FileText, t: "Actionable plan", d: "Prioritised features, roadmap, budget calculator and customer experiments." },
];
const steps = ["Describe your idea", "Pick up to 3 solutions", "Review research and challenges", "Choose your MVP direction", "Get your blueprint"];

export default function Home() {
  return (<div className="space-y-14">
    <section className="py-10 text-center">
      <h1 className="text-5xl font-bold tracking-tight">FounderPilot AI</h1>
      <p className="mt-3 text-xl text-slate-600">From startup idea to evidence-backed MVP.</p>
      <p className="mx-auto mt-4 max-w-2xl text-slate-600">An AI research partner that explores solutions, studies competitors, challenges your assumptions and drafts an MVP plan, while you stay in control of every strategic decision.</p>
      <Link href="/new" className="mt-6 inline-block rounded-lg bg-indigo-600 px-6 py-3 font-medium text-white hover:bg-indigo-500">Validate Your Idea</Link>
    </section>
    <SystemCheck />
    <section className="grid gap-4 md:grid-cols-4">{features.map(({ icon: I, t, d }) => (
      <div key={t} className="rounded-xl border border-slate-200 bg-white p-5"><I className="mb-2 h-6 w-6 text-indigo-600" /><h3 className="font-semibold">{t}</h3><p className="mt-1 text-sm text-slate-600">{d}</p></div>))}</section>
    <section><h2 className="mb-4 text-center text-2xl font-semibold">How it works</h2>
      <ol className="mx-auto flex max-w-3xl flex-wrap justify-center gap-3">{steps.map((s, i) => (
        <li key={s} className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm shadow-sm"><span className="font-semibold text-indigo-600">{i + 1}</span>{s}</li>))}</ol></section>
  </div>);
}
