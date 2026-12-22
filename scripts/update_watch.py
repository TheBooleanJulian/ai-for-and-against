#!/usr/bin/env python3
"""Refresh the daily Evidence Watch feed and its static blocks in index.html.

The watch is deliberately separate from the 18 editorial case files: this
script only updates the "Last updated" cover stamp, the watch meta line and
the two watch item lists. It never edits the casebook prose or the source
library.

Data sources (no API keys, no third-party packages):
  * Europe PMC REST API - MEDLINE-indexed peer-reviewed articles.
  * OpenAlex API - journal articles from a curated list of established venues.
  * Official RSS/Atom feeds - FDA, FTC, NIST, U.S. Copyright Office, European
    Commission (Digital Strategy), UK DSIT, UK AI Security Institute, WHO.
  * Federal Register API - U.S. agency documents mentioning artificial
    intelligence.

Run from the repository root:
    python scripts/update_watch.py
    python scripts/update_watch.py --dry-run
"""

from __future__ import annotations

import argparse
import datetime as dt
import email.utils
import hashlib
import html
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
INDEX = ROOT / "index.html"
DATA = ROOT / "data" / "evidence-watch.json"

SITE = "https://ai-for-and-against.thebooleanjulian.dev"
USER_AGENT = (
    "ai-for-and-against-evidence-watch/1.0 "
    "(+https://ai-for-and-against.thebooleanjulian.dev)"
)
EDITORIAL_REVIEW = "2026-12-22"

RESEARCH_WINDOW_DAYS = 21
OFFICIAL_WINDOW_DAYS = 60
MAX_PEER_REVIEWED = 8
MAX_OFFICIAL = 6
EPMC_TAKE = 4
OPENALEX_TAKE = 4

UTC = dt.timezone.utc

RESEARCH_PHRASES = [
    "generative artificial intelligence",
    "generative AI",
    "large language model",
    "large language models",
    "ChatGPT",
    "foundation model",
    "foundation models",
    "AI chatbot",
    "AI chatbots",
]
RESEARCH_RE = re.compile(
    r"(?i)\b(?:" + "|".join(re.escape(p) for p in RESEARCH_PHRASES) + r")\b"
)

# Established, peer-reviewed venues spanning general science, medicine,
# economics, education, computing and environment. Used to keep OpenAlex
# results to authoritative journals rather than the whole open index.
CURATED_ISSNS = [
    "0028-0836",  # Nature
    "0036-8075",  # Science
    "1078-8956",  # Nature Medicine
    "2397-3374",  # Nature Human Behaviour
    "2522-5839",  # Nature Machine Intelligence
    "2041-1723",  # Nature Communications
    "2375-2548",  # Science Advances
    "0027-8424",  # PNAS
    "0140-6736",  # The Lancet
    "2589-7500",  # Lancet Digital Health
    "2468-2667",  # Lancet Public Health
    "2214-109X",  # Lancet Global Health
    "0028-4793",  # New England Journal of Medicine
    "0098-7484",  # JAMA
    "2168-6106",  # JAMA Internal Medicine
    "2574-3805",  # JAMA Network Open
    "1756-1833",  # BMJ
    "0003-4819",  # Annals of Internal Medicine
    "2398-6352",  # npj Digital Medicine
    "2056-7936",  # npj Science of Learning
    "1438-8871",  # Journal of Medical Internet Research
    "0092-8674",  # Cell
    "2666-3791",  # Cell Reports Medicine
    "2666-3899",  # Patterns
    "0025-1909",  # Management Science
    "0033-5533",  # Quarterly Journal of Economics
    "0002-8282",  # American Economic Review
    "0895-3309",  # Journal of Economic Perspectives
    "2058-7546",  # Nature Energy
    "2398-9629",  # Nature Sustainability
    "0031-4005",  # Pediatrics
    "0360-1315",  # Computers & Education
]

