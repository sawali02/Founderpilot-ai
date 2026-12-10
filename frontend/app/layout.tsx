import "./globals.css";
import Link from "next/link";
import type { ReactNode } from "react";
import { Compass } from "lucide-react";

export const metadata = { title: "FounderPilot AI", description: "From startup idea to evidence-backed MVP." };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (<html lang="en"><body>
    <nav className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
      <Link href="/" className="flex items-center gap-2 font-semibold"><Compass className="h-5 w-5 text-indigo-600" />FounderPilot AI</Link>
      <div className="flex gap-5 text-sm text-slate-600"><Link href="/projects">Projects</Link><Link href="/new" className="font-medium text-indigo-600">New project</Link></div>
    </div></nav>
    <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
  </body></html>);
}
