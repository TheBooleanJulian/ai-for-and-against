<div align="center">

# ai-for-and-against

**A research-backed casebook on AI and generative AI: the strongest honest arguments for and against, graded by evidence strength and paired with their limits.**

![Static site](https://img.shields.io/badge/-Static%20site-00E5FF?logo=html5&logoColor=05060D)
![Cloudflare Workers](https://img.shields.io/badge/-Cloudflare%20Workers-F38020?logo=cloudflare&logoColor=white)
![Dependencies](https://img.shields.io/badge/dependencies-none-FF2BD6)

<!-- tbj:badges:start · managed by thebooleanjulian-brand — edits inside are overwritten -->
[![License](https://img.shields.io/badge/license-AGPLv3%20%2F%20Commercial-00E5FF)](LICENSE)
[![thebooleanjulian.dev](https://img.shields.io/badge/by-thebooleanjulian.dev-05060D)](https://thebooleanjulian.dev)
<!-- tbj:badges:end -->

**Live:** https://ai-for-and-against.thebooleanjulian.dev

</div>

---

## What it does

AI, For and Against is a single-page evidence review for readers who want the strongest case on both sides without the hype or the doom. It publishes **nine arguments for** and **nine against** AI and generative AI. Each case file is steelmanned, states the primary evidence behind it, carries an evidence-strength grade, and ends with a plain account of what the evidence does **not** show.

The page also includes:

- **An explicit “Last updated” stamp on the cover**, plus a daily automated **Evidence Watch**.
- **Four numbers that frame the debate** on the landing screen, each with its scope.
- **A short version** of what the evidence supports.
- **A shared-ground section** listing five points both sides should concede.
- **A fallacy filter** that names nine common arguments left out of the casebook and explains what would count instead.
- **Signposts** describing the results that would change the page.
- **A method note and source library** so every empirical claim can be checked.

Evidence is current to **22 December 2026**. The page is dated, carries no ads, sponsors or first-party analytics, and accepts corrections through GitHub issues.

## Features

- **Balanced by construction**: nine numbered case files per side, each with at least two primary sources.
- **Last updated on the cover**: an explicit stamp driven by the daily watch sync, with the editorial review date kept separately.
- **Daily Evidence Watch**: an automated feed of recent peer-reviewed journal articles and official regulator/agency updates, refreshed every day at 06:00 UTC.
- **Editorial firewall**: the daily job only updates marked feed blocks and JSON; it never rewrites the 18 case files.
- **Evidence grades**: Strong, Moderate, Emerging or Contested, with definitions published on the page.
- **Limits on every card**: the caveats are part of the argument, not a footnote.
- **No fallacy arguments**: forecasts, anecdotes and motive attacks are excluded and explained.
- **Optional side filter**: both cases are visible by default; a filter narrows to For or Against.
- **Dark and light themes**: follows the OS preference first, remembers the reader's choice.
- **Accessible and fast**: semantic HTML, visible focus rings, skip link, reduced-motion support, no framework, no bundler, no third-party JavaScript.
- **Strict security headers**: Content-Security-Policy, nosniff, frame denial and a minimal permissions policy.
- **404 page**: served by Workers assets with the same shell and brand.

## Tech Stack

| Layer | Choice |
|---|---|
| Markup | Static HTML (`index.html`, `404.html`) |
| Styles | Plain CSS on Julian Unified UI tokens (`tokens.css`, `styles.css`) |
| Behaviour | Two small vanilla scripts (`theme.js`, `app.js`) |
| Hosting | Cloudflare Workers static assets, custom domain |
| Daily watch | GitHub Actions + Python 3.13 standard library (`scripts/update_watch.py`) |
| Build | None |
| Dependencies | None |
| Tests | Node's built-in test runner + Python `unittest` |

## Screenshots

![AI, For and Against cover: title, last-updated stamp and four numbers that frame the debate](docs/screenshots/cover.png)

![Casebook section: For and Against case files side by side, each with an evidence grade](docs/screenshots/casebook.png)

## Quick Start

No install or build step is needed.

```bash
git clone https://github.com/TheBooleanJulian/ai-for-and-against
cd ai-for-and-against

# Option 1: run the test suites
npm test                                  # Node 20+: structure and watch data checks
python tests/test_update_watch.py         # offline tests for the watcher

# Option 2: refresh the Evidence Watch locally (live network, no API keys)
python scripts/update_watch.py --dry-run  # fetch and print, write nothing
python scripts/update_watch.py            # update data/evidence-watch.json and marked blocks

# Option 3: preview locally
python -m http.server 8080
# open http://localhost:8080
```

To check the Cloudflare bundle without deploying:

```bash
npx wrangler deploy --dry-run --outdir .wrangler-dry
```

## Configuration

There are no environment variables or secrets.

| File | Purpose |
|---|---|
| `wrangler.jsonc` | Worker name, account, assets directory, 404 handling and custom domain |
| `_headers` | Security headers, including the Content-Security-Policy |
| `.assetsignore` | Keeps repo-only files out of the Workers static-assets upload |
| `theme.js` | Applies the stored or OS colour theme before first paint |
| `app.js` | Theme toggle, optional casebook filter, section highlighting |
| `scripts/update_watch.py` | Fetches, filters and renders the daily Evidence Watch; updates only `WATCH:*` marker blocks and the JSON feed |
| `data/evidence-watch.json` | Machine-readable watch feed, source statuses and last-checked timestamp |
| `.github/workflows/evidence-watch.yml` | Daily 06:00 UTC schedule and manual trigger; commits refreshed data to `main` |

The page loads Chakra Petch, IBM Plex Sans and JetBrains Mono from Google Fonts. If fonts fail to load, the system fallbacks in `tokens.css` apply. The strict CSP allows styles from `fonts.googleapis.com` and fonts from `fonts.gstatic.com` only. Cloudflare’s zone-level Web Analytics beacon is blocked by the CSP, so the page loads no third-party JavaScript; if host analytics is wanted later, add `https://static.cloudflareinsights.com` to `script-src` and update the privacy wording.

## Daily Evidence Watch

`.github/workflows/evidence-watch.yml` runs every day at **06:00 UTC (14:00 SGT)** and on manual dispatch. It uses Python’s standard library only, with no API keys or pip installs.

**What it scans**

- **Peer-reviewed research**
  - **Europe PMC** — MEDLINE-indexed records matching generative AI / LLM phrases in the title or abstract, from the last 21 days.
  - **OpenAlex** — journal articles from a curated list of 32 established venues spanning general science, medicine, economics, education, computing and environment, also from the last 21 days.
- **Official updates** — FDA, FTC, NIST, U.S. Copyright Office, European Commission (Digital Strategy), UK DSIT, UK AI Security Institute, WHO, and the U.S. Federal Register API. Official items from the last 60 days are included when the source or its summary mentions AI; title matches are preferred, and the selection takes one item per source first so no single agency fills the feed.

**What it updates**

Only four marked blocks in `index.html` and `data/evidence-watch.json`:

- `WATCH:STAMP` — the cover “Last updated” stamp (`22 Dec 2026 · 06:12 UTC`, plus “case files reviewed 22 Dec 2026”).
- `WATCH:META` — the sync time, counts, editorial review date and any failed source checks.
- `WATCH:RESEARCH` / `WATCH:OFFICIAL` — the two watch lists, with a `New` badge on items first seen since the previous run.

**What it never touches**

The 18 editorial case files, the shared-ground/fallacy/method prose and the source library. Those remain reviewed by hand. When you change the editorial case files, update `EDITORIAL_REVIEW` near the top of `scripts/update_watch.py` (and the matching visible review date in the footer/watch note).

**Behaviour on failure**

Each source is fetched with retries and handled independently. A failed source is recorded in `source_status` and shown as a note in the watch meta line; the others still update. If no source returns usable items, the script exits non-zero and leaves the previous feed and page untouched. The workflow runs the offline Python tests and the site tests before committing.

**Deploying daily commits**

The workflow commits refreshed data to `main`. For those commits to go live automatically, connect the repo in Cloudflare Workers Builds (blank build command, `npx wrangler deploy` as the deploy command). Without that connection, commits update GitHub but require a manual `npx wrangler deploy` to reach the site.

**Manual run**

```bash
python scripts/update_watch.py --dry-run  # fetch and print, write nothing
python scripts/update_watch.py            # update JSON and marked blocks in index.html
python tests/test_update_watch.py         # offline unit tests
```

## Project Structure

```text
.
├── index.html            # The casebook: overview, 18 case files, shared ground, fallacies, signposts, method, sources
├── 404.html              # Static not-found page
├── tokens.css            # Julian Unified UI colour, type, spacing and motion tokens
├── styles.css            # Layout and components; reads tokens only
├── theme.js              # Pre-paint theme selection
├── app.js                # Theme toggle, filter, nav highlighting
├── favicon.svg           # Brand mark
├── og-image.png          # 1200×630 social card
├── robots.txt            # Crawler policy and sitemap URL
├── sitemap.xml           # Single-page sitemap
├── _headers              # CSP and security headers
├── wrangler.jsonc        # Cloudflare Workers static-assets config
├── .assetsignore         # Upload exclusions
├── scripts/update_watch.py    # Daily Evidence Watch fetcher, selector and renderer (stdlib only)
├── data/evidence-watch.json   # Machine-readable watch feed and source status
├── docs/plans/           # Dated design and editorial plans
├── tests/site.test.js    # Structure, link, security, token and watch-data checks
├── tests/test_update_watch.py # Offline unit tests for the watcher
└── .github/workflows/    # CI + Daily Evidence Watch
```

## Deployment

Hosted on **Cloudflare Workers (static assets)** at `ai-for-and-against.thebooleanjulian.dev`.

- `wrangler.jsonc` serves the repository root and uses `.assetsignore` to exclude non-site files. `not_found_handling` is `404-page`.
- The custom domain is declared as a Workers custom domain; certificate and DNS are managed by Cloudflare.
- Deploy manually from `main` with `npx wrangler deploy`.
- For push-to-deploy, connect the repository in the Cloudflare dashboard under Workers Builds with a blank build command (or `npm run build`) and `npx wrangler deploy` as the deploy command. `wrangler.jsonc` runs a no-op `npm run build` syntax check on every deploy, so either build-command setting works. This is also what makes the daily watch commits go live without a manual deploy.
- Rollback: remove the `routes` entry in `wrangler.jsonc` and redeploy, or roll back to a previous Worker version in the Cloudflare dashboard.

## Editorial method

- **Scope.** Generative AI (LLMs, coding assistants, image, audio and video generators) and enabling AI infrastructure. Studies about predictive AI are labelled where used.
- **Evidence hierarchy.** Peer-reviewed research, clearly labelled working papers and preprints, official datasets, regulator reports and court records first. Vendor and industry research is labelled as a claim, not a neutral measurement. Forecasts are labelled.
- **No false balance.** “Both sides” means both cases get their strongest evidence; it does not mean every claim is equally supported. Cards are arguments, not votes.
- **Limits are mandatory.** Each case file has a limits block and an evidence grade. Null and negative results are included.
- **Dated.** A full review date appears on the page; material corrections are recorded in [CHANGELOG.md](CHANGELOG.md).
- **Corrections.** Open an issue at https://github.com/TheBooleanJulian/ai-for-and-against/issues with the claim, the problem and a primary source.

## Status & Roadmap

- **Status:** live, December 2026. Editorial evidence reviewed to 22 December 2026; the Evidence Watch refreshes daily at 06:00 UTC.
- **Next editorial review:** when a signpost moves—new labour-market data, appellate copyright rulings, major replications, or a material energy/regulation update.
- **Watch backlog:** consider adding more regional regulators (e.g. Singapore IMDA/PDPC, Canada, Japan) if reliable feeds exist; keep the editorial case files hand-curated.
- **Possible additions:** a printable one-page summary; per-card permanent links already exist via `#for-01` … `#against-09`.

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

<!-- tbj:license:start · managed by thebooleanjulian-brand — edits inside are overwritten -->
## License

This project is dual licensed.

- **Community Edition** — [GNU Affero General Public License v3 (AGPLv3)](LICENSE). Free to use, modify, and self-host. If you distribute a modified version or run it as a network service, you must make the corresponding source available.
- **Commercial License** — for organisations that want to embed, modify, or distribute this software without AGPLv3's obligations. See [COMMERCIAL-LICENSE.md](COMMERCIAL-LICENSE.md).
<!-- tbj:license:end -->

<!-- tbj:footer:start · managed by thebooleanjulian-brand — edits inside are overwritten -->
---

<div align="center">
<sub>Built by <a href="https://github.com/TheBooleanJulian">@TheBooleanJulian</a> · <a href="https://thebooleanjulian.dev">thebooleanjulian.dev</a></sub>
</div>
<!-- tbj:footer:end -->