OFFICIAL_FEEDS = [
    {
        "id": "fda",
        "source": "FDA",
        "url": "https://www.fda.gov/about-fda/contact-fda/stay-informed/rss-feeds/press-releases/rss.xml",
        "strict_ai": False,
    },
    {
        "id": "ftc",
        "source": "FTC",
        "url": "https://www.ftc.gov/feeds/press-release.xml",
        "strict_ai": False,
    },
    {
        "id": "nist",
        "source": "NIST",
        "url": "https://www.nist.gov/news-events/news/rss.xml",
        "strict_ai": False,
    },
    {
        "id": "copyright",
        "source": "U.S. Copyright Office",
        "url": "https://www.copyright.gov/newsnet/rss.xml",
        "strict_ai": False,
    },
    {
        "id": "ec_digital",
        "source": "European Commission",
        "url": "https://digital-strategy.ec.europa.eu/en/rss.xml",
        "strict_ai": False,
    },
    {
        "id": "uk_dsit",
        "source": "UK DSIT",
        "url": "https://www.gov.uk/search/news-and-communications.atom?organisations%5B%5D=department-for-science-innovation-and-technology",
        "strict_ai": False,
    },
    {
        "id": "uk_aisi",
        "source": "UK AISI",
        "url": "https://www.gov.uk/search/news-and-communications.atom?organisations%5B%5D=ai-security-institute",
        "strict_ai": False,
    },
    {
        "id": "who",
        "source": "WHO",
        "url": "https://www.who.int/rss-feeds/news-english.xml",
        "strict_ai": True,
    },
]

AI_RE = re.compile(
    r"(?i)(?:\bAI\b|artificial intelligence|generative ai|generative artificial "
    r"intelligence|large language models?|machine learning|chatbot|deepfake|"
    r"algorithmic|automated decision|AI-generated|AI-enabled|AI safety|"
    r"AI models?|AI systems?)"
)
STRICT_AI_RE = re.compile(
    r"(?i)(?:artificial intelligence|generative ai|generative artificial "
    r"intelligence|large language models?|machine learning|chatbot|deepfake|"
    r"AI-generated|AI-enabled|AI safety|AI models?|AI systems?)"
)
TAG_RE = re.compile(r"<[^>]+>")


# --------------------------------------------------------------------------
# Small helpers
# --------------------------------------------------------------------------

def clean_text(raw: str | None) -> str:
    """Strip markup, decode entities and collapse whitespace."""
    if not raw:
        return ""
    text = re.sub(r"<!\[CDATA\[(.*?)\]\]>", r"\1", str(raw), flags=re.S)
    text = TAG_RE.sub(" ", text)
    text = html.unescape(text)
    text = text.replace("\xa0", " ")
    text = TAG_RE.sub(" ", text)
    return re.sub(r"\s+", " ", text).strip()


def clean_feed_body(raw: str | None, title: str) -> str:
    """Remove the repeated title, byline and date boilerplate some feeds prepend."""
    text = clean_text(raw)
    if title and text.lower().startswith(title.lower()):
        text = text[len(title):].lstrip(" :-–—")
    text = re.sub(r"^Anonymous \(not verified\)\s*", "", text, flags=re.I)
    text = re.sub(
        r"^(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun),\s*)?\d{2}/\d{2}/\d{4}\s*-\s*\d{2}:\d{2}\s*",
        "",
        text,
    )
    return text.strip(" :-–—")


def truncate(text: str, limit: int = 200) -> str:
    text = clean_text(text)
    if len(text) <= limit:
        return text
    cut = text[:limit].rsplit(" ", 1)[0].rstrip(" ,;:-")
    return cut + "…"


def parse_date(value: str | None) -> dt.date | None:
    """Parse RSS, Atom, ISO or plain date strings into a UTC date."""
    if not value:
        return None
    raw = clean_text(str(value))
    if not raw:
        return None
    try:
        if re.fullmatch(r"\d{4}-\d{2}-\d{2}", raw):
            return dt.date.fromisoformat(raw)
        parsed = email.utils.parsedate_to_datetime(raw)
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=UTC)
        return parsed.astimezone(UTC).date()
    except (TypeError, ValueError, OverflowError):
        pass
    try:
        parsed = dt.datetime.fromisoformat(raw.replace("Z", "+00:00"))
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=UTC)
        return parsed.astimezone(UTC).date()
    except ValueError:
        return None


def https_url(url: str | None) -> str:
    url = clean_text(url or "")
    if url.startswith("http://"):
        url = "https://" + url[len("http://"):]
    return url if url.startswith("https://") else ""


