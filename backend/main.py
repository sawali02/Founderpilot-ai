import logging
from fastapi import FastAPI, HTTPException
from langgraph.types import Command
from backend.config import get_settings
from backend.models.db import make_session_factory, Project, Idea, Decision
from backend.schemas.ideas import ProjectIn, IdeaApproval
from backend.graph.workflow import build_graph, thread_config
from backend.llm import LLMError

log = logging.getLogger("founderpilot")
app = FastAPI(title="FounderPilot AI")
_s = get_settings()
Session = make_session_factory(_s.app_db_url)
graph = build_graph(_s.checkpoint_db)

def _p(db, pid):
    p = db.get(Project, pid)
    if not p:
        raise HTTPException(404, {"error": "project_not_found"})
    return p

def _summary(p): return {"id": p.id, "name": p.name, "workflow_status": p.workflow_status,
                         "updated_at": p.updated_at.isoformat()}

@app.get("/api/health")
def health(): return {"status": "ok"}

@app.post("/api/projects", status_code=201)
def create_project(body: ProjectIn):
    with Session() as db:
        p = Project(name=body.problem_statement[:60], **body.model_dump())
        db.add(p); db.commit()
        return _summary(p)

@app.get("/api/projects")
def list_projects():
    with Session() as db:
        return [_summary(p) for p in db.query(Project).order_by(Project.updated_at.desc())]

@app.get("/api/projects/{pid}")
def get_project(pid: int):
    with Session() as db:
        p = _p(db, pid)
        return {**_summary(p), "problem_statement": p.problem_statement, "industry": p.industry,
                "geography": p.geography, "budget": p.budget, "currency": p.currency}

@app.post("/api/projects/{pid}/start", status_code=202)
def start(pid: int):
    with Session() as db:
        p = _p(db, pid)
        if p.workflow_status != "created":
            raise HTTPException(409, {"error": "already_started", "status": p.workflow_status})
        p.workflow_status = "running_ideation"; db.commit()
        brief = {k: getattr(p, k) for k in ("problem_statement", "industry", "geography", "budget",
                 "currency", "timeline", "team_size", "technical_expertise", "extra_context")}
        try:
            graph.invoke({"project_id": pid, "brief": brief}, thread_config(pid))
            ideas = graph.get_state(thread_config(pid)).values["ideas"]
        except LLMError as e:
            log.exception("ideation failed")
            p.workflow_status = "created"; db.commit()  # allow safe retry
            raise HTTPException(502, {"error": "llm_failed", "detail": str(e)})
        for i in ideas:
            db.add(Idea(project_id=pid, **i))
        p.workflow_status = "awaiting_idea_selection"; db.commit()
        return _summary(p)

@app.get("/api/projects/{pid}/status")
def status(pid: int):
    with Session() as db:
        p = _p(db, pid)
        st = graph.get_state(thread_config(pid))
        return {**_summary(p), "paused_at": list(st.next)}

@app.get("/api/projects/{pid}/ideas")
def ideas(pid: int):
    with Session() as db:
        _p(db, pid)
        return [{"id": i.id, "title": i.title, "description": i.description, "target_audience": i.target_audience,
                 "pros": i.pros, "cons": i.cons, "complexity": i.complexity, "assumptions": i.assumptions,
                 "selected": i.selected} for i in db.query(Idea).filter_by(project_id=pid)]

@app.post("/api/projects/{pid}/approve-ideas")
def approve_ideas(pid: int, body: IdeaApproval):
    with Session() as db:
        p = _p(db, pid)
        if p.workflow_status != "awaiting_idea_selection":  # idempotency: double submit -> 409
            raise HTTPException(409, {"error": "not_awaiting_selection", "status": p.workflow_status})
        valid = {i.id for i in db.query(Idea).filter_by(project_id=pid)}
        if not set(body.selected_ids) <= valid:
            raise HTTPException(422, {"error": "unknown_idea_id"})
        graph.invoke(Command(resume=body.model_dump()), thread_config(pid))
        for i in db.query(Idea).filter(Idea.project_id == pid, Idea.id.in_(body.selected_ids)):
            i.selected = True
        db.add(Decision(project_id=pid, checkpoint="idea_selection",
                        selected_option=body.model_dump(), reasoning=body.notes))
        p.workflow_status = "ideas_approved"; db.commit()
        return _summary(p)
