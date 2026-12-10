"""SSRF-safe page fetching. Residual risk: DNS rebinding between validation and connect."""
import ipaddress, socket
from dataclasses import dataclass
from urllib.parse import urlparse, urljoin
import httpx
from bs4 import BeautifulSoup

class FetchError(Exception):
    pass

MAX_BYTES = 1_000_000
MAX_TEXT = 15_000
MAX_REDIRECTS = 3

def validate_url(url: str) -> str:
    u = urlparse(url)
    if u.scheme not in ("http", "https") or not u.hostname:
        raise FetchError("only http/https URLs are allowed")
    if u.username or u.password:
        raise FetchError("credentials in URL are not allowed")
    if u.port not in (None, 80, 443):
        raise FetchError("non-standard port blocked")
    try:
        infos = socket.getaddrinfo(u.hostname, u.port or (443 if u.scheme == "https" else 80))
    except socket.gaierror as e:
        raise FetchError(f"DNS resolution failed: {e}")
    for info in infos:
        ip = ipaddress.ip_address(info[4][0])
        if (ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved
                or ip.is_multicast or ip.is_unspecified):
            raise FetchError("URL resolves to a non-public address")
    return url

@dataclass
class Page:
    url: str
    title: str
    text: str

def fetch_page(url: str, transport=None, timeout: float = 10) -> Page:
    headers = {"User-Agent": "FounderPilotBot/0.1 (research assistant)"}
    with httpx.Client(timeout=timeout, follow_redirects=False, transport=transport, headers=headers) as c:
        current = url
        for _ in range(MAX_REDIRECTS + 1):
            validate_url(current)
            try:
                with c.stream("GET", current) as r:
                    if r.is_redirect:
                        loc = r.headers.get("location")
                        if not loc:
                            raise FetchError("redirect without location")
                        current = urljoin(current, loc)
                        continue
                    if r.status_code >= 400:
                        raise FetchError(f"HTTP {r.status_code}")
                    ctype = r.headers.get("content-type", "")
                    if "html" not in ctype and "text/plain" not in ctype:
                        raise FetchError(f"unsupported content-type '{ctype}'")
                    body = b""
                    for chunk in r.iter_bytes():
                        body += chunk
                        if len(body) > MAX_BYTES:
                            break
            except httpx.HTTPError as e:
                raise FetchError(f"request failed: {e}")
            soup = BeautifulSoup(body[:MAX_BYTES].decode("utf-8", errors="ignore"), "html.parser")
            for t in soup(["script", "style", "noscript", "iframe", "svg"]):
                t.decompose()
            title = (soup.title.string or "").strip() if soup.title and soup.title.string else current
            text = " ".join(soup.get_text(" ").split())[:MAX_TEXT]
            if not text:
                raise FetchError("page had no extractable text")
            return Page(current, title[:300], text)
        raise FetchError("too many redirects")