def normalize_title(title: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", clean_text(title).lower()).strip()


def dedupe_key(item: dict) -> str:
    doi = (item.get("doi") or "").lower()
    if item.get("kind") == "peer_reviewed" and doi:
        return "doi:" + doi
    norm = normalize_title(item.get("title", ""))
    if norm:
        return "title:" + norm
    return "id:" + item.get("id", "")


def item_id(prefix: str, key: str) -> str:
    digest = hashlib.sha1(key.encode("utf-8")).hexdigest()[:16]
    return f"{prefix}:{digest}"


def format_date(value: dt.date) -> str:
    return f"{value.day} {value.strftime('%b %Y')}"


def format_stamp(value: dt.datetime) -> str:
    value = value.astimezone(UTC)
    return f"{value.day} {value.strftime('%b %Y')} · {value.strftime('%H:%M')} UTC"


def format_editorial(value: str) -> str:
    try:
        return format_date(dt.date.fromisoformat(value))
    except ValueError:
        return value


def byline_from_authors(author_string: str | None) -> str:
    raw = clean_text(author_string or "").rstrip(".")
    if not raw:
        return ""
    first = raw.split(",")[0].strip().rstrip(".")
    many = "," in raw or raw.lower().endswith("et al")
    return f"{first} et al." if many and first else first


def fetch_bytes(url: str, params: dict | list | None = None, timeout: int = 30, retries: int = 2) -> bytes:
    if params:
        query = urllib.parse.urlencode(params, doseq=True)
        url = url + ("&" if "?" in url else "?") + query
    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "application/json, application/xml, application/rss+xml, application/atom+xml, text/xml, */*",
        },
    )
    last_error: Exception | None = None
    for attempt in range(retries + 1):
        try:
            with urllib.request.urlopen(request, timeout=timeout) as response:
                return response.read()
        except Exception as exc:  # network and SSL failures are retried, then reported
            last_error = exc
            if attempt < retries:
                time.sleep(1.5 * (attempt + 1))
    if last_error:
        raise last_error
    raise RuntimeError("request failed")


# --------------------------------------------------------------------------
# Feed parsing
# --------------------------------------------------------------------------

def _local(tag: str) -> str:
    return tag.rsplit("}", 1)[-1]


def _parse_feed_regex(text: str) -> list[dict]:
    entries = []
    for match in re.finditer(r"<(item|entry)\b[^>]*>(.*?)</\1>", text, re.S | re.I):
        block = match.group(2)

        def grab(pattern: str) -> str:
            found = re.search(pattern, block, re.S | re.I)
            return clean_text(found.group(1)) if found else ""

        title = grab(r"<title\b[^>]*>(.*?)</title>")
        link = grab(r"<link\b[^>]*>(.*?)</link>")
        if not link:
            found = re.search(r"<link\b[^>]*href=[\"']([^\"']+)[\"']", block, re.I)
            link = found.group(1) if found else ""
        date = grab(
            r"<(?:pubDate|published|updated|dc:date|date)\b[^>]*>(.*?)</(?:pubDate|published|updated|dc:date|date)>"
        )
        body = " ".join(
            part
            for part in (
                grab(r"<description\b[^>]*>(.*?)</description>"),
                grab(r"<summary\b[^>]*>(.*?)</summary>"),
            )
            if part
        )
        entries.append({"title": title, "link": link, "date": date, "body": body})
    return entries


def parse_feed(xml_bytes: bytes) -> list[dict]:
    """Parse RSS 2.0 or Atom, with a forgiving regex fallback."""
    text = xml_bytes.decode("utf-8", errors="replace")
    text = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", text)
    try:
        root = ET.fromstring(text)
    except ET.ParseError:
        return _parse_feed_regex(text)

    entries = []
    for node in root.iter():
        if _local(node.tag) not in ("item", "entry"):
            continue
        record = {"title": "", "link": "", "date": "", "body": ""}
        links: list[tuple[int, str]] = []
        summaries: list[str] = []
        contents: list[str] = []
        for child in list(node):
            name = _local(child.tag)
            if name == "title" and not record["title"]:
                record["title"] = clean_text("".join(child.itertext()))
            elif name == "link":
                href = (child.get("href") or "").strip()
                if not href:
                    href = clean_text("".join(child.itertext()))
                if href:
                    rel = (child.get("rel") or "alternate").lower()
                    links.append((0 if rel in ("alternate", "") else 1, href))
            elif name in ("pubDate", "published", "updated", "date") and not record["date"]:
                record["date"] = clean_text("".join(child.itertext()))
            elif name in ("description", "summary"):
                body = clean_text("".join(child.itertext()))
                if body:
                    summaries.append(body)
            elif name in ("content", "encoded"):
                body = clean_text("".join(child.itertext()))
                if body:
                    contents.append(body)
        if links:
            record["link"] = sorted(links, key=lambda pair: pair[0])[0][1]
        # Prefer the feed's summary/description; full content often carries
        # footer boilerplate that makes poor excerpts.
        record["body"] = clean_text(" ".join(summaries or contents))
        entries.append(record)
    return entries


