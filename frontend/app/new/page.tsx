"use client";
import { useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api } from "@/lib/api";
import { Button, Card, ErrorBox } from "@/components/ui";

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
const input = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none";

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
  const F = ({ label, name, children, hint }: { label: string; name: keyof Values; children: ReactNode; hint?: string }) => (
    <label className="block"><span className="text-sm font-medium">{label}</span>{children}
      {hint && <span className="text-xs text-slate-500">{hint}</span>}
      {errors[name] && <span className="block text-xs text-red-600">{errors[name]?.message as string}</span>}</label>);
  return (<Card className="mx-auto max-w-2xl"><h1 className="mb-4 text-2xl font-semibold">Describe your idea</h1>
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <F label="Startup idea or problem" name="problem_statement"><textarea rows={4} className={input} {...register("problem_statement")} /></F>
      <div className="grid gap-4 sm:grid-cols-2">
        <F label="Industry" name="industry"><input className={input} {...register("industry")} /></F>
        <F label="Target geography" name="geography"><input className={input} {...register("geography")} /></F>
        <F label="Budget" name="budget"><input type="number" step="any" className={input} {...register("budget", { valueAsNumber: true })} /></F>
        <F label="Currency" name="currency"><input className={input} {...register("currency")} /></F>
        <F label="Timeline" name="timeline"><input className={input} {...register("timeline")} /></F>
        <F label="Team size" name="team_size"><input type="number" className={input} {...register("team_size", { valueAsNumber: true })} /></F>
      </div>
      <F label="Technical expertise" name="technical_expertise" hint="e.g. beginner, comfortable with Python and React"><input className={input} {...register("technical_expertise")} /></F>
      <F label="Additional context (optional)" name="extra_context"><textarea rows={2} className={input} {...register("extra_context")} /></F>
      <ErrorBox message={err} />
      <Button type="submit" loading={isSubmitting}>Create project</Button>
    </form></Card>);
}
