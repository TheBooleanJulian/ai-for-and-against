<div align="center">

# ai-for-and-against

**A research-backed casebook on AI and generative AI: the strongest honest arguments for and against, graded by evidence strength and paired with their limits.**

![Static site](https://img.shields.io/badge/-Static%20site-00E5FF?logo=html5&logoColor=05060D)
![Cloudflare Workers](https://img.shields.io/badge/-Cloudflare%20Workers-F38020?logo=cloudflare&logoColor=white)
![Dependencies](https://img.shields.io/badge/dependencies-none-FF2BD6)
![License](https://img.shields.io/badge/license-AGPLv3%20%2B%20Commercial-00E5FF)

**Live:** https://ai-for-and-against.thebooleanjulian.dev

</div>

---

## What it does

AI, For and Against is a single-page evidence review for readers who want the strongest case on both sides without the hype or the doom. It publishes **nine arguments for** and **nine against** AI and generative AI. Each case file is steelmanned, states the primary evidence behind it, carries an evidence-strength grade, and ends with a plain account of what the evidence does **not** show.

The page also includes:

- **Four numbers that frame the debate** on the landing screen, each with its scope.
- **A short version** of what the evidence supports.
- **A shared-ground section** listing five points both sides should concede.
- **A fallacy filter** that names nine common arguments left out of the casebook and explains what would count instead.
- **Signposts** describing the results that would change the page.
- **A method note and source library** so every empirical claim can be checked.

Evidence is current to **22 December 2026**. The page is dated, carries no ads, sponsors or first-party analytics, and accepts corrections through GitHub issues.

## Features

- **Balanced by construction**: nine numbered case files per side, each with at least two primary sources.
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
| Build | None |
| Dependencies | None |
| Tests | Node's built-in test runner (`node --test`) |

## Screenshots

Open the [live site](https://ai-for-and-against.thebooleanjulian.dev) or run it locally. There are no screenshots checked in; the page is the artefact.

## Quick Start

No install or build step is needed.

```bash
git clone https://github.com/TheBooleanJulian/ai-for-and-against
cd ai-for-and-against

# Option 1: run the test suite (Node 20+)
npm test

# Option 2: preview locally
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

The page loads Chakra Petch, IBM Plex Sans and JetBrains Mono from Google Fonts. If fonts fail to load, the system fallbacks in `tokens.css` apply. The strict CSP allows styles from `fonts.googleapis.com` and fonts from `fonts.gstatic.com` only. Cloudflare’s zone-level Web Analytics beacon is blocked by the CSP, so the page loads no third-party JavaScript; if host analytics is wanted later, add `https://static.cloudflareinsights.com` to `script-src` and update the privacy wording.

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
├── docs/plans/           # Dated design and editorial plan
├── tests/site.test.js    # Structure, link, security and token checks
└── .github/workflows/    # CI
```

## Deployment

Hosted on **Cloudflare Workers (static assets)** at `ai-for-and-against.thebooleanjulian.dev`.

- `wrangler.jsonc` serves the repository root and uses `.assetsignore` to exclude non-site files. `not_found_handling` is `404-page`.
- The custom domain is declared as a Workers custom domain; certificate and DNS are managed by Cloudflare.
- Deploy manually from `main` with `npx wrangler deploy`.
- For push-to-deploy, connect the repository in the Cloudflare dashboard under Workers Builds with a blank build command and `npx wrangler deploy` as the deploy command.
- Rollback: remove the `routes` entry in `wrangler.jsonc` and redeploy, or roll back to a previous Worker version in the Cloudflare dashboard.

## Editorial method

- **Scope.** Generative AI (LLMs, coding assistants, image, audio and video generators) and enabling AI infrastructure. Studies about predictive AI are labelled where used.
- **Evidence hierarchy.** Peer-reviewed research, clearly labelled working papers and preprints, official datasets, regulator reports and court records first. Vendor and industry research is labelled as a claim, not a neutral measurement. Forecasts are labelled.
- **No false balance.** “Both sides” means both cases get their strongest evidence; it does not mean every claim is equally supported. Cards are arguments, not votes.
- **Limits are mandatory.** Each case file has a limits block and an evidence grade. Null and negative results are included.
- **Dated.** A full review date appears on the page; material corrections are recorded in [CHANGELOG.md](CHANGELOG.md).
- **Corrections.** Open an issue at https://github.com/TheBooleanJulian/ai-for-and-against/issues with the claim, the problem and a primary source.

## Status & Roadmap

- **Status:** initial release, December 2026. Evidence reviewed to 22 December 2026.
- **Next review:** when a signpost moves—new labour-market data, appellate copyright rulings, major replications, or a material energy/regulation update.
- **Possible additions:** a printable one-page summary; per-card permanent links already exist via `#for-01` … `#against-09`.

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

## License

Dual licensed under the [GNU Affero General Public License v3](LICENSE) and a [commercial licence](COMMERCIAL-LICENSE.md). The AGPLv3 option remains available to everyone.

---

Built by [TheBooleanJulian](https://github.com/TheBooleanJulian) · [thebooleanjulian.dev](https://thebooleanjulian.dev)
