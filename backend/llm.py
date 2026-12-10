"""Provider abstraction: swap LLMs via env vars only."""
import httpx
from backend.config import get_settings

class LLMError(Exception):
    pass

GROQ = "https://api.groq.com/openai/v1"

def _groq_error(r: httpx.Response, key: str) -> str:
    """Explain a Groq failure using Groq's own message; on 404 also list the models this key can use."""
    try:
        msg = r.json()["error"]["message"]
    except Exception:
        msg = r.text[:300]
    extra = ""
    if r.status_code == 404:
        try:
            ids = sorted(m["id"] for m in httpx.get(f"{GROQ}/models", headers={"Authorization": f"Bearer {key}"}, timeout=15).json()["data"])
            extra = " Models available to your key: " + ", ".join(ids[:30]) + ". Set GROQ_MODEL to one of these."
        except Exception:
            extra = " (Could not fetch the model list.) The model name is probably retired; check console.groq.com/docs/models."
    return f"Groq HTTP {r.status_code}: {msg}.{extra}"

def complete(system: str, user: str, json_mode: bool = True, timeout: float = 90) -> str:
    s = get_settings()
    try:
        if s.llm_provider == "groq":
            if not s.groq_api_key or not s.groq_model:
                raise LLMError("GROQ_API_KEY and GROQ_MODEL must be set")
            body = {"model": s.groq_model, "temperature": 0.7,
                    "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}]}
            headers = {"Authorization": f"Bearer {s.groq_api_key}"}
            if json_mode:
                body["response_format"] = {"type": "json_object"}
            r = httpx.post(f"{GROQ}/chat/completions", headers=headers, json=body, timeout=timeout)
            if r.status_code == 400 and json_mode and "response_format" in r.text:
                body.pop("response_format")  # some models reject JSON mode; the prompt already demands JSON
                r = httpx.post(f"{GROQ}/chat/completions", headers=headers, json=body, timeout=timeout)
            if r.status_code == 429:
                raise LLMError("Rate limited by Groq; wait a moment and retry")
            if r.status_code >= 400:
                raise LLMError(_groq_error(r, s.groq_api_key))
            return r.json()["choices"][0]["message"]["content"] or ""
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