# --------------------------------------------------------------------------
# Source fetchers
# --------------------------------------------------------------------------

def fetch_europe_pmc(start: dt.date, end: dt.date) -> list[dict]:
    phrase_query = " OR ".join(f'TITLE_ABS:"{phrase}"' for phrase in RESEARCH_PHRASES)
    query = (
        f"({phrase_query}) AND SRC:MED "
        f"AND FIRST_PDATE:[{start.isoformat()} TO {end.isoformat()}]"
    )
    raw = fetch_bytes(
        "https://www.ebi.ac.uk/europepmc/webservices/rest/search",
        {
            "query": query,
            "format": "json",
            "pageSize": "100",
            "resultType": "core",
            "sort": "P_PDATE_D desc",
        },
    )
    payload = json.loads(raw.decode("utf-8"))
    candidates: list[dict] = []
    for record in (payload.get("resultList") or {}).get("result") or []:
        title = clean_text(record.get("title"))
        abstract = clean_text(record.get("abstractText"))
        date = parse_date(record.get("firstPublicationDate")) or parse_date(
            record.get("electronicPublicationDate")
        )
        if not title or not date or not (start <= date <= end):
            continue
        if not RESEARCH_RE.search(f"{title} {abstract}"):
            continue
        doi = (record.get("doi") or "").strip().lower()
        pmid = (record.get("pmid") or "").strip()
        if doi:
            url = "https://doi.org/" + doi
            key = "doi:" + doi
        elif pmid:
            url = "https://europepmc.org/article/MED/" + pmid
            key = "pmid:" + pmid
        else:
            continue
        journal = ""
        journal_info = record.get("journalInfo") or {}
        journal_obj = journal_info.get("journal") or {}
        if isinstance(journal_obj, dict):
            journal = clean_text(journal_obj.get("title"))
        if not journal:
            journal = clean_text(record.get("journalTitle"))
        title_hits = len(RESEARCH_RE.findall(title))
        abstract_hits = len(RESEARCH_RE.findall(abstract))
        candidates.append(
            {
                "id": "pr:" + hashlib.sha1(key.encode("utf-8")).hexdigest()[:16],
                "title": title,
                "url": url,
                "date": date.isoformat(),
                "kind": "peer_reviewed",
                "source": "Europe PMC",
                "source_id": "europe_pmc",
                "venue": journal,
                "byline": byline_from_authors(record.get("authorString")),
                "excerpt": "",
                "doi": doi,
                "score": title_hits * 3 + min(abstract_hits, 4) + (1 if journal else 0),
            }
        )
    candidates.sort(key=lambda item: (item["score"], item["date"]), reverse=True)
    return candidates


def _reconstruct_abstract(inverted: dict | None) -> str:
    if not inverted:
        return ""
    pairs: list[tuple[int, str]] = []
    for word, positions in inverted.items():
        for position in positions or []:
            pairs.append((position, word))
    pairs.sort(key=lambda pair: pair[0])
    return " ".join(word for _, word in pairs)


