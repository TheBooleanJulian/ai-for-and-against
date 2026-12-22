# Initial site plan — AI, For and Against

Date: 2026-12-22
Repo: `TheBooleanJulian/ai-for-and-against`
Host: `https://ai-for-and-against.thebooleanjulian.dev`

## Goal

Build a public, research-backed site discussing AI and generative AI with both sides represented well, factually grounded, and free of fallacy arguments.

## Decisions

- **Static Workers assets, no build step.** The site is `index.html`, `404.html`, two CSS files, two small JS files and image assets. `wrangler.jsonc` serves the repo root with `.assetsignore`; no Worker script, no framework, no bundler, no runtime dependencies.
- **Single long-form page with stable anchors.** Each case file has a permanent anchor (`#for-01` … `#for-09`, `#against-01` … `#against-09`). Content works without JavaScript.
- **Balanced structure.** Nine For case files and nine Against case files, each with an evidence grade, at least two primary source links, and a mandatory limits block. A shared-ground section, fallacy filter and signpost section carry claims that do not fit either side cleanly.
- **Evidence grades.** Strong / Moderate / Emerging / Contested, defined on the page. Grades describe the evidence, not whether we like the conclusion.
- **No false balance.** Where evidence is one-sided (e.g. legal-research hallucination rates, structured-task gains) we say so; forecasts, anecdotes, motive attacks and slippery slopes are excluded from the case files and explained in the fallacy filter.
- **Editorial independence.** No ads, sponsors or first-party analytics. Corrections via GitHub issues.
- **Design.** Julian Unified UI tokens, dark default with light mode, Chakra Petch + IBM Plex Sans + JetBrains Mono, cyan primary accent, magenta restricted to the Against side label, hero bracket and brand mark, signal gradient only on the brand mark, hero hairline, active filter underline and bracket accents.
- **Security.** Static output with a strict CSP (`script-src 'self'`, no inline scripts/styles), nosniff, frame denial, referrer policy and minimal permissions policy.
- **Workflow.** Bootstrap `dev` from the empty repo, build on `feature/initial-site`, PR to `dev`, then promote `dev` to `main`; register the repo in `tbj-brand/repos.toml` in the same piece of work.

## Content map

| Section | Purpose |
|---|---|
| Hero + snapshot | Frame the question with four scoped numbers |
| Overview | Four findings that survive contact with the research |
| Casebook | 9 For + 9 Against case files, optional filter |
| Shared ground | Five concessions both sides should make |
| Fallacy filter | Nine excluded arguments and what would count instead |
| Signposts | Results that would trigger a rewrite |
| Method | Scope, source hierarchy, grades, corrections |
| Sources | Full library grouped by type |

## For case files

1. Well-scoped productivity gains (Noy & Zhang; Brynjolfsson et al.; Cui et al.; Dell'Acqua et al.; METR counter-evidence)
2. Raising the floor for less-experienced workers
3. Fast adoption, falling compute costs and consumer value (AI Index 2026)
4. Structured tutoring (Kestin et al.)
5. Clinical documentation burden (Lukac et al.; AI Index 2026)
6. Protein and drug design (RFdiffusion; antibodies; rentosertib)
7. Access to expertise and translation (legal aid field study; Google Translate)
8. Individual creativity (Doshi & Hauser)
9. Open-weight competition (AI Index 2026)

## Against case files

1. Hallucination and reliability (Magesh et al.; AI Index 2026)
2. Overreliance, learning and critical thinking (Bastani et al.; Shen & Tamkin; Lee et al.)
3. Entry-level labour market (Stanford Digital Economy Lab 2026; AI Index 2026; EIG critique)
4. Copyright, consent and creative labour (Bartz/AP; Authors Guild; Kadrey; Third Circuit; Getty; GEMA; Hui et al.)
5. Energy, water and emissions (IEA 2025; AI Index 2026)
6. Concentration and the digital divide (AI Index 2026; IEA 2025)
7. Information ecosystem and homogenisation (Pew 2025; Tow Center; Doshi & Hauser; Reuters Institute 2026)
8. Cyber and fraud misuse, with RAND on biological risk (Anthropic; Ars Technica; FBI IC3 2026; RAND 2024)
9. Bias, privacy, minors and companionship (AlDahoul et al.; Cisco; Common Sense Media; APA; FTC; Aalto University; AI Index 2026)

## Deployment

- Account: accurova Cloudflare account `c580c4403524273d1bece674117472dd`.
- Domain: `ai-for-and-against.thebooleanjulian.dev` as a Workers custom domain (`routes[].custom_domain: true`).
- First deploy manually with `npx wrangler deploy` from `main`; connect Workers Builds in the Cloudflare dashboard for push-to-deploy.
- Rollback: remove the route and redeploy, or roll back a Worker version in the dashboard.

## Acceptance checks

- `npm test` passes: 18 cards, 9/9 balance, anchors resolve, external links HTTPS + safe rel, no inline scripts/styles, tokens-only colours, metadata consistency, no placeholders/secrets.
- `npx wrangler deploy --dry-run` succeeds.
- Live host returns 200 with expected title, headers and custom domain certificate.
- `/404.html` and an unknown path return the branded 404.
- Light and dark themes, filters and mobile layout checked in a browser.
- `tbj-brand` registry updated on `dev`.
