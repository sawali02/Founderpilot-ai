import json, httpx, pytest
from backend.tools import search
from backend.config import Settings

def use(monkeypatch, **kw):
    kw.setdefault("tavily_api_key", ""); kw.setdefault("serper_api_key", "")
    monkeypatch.setattr(search, "get_settings", lambda: Settings(**kw))

TAV = {"results": [{"title": "A", "url": "https://www.a.com/x?utm_source=z", "content": "s"}, {"title": "dup", "url": "https://a.com/x/", "content": ""},
                   {"title": "bad", "url": "javascript:alert(1)", "content": ""}, {"title": "B", "url": "https://b.io", "content": "b"}]}
SER = {"organic": [{"title": "S1", "link": "https://s1.com", "snippet": "x"}, {"title": "S1dup", "link": "https://www.s1.com/", "snippet": ""},
                   {"title": "S2", "link": "https://s2.com", "snippet": "y"}]}

def router(tav=(200, TAV), ser=(200, SER), seen=None):
    def h(req):
        host = req.url.host
        if seen is not None: seen.append((host, dict(req.headers), json.loads(req.content)))
        code, body = tav if host == "api.tavily.com" else ser
        return httpx.Response(code, json=body)
    return httpx.MockTransport(h)

def test_tavily_parses_dedupes_and_sends_auth(monkeypatch):
    use(monkeypatch, tavily_api_key="tvly-x"); seen = []
    prov, r = search.search_with_provider("q", transport=router(seen=seen))
    assert prov == "tavily" and [x.url for x in r] == ["https://www.a.com/x?utm_source=z", "https://b.io"]
    assert seen[0][1]["authorization"] == "Bearer tvly-x" and seen[0][2]["search_depth"] == "basic"

def test_serper_parses_dedupes_and_sends_key(monkeypatch):
    use(monkeypatch, serper_api_key="sk"); seen = []
    prov, r = search.search_with_provider("q", transport=router(seen=seen))
    assert prov == "serper" and [x.url for x in r] == ["https://s1.com", "https://s2.com"]
    assert seen[0][1]["x-api-key"] == "sk" and seen[0][2] == {"q": "q", "num": 8}

@pytest.mark.parametrize("code", [401, 429, 432, 500])
def test_tavily_failure_falls_back_to_serper(monkeypatch, code):
    use(monkeypatch, tavily_api_key="t", serper_api_key="s")
    prov, r = search.search_with_provider("q", transport=router(tav=(code, {"detail": "x"})))
    assert prov == "serper" and len(r) == 2

def test_tavily_empty_falls_back_to_serper(monkeypatch):
    use(monkeypatch, tavily_api_key="t", serper_api_key="s")
    assert search.search_with_provider("q", transport=router(tav=(200, {"results": []})))[0] == "serper"

def test_both_fail_reports_both_reasons(monkeypatch):
    use(monkeypatch, tavily_api_key="t", serper_api_key="s")
    with pytest.raises(search.SearchError) as e:
        search.search_with_provider("q", transport=router(tav=(401, {}), ser=(400, {"message": "Not enough credits"})))
    m = str(e.value)
    assert "tavily" in m and "rejected the API key" in m and "serper" in m and "Not enough credits" in m

def test_all_empty_returns_empty_not_error(monkeypatch):
    use(monkeypatch, tavily_api_key="t", serper_api_key="s")
    assert search.search_with_provider("q", transport=router(tav=(200, {"results": []}), ser=(200, {"organic": []}))) == ("tavily", [])

def test_unconfigured_providers_are_skipped_and_none_configured_is_clear(monkeypatch):
    use(monkeypatch, serper_api_key="s")
    assert search.active_provider() == "serper"
    assert search.search_with_provider("q", transport=router())[0] == "serper"
    use(monkeypatch)
    assert search.active_provider() == "none"
    with pytest.raises(search.SearchError, match="No search provider configured"):
        search.search_with_provider("q")

def test_order_setting_and_unknown_provider(monkeypatch):
    use(monkeypatch, tavily_api_key="t", serper_api_key="s", search_providers="serper,tavily")
    assert search.search_with_provider("q", transport=router())[0] == "serper"
    with pytest.raises(search.SearchError, match="Unknown"):
        search.search_with_provider("q", provider="bing")

def test_explicit_provider_without_key_errors(monkeypatch):
    use(monkeypatch)
    with pytest.raises(search.SearchError, match="TAVILY_API_KEY"):
        search.search_with_provider("q", provider="tavily")
