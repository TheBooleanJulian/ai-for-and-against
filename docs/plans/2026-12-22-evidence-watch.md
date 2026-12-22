# Daily Evidence Watch plan

Date: 2026-12-22
Repo: `TheBooleanJulian/ai-for-and-against`
Live: `https://ai-for-and-against.thebooleanjulian.dev`

## Goal

Add a clear “Last updated” stamp to the cover and a maintainable daily update pipeline that scans authoritative sites and peer-reviewed research globally, without letting automation rewrite the editorial case files.

## Decisions

- **Two dates, clearly separated.**
  - **Last updated** (cover): the timestamp of the latest daily Evidence Watch sync, rendered by the watcher.
  - **Editorial review date**: when the 18 case files were last reviewed by hand (`EDITORIAL_REVIEW` in `scripts/update_watch.py`; shown in the cover stamp note, watch meta, watch foot and footer).
- **Automated feed, not automated editing.** The watcher only replaces four `WATCH:*` marker blocks in `index.html` and rewrites `data/evidence-watch.json`. The case files, shared ground, fallacy filter, signposts, method and source library are untouched. This preserves the site's factual standard and avoids silently publishing unreviewed claims.
- **Static-first rendering.** Items are baked into `index.html` by the script; the page needs no client-side fetch, no CSP change and works without JavaScript. `data/evidence-watch.json` is published as a machine-readable mirror.
- **Stdlib-only Python.** No pip dependencies, no API keys, no new services: `urllib`, `xml.etree.ElementTree`, `json`, `html`, `datetime`.
- **Authoritative source mix.**
  - Peer-reviewed research: **Europe PMC** (MEDLINE-indexed; title/abstract phrase search; 21-day window) and **OpenAlex** restricted to a curated list of 32 established peer-reviewed journals across science, medicine, economics, education, computing and environment (21-day window).
  - Official updates: **Federal Register API**, plus RSS/Atom feeds from **FDA, FTC, NIST, U.S. Copyright Office, European Commission (Digital Strategy), UK DSIT, UK AI Security Institute and WHO** (60-day window). Title matches are ranked above abstract/body-only matches; the selector takes one item per source first so no agency fills the feed.
- **Relevance filters.** Generative-AI/LLM phrase patterns for research. AI-related terms for official items; WHO uses a stricter pattern without bare “AI” so avian influenza (“AI”) items do not leak in.
- **Deduplication and “New” badges.** Research items dedupe by DOI then normalised title; stale/duplicate OpenAlex copies of a Europe PMC record are dropped. Official items dedupe by normalised title. `first_seen_utc` is preserved across runs; items first seen since the previous run get a `New` badge.
- **Failure handling.** Every source is fetched with retries and isolated in `try/except`. Partial failures are recorded in `source_status` and surfaced in the watch meta line. If no source yields usable items, the script exits non-zero and leaves the previous files untouched.
- **Schedule.** `.github/workflows/evidence-watch.yml`: `0 6 * * *` (06:00 UTC = 14:00 SGT), `workflow_dispatch`, and a push trigger on script/workflow changes to exercise the first merge. It runs offline Python tests and Node site tests before committing.
- **Git safety.** Mirrors the `miku-figures` daily job: bot commit with UTC timestamp, then up to three `git pull --rebase -X theirs origin main` + push attempts so a concurrent human merge does not fail the daily refresh.
- **Deployment dependency.** The daily commit lands on `main`. Workers Builds must be connected in the Cloudflare dashboard for it to deploy without a manual step; until then, `npx wrangler deploy` from `main` is required after commits.

## Source list

Research indexes:

- Europe PMC REST API: `https://www.ebi.ac.uk/europepmc/webservices/rest/search`
- OpenAlex works API: `https://api.openalex.org/works` (curated ISSN list; see `CURATED_ISSNS` in the script)

Official sources:

- FDA press releases RSS
- FTC press releases RSS
- NIST news RSS
- U.S. Copyright Office NewsNet RSS
- European Commission Digital Strategy RSS
- UK DSIT Atom (GOV.UK)
- UK AI Security Institute Atom (GOV.UK)
- WHO news RSS (strict AI matching)
- Federal Register API

## Page markers

`index.html` contains exactly one of each:

- `<!-- WATCH:STAMP:START --> … <!-- WATCH:STAMP:END -->` (cover stamp)
- `<!-- WATCH:META:START --> … <!-- WATCH:META:END -->` (watch meta bar)
- `<!-- WATCH:RESEARCH:START --> … <!-- WATCH:RESEARCH:END -->` (peer-reviewed list)
- `<!-- WATCH:OFFICIAL:START --> … <!-- WATCH:OFFICIAL:END -->` (official-updates list)

The watcher refuses to write if any marker is missing or duplicated.

## Acceptance checks

- `python tests/test_update_watch.py` — 15 offline tests pass (feed parsing, date/text helpers, relevance, selection, escaping, marker replacement, stamp/meta rendering, marker presence).
- `python scripts/update_watch.py --dry-run` succeeds with live sources and prints counts.
- `npm test` — 14 site tests pass, including watch JSON validity, 9/9 casebook balance, anchors, CSP-safe markup, token-only colours and asset exclusion.
- Browser checks: cover stamp visible on desktop and mobile, watch section renders both columns, themes and filters still work, no overflow or console errors beyond the known blocked Cloudflare beacon / 404 document.
- GitHub Actions `Daily Evidence Watch` runs on push after merge, commits refreshed data, and passes CI on the resulting commit.
- Live host serves the new cover stamp and watch section after deployment.
- `tbj-brand` needs no change; repo is already registered.
