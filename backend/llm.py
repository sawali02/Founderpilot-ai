"""Provider abstraction: swap LLMs via env vars only."""
import httpx
from backend.config import get_settings

class LLMError(Exception):
    pass

def complete(system: str, user: str, json_mode: bool = True, timeout: float = 90) -> str:
    s = get_settings()
    try:
        if s.llm_provider == "groq":
            if not s.groq_api_key or not s.groq_model:
                raise LLMError("GROQ_API_KEY and GROQ_MODEL must be set")
            body = {"model": s.groq_model, "temperature": 0.7,
                    "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}]}
            if json_mode:
                body["response_format"] = {"type": "json_object"}
            r = httpx.post("https://api.groq.com/openai/v1/chat/completions",
                           headers={"Authorization": f"Bearer {s.groq_api_key}"}, json=body, timeout=timeout)
            if r.status_code == 429:
                raise LLMError("Rate limited by provider; retry shortly")
            r.raise_for_status()
            return r.json()["choices"][0]["message"]["content"]
        if s.llm_provider == "ollama":
            if not s.ollama_model:
                raise LLMError("OLLAMA_MODEL must be set")
            body = {"model": s.ollama_model, "stream": False,
                    "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}]}
            if json_mode:
                body["format"] = "json"
            r = httpx.post(f"{s.ollama_host}/api/chat", json=body, timeout=timeout * 3)
            r.raise_for_status()
            return r.json()["message"]["content"]
        raise LLMError(f"Unknown LLM_PROVIDER '{s.llm_provider}'")
    except httpx.HTTPError as e:
        raise LLMError(f"LLM request failed: {e}") from e
