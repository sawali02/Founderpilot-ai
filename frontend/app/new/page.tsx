"use client";
import { useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import type { FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Lightbulb, Globe2, Wallet, ArrowRight, Info } from "lucide-react";
import { api } from "@/lib/api";
import { Button, ErrorBox, PageHeader } from "@/components/ui";

const schema = z.object({
  problem_statement: z.string().min(10, "Describe the idea or problem in at least 10 characters").max(4000),
  industry: z.string().min(2, "Required"),
  geography: z.string().min(2, "Required"),
  budget: z.number({ invalid_type_error: "Enter a number" }).min(0),
  currency: z.string().length(3, "Use a 3-letter code, e.g. USD"),
  timeline: z.string().min(1, "Required"),
  team_size: z.number({ invalid_type_error: "Enter a number" }).int().min(1).max(1000),
  technical_expertise: z.string().min(2, "Required"),
  extra_context: z.string().max(4000).optional(),
});
type Values = z.infer<typeof schema>;

function F({ label, name, errors, children, hint }: { label: string; name: keyof Values; errors: FieldErrors<Values>; children: ReactNode; hint?: string }) {
  const e = errors[name];
  return (<label className="block"><span className="text-sm font-medium text-slate-800">{label}</span>{children}
    {hint && !e && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    {e && <span className="mt-1 block text-xs font-medium text-red-600">{e.message as string}</span>}</label>);
}

function Section({ icon: I, title, desc, children }: { icon: typeof Lightbulb; title: string; desc: string; children: ReactNode }) {
  return (<section className="grid gap-6 border-t border-slate-200/80 py-7 first:border-t-0 first:pt-0 md:grid-cols-[220px_1fr]">
    <div><div className="flex items-center gap-2 font-semibold text-slate-900"><I className="h-4 w-4 text-indigo-600" />{title}</div>
      <p className="mt-1 text-sm text-slate-500">{desc}</p></div>
    <div className="space-y-4">{children}</div>
  </section>);
}

export default function NewProject() {
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema), defaultValues: { currency: "USD", team_size: 1, budget: 0, timeline: "4 weeks" } });

  async function onSubmit(v: Values) {
    setErr(null);
    try { const p = await api.create({ ...v, currency: v.currency.toUpperCase(), extra_context: v.extra_context ?? "" }); router.push(`/projects/${p.id}`); }
    catch (e) { setErr((e as Error).message); }
  }
  return (<div className="mx-auto max-w-4xl space-y-8">
    <PageHeader eyebrow="New project" title="Describe your idea">The more concrete you are about the problem and your constraints, the sharper the ideas, research and plan will be.</PageHeader>
    <form onSubmit={handleSubmit(onSubmit)} className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card sm:p-8">
      <Section icon={Lightbulb} title="The idea" desc="What problem are you solving, and for whom?">
        <F label="Startup idea or problem" name="problem_statement" errors={errors}>
          <textarea rows={5} className="field resize-y" placeholder="e.g. Independent coffee shops struggle to predict daily pastry demand, so they waste food or sell out early." {...register("problem_statement")} /></F>
        <F label="Additional context (optional)" name="extra_context" errors={errors}>
          <textarea rows={2} className="field resize-y" placeholder="Anything you already know: existing customers, failed attempts, unfair advantages..." {...register("extra_context")} /></F>
      </Section>
      <Section icon={Globe2} title="Market" desc="Where research should focus.">
        <div className="grid gap-4 sm:grid-cols-2">
          <F label="Industry" name="industry" errors={errors}><input className="field" placeholder="e.g. Food & beverage SaaS" {...register("industry")} /></F>
          <F label="Target geography" name="geography" errors={errors}><input className="field" placeholder="e.g. United States" {...register("geography")} /></F>
        </div>
      </Section>
      <Section icon={Wallet} title="Resources" desc="Your constraints shape the MVP scope and budget.">
        <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
          <F label="Budget" name="budget" errors={errors}><input type="number" step="any" className="field" {...register("budget", { valueAsNumber: true })} /></F>
          <F label="Currency" name="currency" errors={errors}><input className="field uppercase" maxLength={3} {...register("currency")} /></F>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <F label="Timeline" name="timeline" errors={errors}><input className="field" {...register("timeline")} /></F>
          <F label="Team size" name="team_size" errors={errors}><input type="number" className="field" {...register("team_size", { valueAsNumber: true })} /></F>
        </div>
        <F label="Technical expertise" name="technical_expertise" errors={errors} hint="e.g. beginner, comfortable with Python and React">
          <input className="field" {...register("technical_expertise")} /></F>
      </Section>
      <div className="space-y-4 border-t border-slate-200/80 pt-6">
        <ErrorBox message={err} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-1.5 text-xs text-slate-500"><Info className="h-3.5 w-3.5" />Nothing runs until you press Generate ideas on the next screen.</p>
          <Button type="submit" size="lg" loading={isSubmitting}>Create project<ArrowRight className="h-4 w-4" /></Button>
        </div>
      </div>
    </form>
  </div>);
}
