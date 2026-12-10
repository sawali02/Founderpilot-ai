import time
from dataclasses import dataclass
from urllib.parse import urlparse, parse_qs, unquote, urlunparse, urlencode
import httpx
from bs4 import BeautifulSoup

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

def web_search(query: str, max_results: int = 8, transport=None, attempts: int = 3) -> list[SearchResult]:
    """DuckDuckGo HTML endpoint (no key). Fragile by nature: may rate-limit or change markup."""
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
