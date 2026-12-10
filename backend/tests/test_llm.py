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

def test_rate_limit_message(monkeypatch):
    monkeypatch.setattr(httpx, "post", lambda *a, **k: resp(429))
    with pytest.raises(llm.LLMError, match="Rate limited"):
        llm.complete("s", "u")
