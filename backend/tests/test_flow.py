import os, tempfile
d = tempfile.mkdtemp()
os.environ["APP_DB_URL"] = f"sqlite:///{d}/app.db"
os.environ["CHECKPOINT_DB"] = f"{d}/cp.db"
import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from backend.schemas.ideas import ProjectIn, IdeationOutput
from backend.agents import ideation
from backend import llm
from backend.main import app

def fake_json(n=6):
    idea = lambda k: {"title": f"Idea {k}", "description": "d", "target_audience": "students",
                      "pros": ["p"], "cons": ["c"], "complexity": "low", "assumptions": ["a"]}
    return IdeationOutput(core_problem="x", who_experiences_it="y", why_it_matters="z",
                          ideas=[idea(k) for k in range(n)]).model_dump_json()

BODY = dict(problem_statement="Students struggle to find internships", industry="Education",
            geography="India", budget=1000, currency="USD", timeline="7 days", team_size=3,
            technical_expertise="intermediate")
client = TestClient(app)

def test_input_validation():
    with pytest.raises(ValidationError):
        ProjectIn(**{**BODY, "currency": "US"})
    assert client.post("/api/projects", json={"industry": "x"}).status_code == 422

def test_ideation_retries_on_bad_json(monkeypatch):
    outs = iter(["not json", fake_json()])
    monkeypatch.setattr(llm, "complete", lambda *a, **k: next(outs))
    assert len(ideation.generate_ideas({}).ideas) == 6

def test_ideation_fails_after_retries(monkeypatch):
    monkeypatch.setattr(llm, "complete", lambda *a, **k: "garbage")
    with pytest.raises(llm.LLMError):
        ideation.generate_ideas({})

def test_pause_resume_and_idempotency(monkeypatch):
    monkeypatch.setattr(llm, "complete", lambda *a, **k: fake_json())
    pid = client.post("/api/projects", json=BODY).json()["id"]
    assert client.post(f"/api/projects/{pid}/start").status_code == 202
    assert client.post(f"/api/projects/{pid}/start").status_code == 409
    st = client.get(f"/api/projects/{pid}/status").json()
    assert st["workflow_status"] == "awaiting_idea_selection" and st["paused_at"] == ["human_approval_1"]
    ids = [i["id"] for i in client.get(f"/api/projects/{pid}/ideas").json()]
    assert client.post(f"/api/projects/{pid}/approve-ideas", json={"selected_ids": ids[:4]}).status_code == 422
    assert client.post(f"/api/projects/{pid}/approve-ideas", json={"selected_ids": [9999]}).status_code == 422
    assert client.post(f"/api/projects/{pid}/approve-ideas", json={"selected_ids": ids[:2]}).status_code == 200
    assert client.post(f"/api/projects/{pid}/approve-ideas", json={"selected_ids": ids[:2]}).status_code == 409
    assert client.get(f"/api/projects/{pid}/status").json()["paused_at"] == []

def test_llm_failure_is_reported_and_retryable(monkeypatch):
    def boom(*a, **k): raise llm.LLMError("down")
    monkeypatch.setattr(llm, "complete", boom)
    pid = client.post("/api/projects", json=BODY).json()["id"]
    assert client.post(f"/api/projects/{pid}/start").status_code == 502
    assert client.get(f"/api/projects/{pid}").json()["workflow_status"] == "created"
