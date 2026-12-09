# Progress
## Done (tested): backend foundation
- FastAPI app, SQLAlchemy models (projects, ideas, decisions), env-based LLM provider (Groq / Ollama)
- Ideation agent (Pydantic-validated, retries), LangGraph graph with SQLite checkpointer
- Human Checkpoint 1: real `interrupt()` + `Command(resume=...)`, idempotent approve (409 on resubmit)
## Not yet built
- Market Research agent + web tools (search, SSRF-safe fetch, source tracking)
- Validation/Critic agent + deterministic scoring, Checkpoint 2, MVP Planner, budget calculator
- research/sources/reports tables, report + PDF export, benchmarking
- Entire Next.js frontend (frontend/ is empty)
- Live LLM call not yet verified (needs GROQ_API_KEY/GROQ_MODEL or Ollama model)
