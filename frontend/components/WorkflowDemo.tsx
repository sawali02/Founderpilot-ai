"use client";
import { useState } from "react";
import { ArrowRight, Compass, Fingerprint, Layers3, Lightbulb, ScanSearch, ScrollText } from "lucide-react";

export const workflow = [
  { title: "Define your idea", icon: Lightbulb, detail: "Describe the problem, who experiences it, and the constraints that matter." },
  { title: "Explore solutions", icon: Layers3, detail: "Compare AI-generated directions and choose up to three to research." },
  { title: "Research the market", icon: ScanSearch, detail: "Explore real competitors, source-supported claims, and gaps in the evidence." },
  { title: "Validate & decide", icon: Fingerprint, detail: "Review scores, challenge assumptions, and choose which direction to build." },
  { title: "Build your blueprint", icon: ScrollText, detail: "Turn your chosen solution into features, milestones, experiments, and a budget." },
];

export default function WorkflowDemo() {
  const [active, setActive] = useState(0);
  const stage = workflow[active];
  return <div className="workflow-demo" id="workflow">
    <div className="demo-head"><span><Compass size={16} /> The FounderPilot workflow</span><span><i /> Interactive guide</span></div>
    <div className="demo-body">
      <div className="demo-stages" role="group" aria-label="Explore workflow stages">
        {workflow.map(({ title, icon: Icon }, i) => <button key={title} type="button" aria-pressed={active === i} onClick={() => setActive(i)} onMouseEnter={() => setActive(i)}>
          <span className="stage-icon"><Icon size={17} /></span><span>{title}</span><ArrowRight size={14} className="stage-arrow" />
        </button>)}
      </div>
      <div className="demo-detail">
        <div className="orbital" aria-hidden="true"><i /><i /><i /><i /><div className="orbit-core"><stage.icon size={34} strokeWidth={1.35} /></div></div>
        <div className="demo-caption" key={stage.title}><h2>{stage.title}</h2><p>{stage.detail}</p></div>
      </div>
    </div>
  </div>;
}