def fetch_openalex(start: dt.date, end: dt.date) -> list[dict]:
    phrase_filter = "|".join(f'"{phrase}"' for phrase in RESEARCH_PHRASES)
    issn_filter = "|".join(CURATED_ISSNS)
    filters = ",".join(
        [
            f"from_publication_date:{start.isoformat()}",
            f"to_publication_date:{end.isoformat()}",
            "type:article",
            "is_retracted:false",
            "has_doi:true",
            f"primary_location.source.issn:{issn_filter}",
            f"title_and_abstract.search:{phrase_filter}",
        ]
    )
    raw = fetch_bytes(
        "https://api.openalex.org/works",
        {
            "filter": filters,
            "sort": "publication_date:desc",
            "per-page": "100",
            "select": "id,doi,display_name,publication_date,primary_location,authorships,abstract_inverted_index",
        },
    )
    payload = json.loads(raw.decode("utf-8"))
    candidates: list[dict] = []
    for record in payload.get("results") or []:
        title = clean_text(record.get("display_name") or record.get("title"))
        date = parse_date(record.get("publication_date"))
        if not title or not date or not (start <= date <= end):
            continue
        abstract = clean_text(_reconstruct_abstract(record.get("abstract_inverted_index")))
        if not RESEARCH_RE.search(f"{title} {abstract}"):
            continue
        doi_url = (record.get("doi") or "").strip().lower()
        if not doi_url:
            continue
        doi = doi_url.replace("https://doi.org/", "").replace("http://doi.org/", "")
        location = record.get("primary_location") or {}
        source = location.get("source") or {}
        venue = clean_text(source.get("display_name"))
        if not venue:
            continue
        authors = [
            clean_text((authorship.get("author") or {}).get("display_name"))
            for authorship in record.get("authorships") or []
        ]
        authors = [author for author in authors if author]
        byline = ""
        if authors:
            byline = authors[0] + (" et al." if len(authors) > 1 else "")
        candidates.append(
            {
                "id": "pr:" + hashlib.sha1(("doi:" + doi).encode("utf-8")).hexdigest()[:16],
                "title": title,
                "url": https_url(doi_url),
                "date": date.isoformat(),
                "kind": "peer_reviewed",
                "source": "OpenAlex",
                "source_id": "openalex",
                "venue": venue,
                "byline": byline,
                "excerpt": "",
                "doi": doi,
                "score": 0,
            }
        )
    return candidates


def fetch_official_feed(feed: dict, start: dt.date, end: dt.date) -> list[dict]:
    raw = fetch_bytes(feed["url"])
    entries = parse_feed(raw)
    matcher = STRICT_AI_RE if feed.get("strict_ai") else AI_RE
    candidates: list[dict] = []
    for entry in entries:
        title = clean_text(entry.get("title"))
        body = clean_feed_body(entry.get("body"), title)
        date = parse_date(entry.get("date"))
        url = https_url(entry.get("link"))
        if not title or not date or not url or not (start <= date <= end):
            continue
        title_hit = bool(matcher.search(title))
        body_hit = bool(matcher.search(body))
        if not (title_hit or body_hit):
            continue
        candidates.append(
            {
                "id": item_id("of", feed["id"] + ":" + url),
                "title": title,
                "url": url,
                "date": date.isoformat(),
                "kind": "official",
                "source": feed["source"],
                "source_id": feed["id"],
                "venue": "",
                "byline": "",
                "excerpt": truncate(body, 200),
                "doi": "",
                "score": 3 if title_hit else 1,
            }
        )
    return candidates


def fetch_federal_register(start: dt.date, end: dt.date) -> list[dict]:
    params: list[tuple[str, str]] = [
        ("conditions[term]", "artificial intelligence"),
        ("conditions[publication_date][gte]", start.isoformat()),
        ("conditions[publication_date][lte]", end.isoformat()),
        ("order", "newest"),
        ("per_page", "60"),
    ]
    for field in (
        "title",
        "publication_date",
        "html_url",
        "agencies",
        "abstract",
        "type",
        "document_number",
    ):
        params.append(("fields[]", field))
    raw = fetch_bytes("https://www.federalregister.gov/api/v1/documents.json", params)
    payload = json.loads(raw.decode("utf-8"))
    candidates: list[dict] = []
    for document in payload.get("results") or []:
        title = clean_text(document.get("title"))
        body = clean_text(document.get("abstract") or "")
        date = parse_date(document.get("publication_date"))
        url = https_url(document.get("html_url"))
        if not title or not date or not url or not (start <= date <= end):
            continue
        agencies = ", ".join(
            clean_text(agency.get("name"))
            for agency in document.get("agencies") or []
            if agency.get("name")
        )
        doc_type = clean_text(document.get("type"))
        title_hit = bool(AI_RE.search(title))
        if not title_hit:
            # Abstract-only matches are allowed for substantive AI documents,
            # but generic meeting notices are excluded unless AI is in the title.
            if not STRICT_AI_RE.search(body) or title.lower().startswith("notice of public meetings"):
                continue
        candidates.append(
            {
                "id": item_id("of", "fr:" + url),
                "title": title,
                "url": url,
                "date": date.isoformat(),
                "kind": "official",
                "source": "Federal Register",
                "source_id": "federal_register",
                "venue": "",
                "byline": agencies,
                "excerpt": truncate(
                    body or (f"{doc_type} from {agencies}." if doc_type and agencies else agencies),
                    200,
                ),
                "doi": "",
                "score": 3 if title_hit else 1,
            }
        )
    return candidates


