# Changelog

## 2027-01-02 — Debate game v3: illustrated animated scenes

- Original illustrated cyan/magenta counsel and judge expression sets (pointing, thinking, hit, win/lose; neutral, thinking, ruling, verdict) plus courtroom art, optimised as embedded WebP. Full animated scenes: parallax backdrop, camera zoom/pan cuts per phase, objection/order cut-ins, speed lines, particles, flash and screen shake, card/result transitions. Mobile layout and reduced-motion support retained; ELI5 and academic casebook unchanged. Version 1.3.0.

## 2027-01-02 — Debate game v2: matched rebuttals

- Every claim now has one matched proof with written rebuttal, opponent counter and judge ruling; wrong cards explain the mismatch. Multi-stage rounds, streak bonus, Easy/Normal/Hard, optional sound (off by default), courtroom backdrop, expressive original SVG poses and judge gavel. ELI5 retained; academic casebook unchanged. Version 1.2.0.

## 2027-01-02 — Debate game in plain English

- Rewrote all minigame claims, proof cards and UI in short, everyday words for lay readers (e.g. “AI summaries can starve the websites that made the info”).
- Academic casebook unchanged. Version 1.1.1.

## 2027-01-02 — Courtroom debate minigame (M1)

- Added a playable select-your-own-choice courtroom debate above the casebook: pick For or Against, five rounds, evidence cards from all 18 case files, objection animation, credibility bars, win/lose/shared-ground endings, copy-result sharing.
- Original homage only: no third-party characters, names or assets. Academic casebook unchanged below.
- New `debate.css` / `debate.js` (tokens-only colours, no inline styles/scripts, reduced-motion support, mobile layout); build/test scripts syntax-check `debate.js`. Version 1.1.0.

## 2027-01-02 — Debate points incorporated

- For 08: talent-floor tools are not new; commissions sell provenance/status on top of the artefact.
- Against 04: training vs pirated acquisition vs near-identical output split; style unprotected; consent-asymmetry at industrial scale.
- Against 05: local externalities (water, grid, land, noise) as siting/compensation problems, distinct from global share.
- Fallacy filter: goalpost relay, appeal to popularity, bot accusation as exit, psychoanalysing the opponent.

## 2026-12-22 — Daily Evidence Watch

- Added an explicit **Last updated** cover stamp, driven by the daily watch sync, with the editorial review date shown separately.
- Added the **Evidence Watch** section and `data/evidence-watch.json`: recent peer-reviewed journal articles from Europe PMC (MEDLINE) and a curated OpenAlex journal list, plus official updates from FDA, FTC, NIST, U.S. Copyright Office, European Commission, UK DSIT, UK AI Security Institute, WHO and the Federal Register.
- Added `scripts/update_watch.py` (Python stdlib only) and `tests/test_update_watch.py` (15 offline tests).
- Added `.github/workflows/evidence-watch.yml`: daily at 06:00 UTC, manual dispatch, tests before commit; updates only marked watch blocks and the JSON feed, never the editorial case files.
- Updated CI to run the Python watcher tests alongside the Node site checks.
- Added a documented editorial-update procedure (`EDITORIAL_REVIEW` in the watcher script) and expanded README.

## 2026-12-22 — Initial release

- Published the single-page evidence review at `ai-for-and-against.thebooleanjulian.dev`.
- Added 18 evidence-graded case files: nine For, nine Against.
- Added overview, shared ground, fallacy filter, signposts, method and source library.
- Added dark/light themes, optional casebook filter, static 404, OG image, robots and sitemap.
- Added Cloudflare Workers static-assets config, security headers and CI tests.

Evidence reviewed to 2026-12-22.
