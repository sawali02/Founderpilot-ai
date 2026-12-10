# Progress
## Done (tested): backend foundation
- FastAPI app, SQLAlchemy models (projects, ideas, decisions), env-based LLM provider (Groq / Ollama)
- Ideation agent (Pydantic-validated, retries), LangGraph graph with SQLite checkpointer
- Human Checkpoint 1: real `interrupt()` + `Command(resume=...)`, idempotent approve (409 on resubmit)
## Done (tested with mocks): Phase 3 research
- tools/search.py (DuckDuckGo HTML, retries, URL dedupe), tools/safe_fetch.py (SSRF checks incl. redirects, size/type limits)
- agents/research.py: bounded search->extract->refine loop; competitors/claims kept only if the LLM's quote is found verbatim in the fetched page; unverified claims labelled 'hypothesis'
- research + sources tables, GET /research, POST /retry-research (resumes failed node from checkpoint)
- NOT verified live: container network blocks DuckDuckGo, so real search/fetch has only been tested against mocks
## Done (tested with mocks): Phase 4 + frontend
- Validation/Critic agent with evidence caps, deterministic scoring/ranking, Challenge My Idea data
- Checkpoint 2 (approve-mvp), MVP Planner, deterministic budget calculator (prices default to 0)
- /api/llm/check and /api/tools/check diagnostics
- Next.js frontend (builds under strict TS): landing + System check, form, idea explorer, research, validation, blueprint, dashboard
## Not yet built
- HTML report + PDF export, benchmarking page, reject/edit ideas, shadcn/Recharts, auth
- Live LLM + live search not verified; frontend not click-tested in a browser
