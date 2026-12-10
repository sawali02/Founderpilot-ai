import "./globals.css";
import type { ReactNode } from "react";
import { Inter, Fraunces } from "next/font/google";
import Nav from "@/components/Nav";

const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const display = Fraunces({ subsets: ["latin"], variable: "--font-display", display: "swap", axes: ["opsz"] });

export const metadata = { title: "FounderPilot AI", description: "From startup idea to evidence-backed MVP." };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (<html lang="en" className={`${sans.variable} ${display.variable}`}><body className="flex min-h-screen flex-col overflow-x-hidden font-sans">
    <Nav />
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">{children}</main>
    <footer className="border-t border-slate-200/80 bg-white/60">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-6 py-5 text-xs text-slate-500">
        <span>FounderPilot AI · research assistant, not a guarantee of market success</span>
        <span>You make every strategic decision.</span>
      </div>
    </footer>
  </body></html>);
}
