import { Loader2, AlertTriangle } from "lucide-react";
import type { ReactNode, ButtonHTMLAttributes } from "react";

export function Button({ variant = "primary", loading, className = "", children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost"; loading?: boolean }) {
  const v = { primary: "bg-indigo-600 text-white hover:bg-indigo-500", secondary: "bg-white border border-slate-300 hover:bg-slate-100", ghost: "hover:bg-slate-100" }[variant];
  return <button {...p} disabled={p.disabled || loading} className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition disabled:opacity-50 disabled:cursor-not-allowed ${v} ${className}`}>
    {loading && <Loader2 className="h-4 w-4 animate-spin" />}{children}</button>;
}
export const Card = ({ children, className = "" }: { children: ReactNode; className?: string }) =>
  <div className={`rounded-xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>{children}</div>;
export function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: "slate" | "green" | "amber" | "red" | "indigo" }) {
  const t = { slate: "bg-slate-100 text-slate-700", green: "bg-emerald-100 text-emerald-800", amber: "bg-amber-100 text-amber-800", red: "bg-red-100 text-red-800", indigo: "bg-indigo-100 text-indigo-800" }[tone];
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${t}`}>{children}</span>;
}
export const ErrorBox = ({ message }: { message: string | null }) => message ?
  <div role="alert" className="flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><span>{message}</span></div> : null;
export const Spinner = ({ label }: { label: string }) =>
  <div className="flex items-center gap-2 text-sm text-slate-600"><Loader2 className="h-4 w-4 animate-spin" />{label}</div>;
export const List = ({ items }: { items: string[] }) => items.length ?
  <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{items.map((x, i) => <li key={i}>{x}</li>)}</ul> : <p className="text-sm text-slate-400">None listed</p>;
export const H = ({ children }: { children: ReactNode }) => <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">{children}</h3>;
