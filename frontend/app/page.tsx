import Link from "next/link";
import { ArrowDown, ArrowRight, ClipboardCheck, Fingerprint, ScanSearch, Shapes, Sparkles } from "lucide-react";
import SystemCheck from "@/components/SystemCheck";
import WorkflowDemo from "@/components/WorkflowDemo";

const features = [
  { icon: ScanSearch, title: "Research with sources", description: "Follow claims back to quotes on fetched pages and see where evidence is missing." },
  { icon: Shapes, title: "Explore your options", description: "Compare solution directions before investing time in market research." },
  { icon: Fingerprint, title: "Own the decision", description: "You approve the shortlist and decide which solution becomes the MVP." },
  { icon: ClipboardCheck, title: "Know what to build", description: "Work from a scoped blueprint with milestones, a budget, and customer experiments." },
];

export default function Home() {
  return <>
    <section className="hero">
      <div className="hero-aura" aria-hidden="true" />
      <div className="landing-wrap hero-content">
        <div className="hero-intro">
          <span className="eyebrow"><Sparkles size={14} /> AI startup research workspace</span>
          <h1>From startup idea to<br className="hidden sm:block" /> <span>evidence-backed MVP.</span></h1>
          <p>Explore solutions, understand competitors, validate assumptions, and turn promising ideas into actionable MVP plans.</p>
          <div className="hero-actions">
            <Link className="cta" href="/new">Validate Your Idea <ArrowRight size={17} /></Link>
            <a className="cta cta-secondary" href="#workflow">See How It Works <ArrowDown size={15} /></a>
          </div>
        </div>
        <WorkflowDemo />
      </div>
    </section>
    <div className="landing-wrap landing-sections">
      <section id="capabilities">
        <h2 className="landing-title">Make the case for what you build.</h2>
        <p className="landing-copy">One workspace for exploring ideas, collecting evidence, and deciding what to take to market.</p>
        <div className="capabilities">{features.map(({ icon: Icon, title, description }) => <article key={title}>
          <span className="stage-icon"><Icon size={20} /></span><h3>{title}</h3><p>{description}</p>
        </article>)}</div>
      </section>
      <section id="system"><SystemCheck /></section>
      <section className="final-cta"><div><h2>Start with a problem worth solving.</h2><p>Bring an idea and build your first project brief.</p></div><Link className="cta" href="/new">Validate Your Idea <ArrowRight size={17} /></Link></section>
    </div>
  </>;
}
