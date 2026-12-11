"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Compass, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

export default function Nav() {
  const path = usePathname();
  const [light, setLight] = useState(false);
  useEffect(() => setLight(document.documentElement.dataset.theme === "light"), []);
  function toggleTheme() {
    const theme = light ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("founder-theme", theme); } catch { /* Theme still applies for this session. */ }
    setLight(!light);
  }
  return <nav className="top-nav" aria-label="Main navigation">
    <div className="nav-inner">
      <Link href="/" className="wordmark"><span className="brand-icon"><Compass size={21} /></span><span>FounderPilot<span className="brand-ai"> AI</span></span></Link>
      {path === "/" && <div className="nav-center"><a href="#workflow">Workflow</a><a href="#capabilities">Capabilities</a><a href="#system">System check</a></div>}
      <div className="nav-actions">
        <button className="icon-button" type="button" onClick={toggleTheme} aria-label={light ? "Switch to dark mode" : "Switch to light mode"}>{light ? <Moon size={17} /> : <Sun size={17} />}</button>
        <Link href="/projects" aria-current={path === "/projects" ? "page" : undefined} className="nav-projects">Projects</Link>
        <Link href="/new" className="cta cta-small"><span>New project</span><ArrowUpRight size={15} /></Link>
      </div>
    </div>
  </nav>;
}