# --------------------------------------------------------------------------
# Selection
# --------------------------------------------------------------------------

def select_research(epmc: list[dict], openalex: list[dict]) -> list[dict]:
    selected: list[dict] = []
    seen: set[str] = set()

    def add(item: dict) -> bool:
        key = dedupe_key(item)
        if key in seen:
            return False
        seen.add(key)
        selected.append(item)
        return True

    for item in epmc[:EPMC_TAKE]:
        add(item)
    for item in openalex[:OPENALEX_TAKE]:
        add(item)
    if len(selected) < MAX_PEER_REVIEWED:
        overflow = sorted(epmc[EPMC_TAKE:] + openalex[OPENALEX_TAKE:], key=lambda i: i["date"], reverse=True)
        for item in overflow:
            add(item)
            if len(selected) >= MAX_PEER_REVIEWED:
                break
    selected.sort(key=lambda item: (item["date"], item["source"], item["title"]), reverse=True)
    return selected[:MAX_PEER_REVIEWED]


def select_official(candidates: list[dict]) -> list[dict]:
    # Prefer items where the source itself put AI in the title; body-only
    # matches then fill remaining slots by recency.
    ordered = sorted(
        candidates,
        key=lambda item: (item.get("score", 0), item["date"], item["source"], item["title"]),
        reverse=True,
    )
    selected: list[dict] = []
    seen_keys: set[str] = set()
    seen_sources: set[str] = set()

    def add(item: dict) -> bool:
        key = dedupe_key(item)
        if key in seen_keys:
            return False
        seen_keys.add(key)
        selected.append(item)
        return True

    # First pass: one item per source, newest first, so one agency cannot fill the feed.
    for item in ordered:
        if item["source_id"] in seen_sources:
            continue
        if add(item):
            seen_sources.add(item["source_id"])
        if len(selected) >= MAX_OFFICIAL:
            break
    # Second pass: fill remaining slots by recency.
    if len(selected) < MAX_OFFICIAL:
        for item in ordered:
            if add(item):
                if len(selected) >= MAX_OFFICIAL:
                    break
    selected.sort(key=lambda item: (item["date"], item["source"], item["title"]), reverse=True)
    return selected[:MAX_OFFICIAL]


# --------------------------------------------------------------------------
# Rendering
# --------------------------------------------------------------------------

def _badge(text: str, modifier: str = "") -> str:
    cls = "badge" + (f" badge--{modifier}" if modifier else "")
    return f'<span class="{cls}">{html.escape(text)}</span>'


def render_item(item: dict, new_ids: set[str]) -> str:
    is_peer = item["kind"] == "peer_reviewed"
    badge = _badge("Peer-reviewed", "cyan") if is_peer else _badge("Official")
    date_obj = dt.date.fromisoformat(item["date"])
    meta = [
        badge,
        f'<time datetime="{html.escape(item["date"])}">{html.escape(format_date(date_obj))}</time>',
    ]
    source_text = item["source"]
    if item.get("venue"):
        source_text += " · " + item["venue"]
    meta.append(f'<span class="watch-item__source">{html.escape(source_text)}</span>')
    if item["id"] in new_ids:
        meta.append(_badge("New", "success"))
    parts = [
        '<li class="watch-item">',
        '  <div class="watch-item__meta">' + "".join(meta) + "</div>",
        '  <h4 class="watch-item__title"><a href="'
        + html.escape(item["url"], quote=True)
        + '" target="_blank" rel="noopener noreferrer">'
        + html.escape(item["title"])
        + "</a></h4>",
    ]
    if is_peer and item.get("byline"):
        parts.append(f'  <p class="watch-item__byline">{html.escape(item["byline"])}</p>')
    elif not is_peer:
        if item.get("byline"):
            parts.append(f'  <p class="watch-item__byline">{html.escape(item["byline"])}</p>')
        if item.get("excerpt"):
            parts.append(f'  <p class="watch-item__excerpt">{html.escape(item["excerpt"])}</p>')
    parts.append("</li>")
    return "\n".join(parts)


