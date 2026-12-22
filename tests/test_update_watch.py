"""Offline tests for scripts/update_watch.py (stdlib unittest only)."""

from __future__ import annotations

import datetime as dt
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import update_watch as w  # noqa: E402


def item(**overrides):
    base = {
        "id": "pr:1",
        "title": "A study of generative AI",
        "url": "https://doi.org/10.1000/example",
        "date": "2026-12-20",
        "kind": "peer_reviewed",
        "source": "Europe PMC",
        "source_id": "europe_pmc",
        "venue": "Journal of Tests",
        "byline": "Doe J et al.",
        "excerpt": "",
        "doi": "10.1000/example",
        "score": 0,
    }
    base.update(overrides)
    return base


class FeedParsingTests(unittest.TestCase):
    def test_parse_rss(self):
        xml = b"""<?xml version="1.0"?>
        <rss version="2.0"><channel><title>Test</title>
        <item><title>AI &amp; health</title><link>http://example.org/a</link>
        <pubDate>Mon, 21 Dec 2026 10:00:00 GMT</pubDate>
        <description><![CDATA[<p>A <b>new</b> study.</p>]]></description></item>
        </channel></rss>"""
        entries = w.parse_feed(xml)
        self.assertEqual(len(entries), 1)
        self.assertEqual(entries[0]["title"], "AI & health")
        self.assertEqual(entries[0]["link"], "http://example.org/a")
        self.assertEqual(w.parse_date(entries[0]["date"]), dt.date(2026, 12, 21))
        self.assertIn("A new study", entries[0]["body"])

    def test_parse_atom_and_prefer_summary(self):
        xml = b"""<?xml version="1.0" encoding="utf-8"?>
        <feed xmlns="http://www.w3.org/2005/Atom">
          <entry><title>Guidance</title>
          <link rel="self" href="https://example.org/self"/>
          <link rel="alternate" href="https://example.org/guidance"/>
          <updated>2026-12-19T09:30:00Z</updated>
          <summary>Short summary.</summary>
          <content>Long footer boilerplate.</content></entry>
        </feed>"""
        entries = w.parse_feed(xml)
        self.assertEqual(entries[0]["link"], "https://example.org/guidance")
        self.assertEqual(entries[0]["body"], "Short summary.")
        self.assertEqual(w.parse_date(entries[0]["date"]), dt.date(2026, 12, 19))

    def test_parse_feed_regex_fallback(self):
        broken = "<rss><channel><item><title>Broken & feed</title><link>https://example.org/x</link><description>Hello &nbsp; world</description></item></channel>"
        entries = w.parse_feed(broken.encode("utf-8"))
        self.assertEqual(len(entries), 1)
        self.assertEqual(entries[0]["title"], "Broken & feed")
        self.assertIn("Hello", entries[0]["body"])


class HelperTests(unittest.TestCase):
    def test_clean_text_and_feed_body(self):
        self.assertEqual(w.clean_text("<p>Hello&nbsp;<b>world</b></p>"), "Hello world")
        raw = "EU ban on AI apps Anonymous (not verified) Wed, 12/02/2026 - 09:58 From 2 December 2026, rules apply."
        self.assertEqual(
            w.clean_feed_body(raw, "EU ban on AI apps"),
            "From 2 December 2026, rules apply.",
        )

    def test_https_url(self):
        self.assertEqual(w.https_url("http://example.org/x"), "https://example.org/x")
        self.assertEqual(w.https_url("https://example.org/x"), "https://example.org/x")
        self.assertEqual(w.https_url("javascript:alert(1)"), "")
        self.assertEqual(w.https_url(""), "")

    def test_relevance_patterns(self):
        self.assertTrue(w.AI_RE.search("New guidance on artificial intelligence"))
        self.assertTrue(w.STRICT_AI_RE.search("AI-generated images"))
        self.assertIsNone(w.STRICT_AI_RE.search("Avian influenza (AI) outbreak"))
        self.assertIsNotNone(w.RESEARCH_RE.search("Evaluating large language models"))
        self.assertIsNone(w.RESEARCH_RE.search("A study of bird migration"))

    def test_parse_date_variants(self):
        self.assertEqual(w.parse_date("2026-12-22"), dt.date(2026, 12, 22))
        self.assertEqual(w.parse_date("2026-12-22T01:02:03Z"), dt.date(2026, 12, 22))
        self.assertEqual(w.parse_date("Mon, 21 Dec 2026 23:00:00 -0200"), dt.date(2026, 12, 22))
        self.assertIsNone(w.parse_date("not a date"))


