"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Plus } from "lucide-react";

export default function Nav() {
  const path = usePathname();
  const onProjects = path.startsWith("/projects");
  return (<nav className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/80 backdrop-blur-md">
    <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
      <Link href="/" className="group flex items-center gap-2.5 font-semibold tracking-tight text-slate-900">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-sm transition group-hover:shadow-glow">
          <Compass className="h-[18px] w-[18px]" /></span>
        FounderPilot<span className="-ml-1.5 text-indigo-600">AI</span>
      </Link>
      <div className="flex items-center gap-1 text-sm">
        <Link href="/projects" className={`rounded-lg px-3 py-1.5 font-medium transition ${onProjects ? "bg-slate-100 text-slate-900" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}>Projects</Link>
        <Link href="/new" className="ml-1 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 font-medium text-white shadow-sm transition hover:bg-indigo-500 hover:shadow-glow">
          <Plus className="h-4 w-4" />New project</Link>
      </div>
    </div>
  </nav>);
}