def render_watch_list(items: list[dict], kind: str, new_ids: set[str]) -> str:
    if not items:
        message = (
            "No peer-reviewed items matched in the current window. The watch retries tomorrow."
            if kind == "peer_reviewed"
            else "No official items matched in the current window. The watch retries tomorrow."
        )
        return f'<li class="watch-empty">{html.escape(message)}</li>'
    return "\n".join(render_item(item, new_ids) for item in items)


def render_stamp(last_checked: dt.datetime) -> str:
    iso = last_checked.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    return "\n".join(
        [
            '<span class="dot dot--cyan" aria-hidden="true"></span>',
            '<span class="cover-stamp__label">Last updated</span>',
            f'<time datetime="{iso}">{html.escape(format_stamp(last_checked))}</time>',
            '<span class="cover-stamp__note">auto-checked daily · case files reviewed '
            + html.escape(format_editorial(EDITORIAL_REVIEW))
            + "</span>",
        ]
    )


def render_meta(data: dict, last_checked: dt.datetime) -> str:
    failed = [source for source in data["source_status"] if not source["ok"]]
    parts = [
        f'<strong>Evidence watch synced {html.escape(format_stamp(last_checked))}</strong>',
        '<span class="sep" aria-hidden="true">/</span>',
        f'<span>Peer-reviewed: {len(data["peer_reviewed"])} in {RESEARCH_WINDOW_DAYS} days</span>',
        '<span class="sep" aria-hidden="true">/</span>',
        f'<span>Official: {len(data["official"])} in {OFFICIAL_WINDOW_DAYS} days</span>',
        '<span class="sep" aria-hidden="true">/</span>',
        f'<span>Case files reviewed {html.escape(format_editorial(data["editorial_review"]))}</span>',
    ]
    if failed:
        parts.extend(
            [
                '<span class="sep" aria-hidden="true">/</span>',
                f'<span class="watch-meta__warn">! {len(failed)} source check(s) failed this run</span>',
            ]
        )
    return "".join(parts)


def replace_block(document: str, name: str, content: str) -> str:
    start = f"<!-- WATCH:{name}:START -->"
    end = f"<!-- WATCH:{name}:END -->"
    pattern = re.compile(re.escape(start) + r".*?" + re.escape(end), re.S)
    matches = pattern.findall(document)
    if len(matches) != 1:
        raise ValueError(f"index.html must contain exactly one {name} marker block, found {len(matches)}")
    return pattern.sub(lambda _: start + "\n" + content.strip() + "\n" + end, document, count=1)


# --------------------------------------------------------------------------
# Main update
# --------------------------------------------------------------------------

def load_previous() -> dict:
    if not DATA.exists():
        return {}
    try:
        return json.loads(DATA.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}


