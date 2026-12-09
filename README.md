# FounderPilot AI
AI agent that turns a startup idea into an evidence-backed MVP plan, with human approval checkpoints.
See PROGRESS.md for current status (backend through Checkpoint 1 only).
## Run
    cp .env.example .env   # fill in provider settings
    pip install -r backend/requirements.txt
    uvicorn backend.main:app --reload
    pytest backend/tests
