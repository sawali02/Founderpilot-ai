import httpx, pytest
from backend import llm
from backend.config import Settings

REQ = httpx.Request("POST", "https://x")
def resp(code, **kw): return httpx.Response(code, request=REQ, **kw)

@pytest.fixture(autouse=True)
def groq_env(monkeypatch):
    monkeypatch.setattr(llm, "get_settings", lambda: Settings(llm_provider="groq", groq_api_key="k", groq_model="old-model"))

def test_404_shows_groq_message_and_available_models(monkeypatch):
    monkeypatch.setattr(httpx, "post", lambda *a, **k: resp(404, json={"error": {"message": "The model `old-model` does not exist"}}))
    monkeypatch.setattr(httpx, "get", lambda *a, **k: resp(200, json={"data": [{"id": "openai/gpt-oss-20b"}, {"id": "openai/gpt-oss-120b"}]}))
    with pytest.raises(llm.LLMError) as e:
        llm.complete("s", "u")
    m = str(e.value)
    assert "old-model" in m and "openai/gpt-oss-20b" in m and "GROQ_MODEL" in m

def test_json_mode_rejected_falls_back_without_it(monkeypatch):
    calls = []
    def post(url, headers, json, timeout):
        calls.append("response_format" in json)
        return resp(400, text="response_format not supported") if json.get("response_format") else resp(200, json={"choices": [{"message": {"content": "{}"}}]})
    monkeypatch.setattr(httpx, "post", post)
    assert llm.complete("s", "u") == "{}" and calls == [True, False]

OK = {"choices": [{"message": {"content": "{}"}}]}
TPM = {"error": {"message": "Rate limit reached ... on tokens per minute (TPM): Limit 8000. Please try again in 25.3s."}}

@pytest.fixture
def sleeps(monkeypatch):
    waits = []
    monkeypatch.setattr(llm, "_sleep", waits.append)
    return waits

def test_rate_limit_gives_up_with_groq_message(monkeypatch, sleeps):
    monkeypatch.setattr(httpx, "post", lambda *a, **k: resp(429, json=TPM))
    with pytest.raises(llm.LLMError, match="Rate limited") as e:
        llm.complete("s", "u")
    assert "tokens per minute" in str(e.value)
    assert len(sleeps) == llm.RATE_LIMIT_RETRIES

def test_rate_limit_waits_retry_after_then_succeeds(monkeypatch, sleeps):
    out = iter([resp(429, headers={"retry-after": "7"}, json=TPM), resp(200, json=OK)])
    monkeypatch.setattr(httpx, "post", lambda *a, **k: next(out))
    assert llm.complete("s", "u") == "{}" and sleeps == [7.0]

def test_rate_limit_wait_parsed_from_message_and_capped(monkeypatch, sleeps):
    out = iter([resp(429, json=TPM), resp(429, text="Please try again in 3m2s"), resp(200, json=OK)])
    monkeypatch.setattr(httpx, "post", lambda *a, **k: next(out))
    assert llm.complete("s", "u") == "{}"
    assert sleeps == [25.3, llm.MAX_RATE_LIMIT_WAIT]

def test_json_validate_failure_retries_without_json_mode(monkeypatch, sleeps):
    calls = []
    def post(url, headers, json, timeout):
        calls.append("response_format" in json)
        if json.get("response_format"):
            return resp(400, json={"error": {"message": "Failed to validate JSON. Please adjust your prompt.", "code": "json_validate_failed"}})
        return resp(200, json=OK)
    monkeypatch.setattr(httpx, "post", post)
    assert llm.complete("s", "u") == "{}" and calls == [True, False]

def test_other_400_is_not_retried(monkeypatch, sleeps):
    calls = []
    def post(url, headers, json, timeout):
        calls.append(1)
        return resp(400, json={"error": {"message": "context length exceeded"}})
    monkeypatch.setattr(httpx, "post", post)
    with pytest.raises(llm.LLMError, match="context length"):
        llm.complete("s", "u")
    assert calls == [1]
