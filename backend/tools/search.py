import time
from dataclasses import dataclass
from urllib.parse import urlparse, parse_qs, unquote, urlunparse, urlencode
import httpx
from bs4 import BeautifulSoup
from backend.config import get_settings

class SearchError(Exception):
    pass

@dataclass
class SearchResult:
    title: str
    url: str
    snippet: str

def normalize_url(url: str) -> str:
    u = urlparse(url)
    host = (u.hostname or "").lower().removeprefix("www.")
    q = urlencode([(k, v) for k, v in parse_qs(u.query).items() for v in v if not k.startswith("utm_")])
    return urlunparse((u.scheme, host, u.path.rstrip("/"), "", q, ""))

def parse_results(html: str, max_results: int) -> list[SearchResult]:
    soup, out, seen = BeautifulSoup(html, "html.parser"), [], set()
    for div in soup.select(".result"):
        a = div.select_one("a.result__a")
        if not a or not a.get("href"):
            continue
        href = a["href"]
        if "uddg=" in href:
            qs = parse_qs(urlparse("https:" + href if href.startswith("//") else href).query)
            if "uddg" not in qs:
                continue
            href = unquote(qs["uddg"][0])
        if not href.startswith(("http://", "https://")):
            continue
        key = normalize_url(href)
        if key in seen:
            continue
        seen.add(key)
        sn = div.select_one(".result__snippet")
        out.append(SearchResult(a.get_text(" ", strip=True), href, sn.get_text(" ", strip=True) if sn else ""))
        if len(out) >= max_results:
            break
    return out

def _ddg_search(query: str, max_results: int = 8, transport=None, attempts: int = 3) -> list[SearchResult]:
    """DuckDuckGo HTML endpoint (no key). Fragile: it often answers HTTP 202 (bot challenge) or changes markup."""
    with httpx.Client(timeout=15, transport=transport, headers={"User-Agent": "Mozilla/5.0 FounderPilotBot/0.1"}) as c:
        for n in range(attempts):
            try:
                r = c.post("https://html.duckduckgo.com/html/", data={"q": query})
            except httpx.HTTPError as e:
                if n == attempts - 1:
                    raise SearchError(f"search request failed: {e}")
                time.sleep(2 ** n); continue
            if r.status_code in (202, 429, 503):
                if n == attempts - 1:
                    raise SearchError(f"search rate-limited (HTTP {r.status_code})")
                time.sleep(2 ** n); continue
            if r.status_code != 200:
                raise SearchError(f"search HTTP {r.status_code}")
            return parse_results(r.text, max_results)
    raise SearchError("search failed")


def _tavily_search(query: str, max_results: int = 8, transport=None) -> list[SearchResult]:
    """Tavily Search API (basic depth = 1 credit per call). Only supplies URLs; pages are still fetched and quote-verified by us."""
    key = get_settings().tavily_api_key
    if not key:
        raise SearchError("TAVILY_API_KEY is not set")
    try:
        with httpx.Client(timeout=25, transport=transport) as c:
            r = c.post("https://api.tavily.com/search", headers={"Authorization": f"Bearer {key}"},
                       json={"query": query, "max_results": min(max_results, 10), "search_depth": "basic"})
    except httpx.HTTPError as e:
        raise SearchError(f"Tavily request failed: {e}")
    if r.status_code == 401:
        raise SearchError("Tavily rejected the API key (HTTP 401). Check TAVILY_API_KEY.")
    if r.status_code in (429, 432, 433):
        raise SearchError(f"Tavily rate or plan limit reached (HTTP {r.status_code}). Check your Tavily dashboard.")
    if r.status_code != 200:
        try:
            detail = r.json().get("detail", r.text[:200])
        except Exception:
            detail = r.text[:200]
        raise SearchError(f"Tavily HTTP {r.status_code}: {detail}")
    out, seen = [], set()
    for item in r.json().get("results", []):
        url = item.get("url", "")
        key_ = normalize_url(url) if url else ""
        if not url.startswith(("http://", "https://")) or key_ in seen:
            continue
        seen.add(key_)
        out.append(SearchResult(item.get("title") or url, url, (item.get("content") or "")[:300]))
    return out

def _serper_search(query: str, max_results: int = 8, transport=None) -> list[SearchResult]:
    """Serper.dev (Google results). Only supplies URLs; pages are still fetched and quote-verified by us."""
    key = get_settings().serper_api_key
    if not key:
        raise SearchError("SERPER_API_KEY is not set")
    try:
        with httpx.Client(timeout=20, transport=transport) as c:
            r = c.post("https://google.serper.dev/search", headers={"X-API-KEY": key, "Content-Type": "application/json"},
                       json={"q": query, "num": min(max_results, 10)})
    except httpx.HTTPError as e:
        raise SearchError(f"Serper request failed: {e}")
    if r.status_code in (401, 403):
        raise SearchError(f"Serper rejected the API key (HTTP {r.status_code}). Check SERPER_API_KEY.")
    if r.status_code == 429:
        raise SearchError("Serper rate limit reached (HTTP 429)")
    if r.status_code != 200:
        try:
            detail = r.json().get("message", r.text[:200])
        except Exception:
            detail = r.text[:200]
        raise SearchError(f"Serper HTTP {r.status_code}: {detail}")
    out, seen = [], set()
    for item in r.json().get("organic", []):
        url = item.get("link", "")
        k = normalize_url(url) if url else ""
        if not url.startswith(("http://", "https://")) or k in seen:
            continue
        seen.add(k)
        out.append(SearchResult(item.get("title") or url, url, (item.get("snippet") or "")[:300]))
    return out

def _ddg(query, max_results=8, transport=None):
    return _ddg_search(query, max_results, transport)

PROVIDERS = {"tavily": _tavily_search, "serper": _serper_search, "duckduckgo": _ddg}

def _configured(name: str) -> bool:
    s = get_settings()
    return {"tavily": bool(s.tavily_api_key), "serper": bool(s.serper_api_key), "duckduckgo": True}.get(name, False)

def _order() -> list[str]:
    return [n.strip().lower() for n in get_settings().search_providers.split(",") if n.strip()]

def active_provider() -> str:
    """First configured provider in SEARCH_PROVIDERS order, or 'none'."""
    return next((n for n in _order() if _configured(n)), "none")

def search_with_provider(query: str, max_results: int = 8, transport=None, provider: str | None = None) -> tuple[str, list[SearchResult]]:
    """Try providers in order. A provider error or an empty result falls through to the next. Returns (provider_used, results)."""
    names = [provider] if provider else [n for n in _order() if _configured(n)]
    for n in names:
        if n not in PROVIDERS:
            raise SearchError(f"Unknown search provider '{n}' (use tavily, serper or duckduckgo)")
    if not names:
        raise SearchError("No search provider configured. Set TAVILY_API_KEY (preferred) and/or SERPER_API_KEY.")
    errors = []
    for n in names:
        try:
            res = PROVIDERS[n](query, max_results, transport)
        except SearchError as e:
            errors.append(f"{n}: {e}")
            continue
        if res:
            return n, res
        errors.append(f"{n}: no results")
    if all(e.endswith("no results") for e in errors):
        return names[0], []
    raise SearchError(" | ".join(errors))

def web_search(query: str, max_results: int = 8, transport=None, provider: str | None = None) -> list[SearchResult]:
    return search_with_provider(query, max_results, transport, provider)[1]