def refresh(now: dt.datetime | None = None, write: bool = True) -> tuple[dict, dt.datetime, set[str], list[str]]:
    now = (now or dt.datetime.now(UTC)).astimezone(UTC).replace(microsecond=0)
    today = now.date()
    research_start = today - dt.timedelta(days=RESEARCH_WINDOW_DAYS)
    official_start = today - dt.timedelta(days=OFFICIAL_WINDOW_DAYS)
    statuses: list[dict] = []

    def record(source_id: str, name: str, kind: str, ok: bool, count: int = 0, error: str | None = None) -> None:
        statuses.append(
            {
                "id": source_id,
                "name": name,
                "kind": kind,
                "ok": ok,
                "count": count,
                "selected": 0,
                "error": error,
            }
        )

    def capture(source_id: str, name: str, kind: str, fn) -> list[dict]:
        try:
            items = fn()
            record(source_id, name, kind, True, len(items))
            return items
        except Exception as exc:  # report and continue with the other sources
            message = f"{type(exc).__name__}: {str(exc)[:140]}"
            print(f"[watch] {name}: FAILED - {message}", file=sys.stderr)
            record(source_id, name, kind, False, 0, message)
            return []

    epmc = capture(
        "europe_pmc",
        "Europe PMC (MEDLINE)",
        "peer_reviewed",
        lambda: fetch_europe_pmc(research_start, today),
    )
    openalex = capture(
        "openalex",
        "OpenAlex (curated journals)",
        "peer_reviewed",
        lambda: fetch_openalex(research_start, today),
    )
    peer_reviewed = select_research(epmc, openalex)

    official_candidates: list[dict] = []
    for feed in OFFICIAL_FEEDS:
        official_candidates.extend(
            capture(
                feed["id"],
                feed["source"],
                "official",
                lambda feed=feed: fetch_official_feed(feed, official_start, today),
            )
        )
    official_candidates.extend(
        capture(
            "federal_register",
            "Federal Register",
            "official",
            lambda: fetch_federal_register(official_start, today),
        )
    )
    official = select_official(official_candidates)

    if not peer_reviewed and not official:
        raise RuntimeError("no source returned usable items; keeping the previous watch data")

    previous = load_previous()
    previous_items: dict[str, dict] = {}
    for key in ("peer_reviewed", "official"):
        for item in previous.get(key) or []:
            if isinstance(item, dict) and item.get("id"):
                previous_items[item["id"]] = item
    previous_ids = set(previous_items)
    first_seen = now.strftime("%Y-%m-%dT%H:%M:%SZ")
    for item in peer_reviewed + official:
        old = previous_items.get(item["id"])
        item["first_seen_utc"] = (old or {}).get("first_seen_utc") or first_seen
        status = next((s for s in statuses if s["id"] == item["source_id"]), None)
        if status:
            status["selected"] += 1
    new_ids = {
        item["id"]
        for item in peer_reviewed + official
        if previous_ids and item["id"] not in previous_ids
    }

    # Strip the internal ranking fields before writing.
    for item in peer_reviewed + official:
        item.pop("score", None)

    data = {
        "schema": 1,
        "site": SITE,
        "generated_by": "scripts/update_watch.py",
        "editorial_review": EDITORIAL_REVIEW,
        "last_checked_utc": first_seen,
        "windows": {
            "peer_reviewed_days": RESEARCH_WINDOW_DAYS,
            "official_days": OFFICIAL_WINDOW_DAYS,
        },
        "note": (
            "Automated index of recent peer-reviewed journal articles and official updates. "
            "Inclusion is not endorsement or verification by AI, For and Against. Titles and "
            "metadata are reproduced from the source; links go to the source. The 18 editorial "
            "case files are reviewed separately and are never rewritten by this script."
        ),
        "source_status": statuses,
        "peer_reviewed": peer_reviewed,
        "official": official,
    }

    document = INDEX.read_text(encoding="utf-8")
    replacements = {
        "STAMP": render_stamp(now),
        "META": render_meta(data, now),
        "RESEARCH": render_watch_list(peer_reviewed, "peer_reviewed", new_ids),
        "OFFICIAL": render_watch_list(official, "official", new_ids),
    }
    for name, content in replacements.items():
        document = replace_block(document, name, content)

    if write:
        if not DATA.parent.exists():
            DATA.parent.mkdir(parents=True, exist_ok=True)
        DATA.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
        INDEX.write_text(document, encoding="utf-8", newline="\n")
    return data, now, new_ids, [s["id"] for s in statuses if not s["ok"]]


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Refresh the daily Evidence Watch feed.")
    parser.add_argument("--dry-run", action="store_true", help="Fetch and render but do not write files.")
    args = parser.parse_args(argv)

    now = dt.datetime.now(UTC).replace(microsecond=0)
    try:
        data, stamp, new_ids, failed = refresh(now, write=not args.dry_run)
    except Exception as exc:
        print(f"[watch] update failed: {exc}", file=sys.stderr)
        return 1

    print(f"[watch] last checked {format_stamp(stamp)}")
    print(f"[watch] peer-reviewed: {len(data['peer_reviewed'])} | official: {len(data['official'])} | new this run: {len(new_ids)}")
    for status in data["source_status"]:
        state = "ok" if status["ok"] else "FAILED"
        print(f"[watch]   {status['id']}: {state} candidates={status['count']} selected={status['selected']}")
    if failed:
        print(f"[watch] source failures: {', '.join(failed)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
