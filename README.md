# FounderPilot AI

An AI research agent that helps founders turn a vague startup idea into an evidence-backed MVP plan, while keeping the founder in control of every strategic decision.

> **Status: work in progress (hackathon MVP).** The backend is built through the Market Research stage. Validation, MVP planning, reports, benchmarking and the Next.js frontend are not built yet. See [PROGRESS.md](PROGRESS.md) for the exact list.

## What works today

| Stage | Status |
|---|---|
| Project creation with validated founder input | Done |
| Ideation Agent (5-10 distinct solutions, Pydantic-validated, retries on bad output) | Done |
| **Human Checkpoint 1** - founder selects up to 3 ideas (real LangGraph pause/resume) | Done |
| Market Research Agent (live search, page fetch, quote-verified evidence) | Done, tested with mocks only |
| Validation/Critic Agent, scoring, Checkpoint 2, MVP Planner, budget calculator | Not started |
| Report + PDF export, benchmarking, frontend | Not started |

## Architecture

```
Client -> FastAPI -> LangGraph workflow -> agents -> LLM provider + research tools
                          |                                  |
                  SQLite checkpoints               SQLite app data (SQLAlchemy)
```

Current graph: `START -> ideation -> human_approval_1 (interrupt) -> research -> END`

- **Two separate SQLite databases.** Application records (`founderpilot.db`) are kept apart from LangGraph checkpoints (`checkpoints.db`).
- **Stable thread IDs.** Each project uses the thread `project-<id>`, so a paused workflow survives page refreshes and server restarts.
- **Idempotent approvals.** Submitting an approval twice returns `409` and does not re-run anything.
- **LLM provider abstraction** (`backend/llm.py`). Switch between Groq (free tier) and a local Ollama model using environment variables only. No model names or keys are hardcoded.

## Evidence model

The Research Agent separates what a source says from what the model believes:

- The model must return a verbatim quote for every competitor, claim and price.
- A competitor whose quote is not found in the fetched page is dropped.
- A claim whose quote is not found is labelled `hypothesis`; matching ones are `source_supported`.
- Prices are kept only if their own quote verifies.
- Missing information (for example "pricing not found for X") is listed explicitly, and a failed search is recorded rather than hidden.

Limitation: a verified quote proves the page contains that text, not that the page is accurate. Features, strengths and weaknesses of a verified competitor are the model's reading of the page and are not individually checked.

## Security measures

- SSRF protection: only http/https on ports 80/443; private, loopback, link-local and reserved addresses blocked; every redirect re-validated. (DNS rebinding between check and connect is not covered.)
- Response size limits, content-type checks and request timeouts.
- Web page text is passed to the model as untrusted data, and anything the model returns is verified against the page text.
- Secrets come from environment variables only.
- No authentication yet: run locally. Do not deploy publicly as-is.

## Setup

Requires Python 3.11+.

```bash
git clone https://github.com/sawali02/Founderpilot-ai
cd Founderpilot-ai
python -m venv .venv && source .venv/bin/activate
pip install -r backend/requirements.txt
cp .env.example .env     # then edit .env
uvicorn backend.main:app --reload
```

API docs are served at http://localhost:8000/docs.

### Configure an LLM (free options)

**Groq free tier:** create a key at console.groq.com, then set in `.env`:
```
LLM_PROVIDER=groq
GROQ_API_KEY=your_key
GROQ_MODEL=<an open-weight model id available on your account>
```

**Ollama (local):** install Ollama, pull a model, then set:
```
LLM_PROVIDER=ollama
OLLAMA_MODEL=<model you pulled>
```

## API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/projects` | Create project |
| GET | `/api/projects` | List projects |
| GET | `/api/projects/{id}` | Project details |
| POST | `/api/projects/{id}/start` | Run ideation, pause at Checkpoint 1 |
| GET | `/api/projects/{id}/status` | Workflow status and paused node |
| GET | `/api/projects/{id}/ideas` | Generated ideas |
| POST | `/api/projects/{id}/approve-ideas` | Submit selection (1-3 ideas), resume, run research |
| POST | `/api/projects/{id}/retry-research` | Resume research after an LLM failure |
| GET | `/api/projects/{id}/research` | Competitors, claims, sources, gaps |

Typical flow: create a project, call `start`, read `ideas`, call `approve-ideas`, then read `research`.

## Tests

```bash
pytest backend/tests
```

24 tests cover input validation, ideation retries, pause/resume and double-submit handling, LLM failure and retry, SSRF blocking, search parsing and deduplication, quote verification, bounded research loops, and prompt-injection resistance. External model and search calls are mocked, so no paid or live services are needed to run them.

**Not yet verified:** live LLM calls and live web search have not been run end to end. Try one real project on your own machine before relying on the research output.

## Project layout

```
backend/
  agents/    ideation.py, research.py
  graph/     workflow.py (LangGraph state, nodes, checkpointer)
  tools/     search.py, safe_fetch.py
  schemas/   Pydantic models
  models/    SQLAlchemy tables
  tests/
  llm.py     provider abstraction
  main.py    FastAPI app
```

## Roadmap

1. Validation/Critic Agent with transparent 1-5 scoring and adjustable weights (deterministic recalculation)
2. Human Checkpoint 2 (final MVP direction)
3. MVP Planner with a deterministic, editable budget calculator
4. HTML report with PDF export and time-saved benchmarking
5. Next.js frontend