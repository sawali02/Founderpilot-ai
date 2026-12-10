"""Provider abstraction: swap LLMs via env vars only."""
import re, time
import httpx
from backend.config import get_settings

class LLMError(Exception):
    pass

GROQ = "https://api.groq.com/openai/v1"
RATE_LIMIT_RETRIES = 4      # waits on 429 before giving up
MAX_RATE_LIMIT_WAIT = 65.0  # seconds; Groq's token-per-minute window resets within a minute
_sleep = time.sleep         # patched in tests

def _retry_after(r: httpx.Response) -> float:
    """Seconds Groq asks us to wait: the retry-after header, else 'try again in 25.3s' in the message, else 20s."""
    wait = None
    try:
        wait = float(r.headers.get("retry-after", ""))
    except ValueError:
        m = re.search(r"try again in (?:(\d+)m)?([\d.]+)s", r.text)
        if m:
            wait = int(m.group(1) or 0) * 60 + float(m.group(2))
    return min(max(wait if wait is not None else 20.0, 1.0), MAX_RATE_LIMIT_WAIT)

def _is_json_mode_failure(r: httpx.Response) -> bool:
    """Groq rejects a request when the model doesn't support JSON mode, or when JSON mode fails to produce valid JSON."""
    return r.status_code == 400 and any(s in r.text for s in ("response_format", "json_validate_failed", "Failed to validate JSON"))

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
            def post() -> httpx.Response:
                # Free tiers cap tokens per minute; wait out a 429 instead of failing the whole workflow step.
                for attempt in range(RATE_LIMIT_RETRIES + 1):
                    resp = httpx.post(f"{GROQ}/chat/completions", headers=headers, json=body, timeout=timeout)
                    if resp.status_code != 429 or attempt == RATE_LIMIT_RETRIES:
                        return resp
                    _sleep(_retry_after(resp))
                return resp
            r = post()
            if json_mode and _is_json_mode_failure(r):
                body.pop("response_format")  # JSON mode unsupported or failed; the prompt already demands JSON
                r = post()
            if r.status_code == 429:
                raise LLMError(f"Rate limited by Groq after {RATE_LIMIT_RETRIES} retries. {_groq_error(r, s.groq_api_key)}")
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