class SelectionTests(unittest.TestCase):
    def test_research_balances_sources_and_dedupes(self):
        epmc = [
            item(id="e1", doi="10.1/a", date="2026-12-20", title="E1", score=9),
            item(id="e2", doi="10.1/b", date="2026-12-19", title="E2", score=8),
            item(id="e3", doi="10.1/c", date="2026-12-18", title="E3", score=7),
            item(id="e4", doi="10.1/d", date="2026-12-17", title="E4", score=6),
            item(id="e5", doi="10.1/e", date="2026-12-16", title="E5", score=5),
        ]
        oa = [
            item(id="o1", source="OpenAlex", doi="10.1/a", date="2026-12-21", title="Duplicate of E1"),
            item(id="o2", source="OpenAlex", doi="10.1/f", date="2026-12-20", title="O2"),
            item(id="o3", source="OpenAlex", doi="10.1/g", date="2026-12-19", title="O3"),
            item(id="o4", source="OpenAlex", doi="10.1/h", date="2026-12-18", title="O4"),
            item(id="o5", source="OpenAlex", doi="10.1/i", date="2026-12-17", title="O5"),
        ]
        selected = w.select_research(epmc, oa)
        self.assertEqual(len(selected), w.MAX_PEER_REVIEWED)
        keys = [w.dedupe_key(entry) for entry in selected]
        self.assertEqual(len(keys), len(set(keys)))
        self.assertEqual(sum(1 for entry in selected if entry["source"] == "Europe PMC"), 4)
        self.assertEqual(sum(1 for entry in selected if entry["source"] == "OpenAlex"), 4)
        # Sorted newest first.
        self.assertEqual(selected[0]["date"], "2026-12-20")
        self.assertTrue(selected[-1]["date"] <= selected[0]["date"])

    def test_official_diversity_cap_and_title_priority(self):
        candidates = []
        for index in range(4):
            candidates.append(item(id=f"a{index}", kind="official", source="A", source_id="a", title=f"A item {index}", date=f"2026-12-{20-index:02d}", score=1))
            candidates.append(item(id=f"b{index}", kind="official", source="B", source_id="b", title=f"B item {index}", date=f"2026-12-{19-index:02d}", score=3))
        selected = w.select_official(candidates)
        self.assertEqual(len(selected), w.MAX_OFFICIAL)
        self.assertEqual({entry["source_id"] for entry in selected}, {"a", "b"})
        # The title-matched B items (score 3) should win the first slots.
        self.assertGreaterEqual(sum(1 for entry in selected if entry["source"] == "B"), 3)


class RenderTests(unittest.TestCase):
    def test_render_item_escapes_and_marks_new(self):
        entry = item(
            id="pr:x",
            title='<script>alert("x")</script> AI study',
            url="https://example.org/a?x=1&y=2",
            byline="Doe J et al.",
        )
        html_out = w.render_item(entry, {"pr:x"})
        self.assertIn("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; AI study", html_out)
        self.assertNotIn("<script>", html_out)
        self.assertIn('target="_blank" rel="noopener noreferrer"', html_out)
        self.assertIn('href="https://example.org/a?x=1&amp;y=2"', html_out)
        self.assertIn(">New</span>", html_out)
        self.assertIn("Peer-reviewed", html_out)
        self.assertIn("Doe J et al.", html_out)

    def test_render_official_item(self):
        entry = item(
            id="of:1",
            kind="official",
            source="NIST",
            source_id="nist",
            venue="",
            byline="Department of Commerce",
            excerpt="Agency seeks comment.",
            doi="",
        )
        html_out = w.render_item(entry, set())
        self.assertIn("Official", html_out)
        self.assertIn("Department of Commerce", html_out)
        self.assertIn("Agency seeks comment.", html_out)
        self.assertNotIn(">New</span>", html_out)

    def test_render_empty_list(self):
        html_out = w.render_watch_list([], "official", set())
        self.assertIn("watch-empty", html_out)
        self.assertIn("retries tomorrow", html_out)

    def test_replace_block_requires_exactly_one_marker(self):
        doc = "<div><!-- WATCH:META:START -->\nold\n<!-- WATCH:META:END --></div>"
        updated = w.replace_block(doc, "META", "new <span>ok</span>")
        self.assertIn("new <span>ok</span>", updated)
        self.assertNotIn("old", updated)
        with self.assertRaises(ValueError):
            w.replace_block("<div>no markers</div>", "META", "x")

    def test_stamp_and_meta(self):
        stamp = dt.datetime(2026, 12, 23, 6, 5, 9, tzinfo=w.UTC)
        stamp_html = w.render_stamp(stamp)
        self.assertIn("Last updated", stamp_html)
        self.assertIn('datetime="2026-12-23T06:05:09Z"', stamp_html)
        self.assertIn("23 Dec 2026 · 06:05 UTC", stamp_html)
        self.assertIn("case files reviewed 22 Dec 2026", stamp_html)
        data = {
            "editorial_review": "2026-12-22",
            "peer_reviewed": [item()],
            "official": [item(id="o1", kind="official")],
            "source_status": [
                {"id": "a", "ok": True},
                {"id": "b", "ok": False},
            ],
        }
        meta_html = w.render_meta(data, stamp)
        self.assertIn("Peer-reviewed: 1 in 21 days", meta_html)
        self.assertIn("Official: 1 in 60 days", meta_html)
        self.assertIn("! 1 source check(s) failed this run", meta_html)


class RepositoryTests(unittest.TestCase):
    def test_index_has_all_watch_markers(self):
        document = (ROOT / "index.html").read_text(encoding="utf-8")
        for name in ("STAMP", "META", "RESEARCH", "OFFICIAL"):
            start = f"<!-- WATCH:{name}:START -->"
            end = f"<!-- WATCH:{name}:END -->"
            self.assertEqual(document.count(start), 1, f"{name}: start marker count")
            self.assertEqual(document.count(end), 1, f"{name}: end marker count")
        self.assertIn('id="last-updated"', document)
        self.assertIn('id="watch"', document)
        self.assertIn('id="watch-research"', document)
        self.assertIn('id="watch-official"', document)


if __name__ == "__main__":
    unittest.main(verbosity=2)
