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
## Not yet built
- Validation/Critic agent + deterministic scoring, Checkpoint 2, MVP Planner, budget calculator
- research/sources/reports tables, report + PDF export, benchmarking
- Entire Next.js frontend (frontend/ is empty)
- Live LLM call not yet verified (needs GROQ_API_KEY/GROQ_MODEL or Ollama model)
