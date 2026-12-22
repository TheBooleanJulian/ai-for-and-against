import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(join(root, file), "utf8");
const html = read("index.html");
const notFound = read("404.html");
const styles = read("styles.css");
const tokens = read("tokens.css");
const app = read("app.js");
const theme = read("theme.js");

const ORIGIN = "https://ai-for-and-against.thebooleanjulian.dev";
const watch = JSON.parse(read("data/evidence-watch.json"));

function cardBlocks(source) {
  const starts = [...source.matchAll(/<article class="card" id="(for|against)-(\d{2})">/g)];
  return starts.map((match, index) => {
    const end = index + 1 < starts.length ? starts[index + 1].index : source.indexOf("</div>\n          </div>", match.index);
    return { id: `${match[1]}-${match[2]}`, side: match[1], number: Number(match[2]), body: source.slice(match.index, end) };
  });
}

test("the site has 18 case files, nine on each side, numbered 01 to 09", () => {
  const cards = cardBlocks(html);
  assert.equal(cards.length, 18);
  for (const side of ["for", "against"]) {
    const numbers = cards.filter((card) => card.side === side).map((card) => card.number);
    assert.deepEqual(numbers, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  }
});

test("every case file has a title, evidence, limits, a valid grade and at least two sources", () => {
  const grades = new Set([
    "Strong evidence",
    "Moderate evidence",
    "Emerging evidence",
    "Contested"
  ]);
  for (const card of cardBlocks(html)) {
    assert.match(card.body, /<h3 class="card__title">.+?<\/h3>/s, `${card.id}: title missing`);
    assert.ok((card.body.match(/<li>/g) || []).length >= 2, `${card.id}: fewer than two evidence points`);
    assert.match(card.body, /<p class="card__label">Limits and what it doesn’t show<\/p>\s*<p class="card__limits">.+?<\/p>/s, `${card.id}: limits missing`);
    const grade = card.body.match(/class="badge[^"]*">([^<]+)<\/span>/);
    assert.ok(grade, `${card.id}: grade missing`);
    assert.ok(grades.has(grade[1]), `${card.id}: unknown grade ${grade[1]}`);
    const sourceLinks = card.body.match(/<a class="chip" href="https:\/\/[^"]+" target="_blank" rel="noopener noreferrer">/g) || [];
    assert.ok(sourceLinks.length >= 2, `${card.id}: fewer than two source chips`);
  }
});

test("all internal anchors resolve to an element on the page", () => {
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]));
  const targets = [...html.matchAll(/href="#([^"]+)"/g)].map((match) => match[1]);
  assert.ok(targets.length > 40, "expected many internal links");
  for (const target of targets) {
    assert.ok(ids.has(target), `missing anchor target #${target}`);
  }
});

test("every external link is HTTPS and opens safely", () => {
  const links = [...html.matchAll(/<a\b[^>]*href="(https?:\/\/[^"]+)"[^>]*>/g)].map((match) => match[0]);
  assert.ok(links.length > 60, "expected a well-populated source list");
  for (const link of links) {
    assert.match(link, /href="https:\/\//, `non-HTTPS link: ${link}`);
    assert.match(link, /target="_blank"/, `missing target=_blank: ${link}`);
    assert.match(link, /rel="noopener noreferrer"/, `missing rel: ${link}`);
  }
  assert.doesNotMatch(html, /href="http:\/\//);
});

test("pages avoid inline scripts and inline styles so the CSP can stay strict", () => {
  for (const [name, source] of [["index.html", html], ["404.html", notFound]]) {
    assert.doesNotMatch(source, /<script(?![^>]*\bsrc=)[^>]*>/i, `${name}: inline script`);
    assert.doesNotMatch(source, /\sstyle="/i, `${name}: inline style attribute`);
    assert.doesNotMatch(source, /\son[a-z]+="/i, `${name}: inline event handler`);
  }
});

test("referenced local assets exist", () => {
  const assets = [
    "theme.js", "app.js", "tokens.css", "styles.css", "favicon.svg",
    "og-image.png", "robots.txt", "sitemap.xml", "404.html", "_headers",
    "data/evidence-watch.json"
  ];
  for (const asset of assets) assert.ok(existsSync(join(root, asset)), `missing ${asset}`);
  for (const asset of ["theme.js", "app.js", "tokens.css", "styles.css", "favicon.svg"]) {
    assert.ok(html.includes(`/${asset}`), `index.html does not reference /${asset}`);
  }
});

test("HTML container tags are balanced", () => {
  for (const [name, source] of [["index.html", html], ["404.html", notFound]]) {
    for (const tag of ["div", "section", "article", "aside", "header", "footer", "main", "nav", "ul", "ol", "li", "p", "h1", "h2", "h3", "dl", "table", "thead", "tbody", "tr", "th", "td"]) {
      const open = (source.match(new RegExp(`<${tag}\\b`, "g")) || []).length;
      const close = (source.match(new RegExp(`</${tag}>`, "g")) || []).length;
      assert.equal(open, close, `${name}: unbalanced <${tag}> (${open} open, ${close} close)`);
    }
  }
});

test("styles use only design tokens, never raw colours", () => {
  assert.doesNotMatch(styles, /#[0-9a-f]{3,8}\b/i, "styles.css contains a hex colour");
  assert.doesNotMatch(styles, /\brgba?\(/i, "styles.css contains an rgb() colour");
  assert.doesNotMatch(styles, /\bhsla?\(/i, "styles.css contains an hsl() colour");
  assert.doesNotMatch(styles, /\b(oklch|lab|lch)\(/i, "styles.css contains an unapproved colour function");

  const allowed = new Set([
    "#05060d", "#0b0e1a", "#121629", "#1a2040", "#6370b6", "#e8ecff",
    "#9ca5d4", "#8089bd", "#262d52", "#00e5ff", "#ff2bd6", "#19e6ff", "#ff6be2",
    "#02101a", "#2de2a6", "#ffc233", "#ff6482", "#f3f5ff", "#ffffff",
    "#eaeefc", "#dde3f9", "#cdd4f0", "#6c76a8", "#0b1030", "#414a78",
    "#5a6391", "#00c8e8", "#f01fc8", "#00657d", "#a8008a", "#00704f",
    "#7f5400", "#c4003a"
  ]);
  const used = new Set([...tokens.matchAll(/#[0-9a-f]{6}\b/gi)].map((match) => match[0].toLowerCase()));
  for (const colour of used) assert.ok(allowed.has(colour), `tokens.css has an unapproved colour ${colour}`);
  assert.equal(used.size, allowed.size, "tokens.css is missing an approved palette value");
});

test("wrangler config serves the repo root as static assets on the custom domain", () => {
  const raw = read("wrangler.jsonc").replace(/^\s*\/\/.*$/gm, "");
  const config = JSON.parse(raw);
  assert.equal(config.name, "ai-for-and-against");
  assert.equal(config.account_id, "c580c4403524273d1bece674117472dd");
  assert.equal(config.assets.directory, ".");
  assert.equal(config.assets.not_found_handling, "404-page");
  assert.deepEqual(config.build, { command: "npm run build" });
  assert.deepEqual(config.routes, [{ pattern: "ai-for-and-against.thebooleanjulian.dev", custom_domain: true }]);
  const ignoreLines = read(".assetsignore").split(/\r?\n/);
  for (const excluded of [".git", ".github", "README.md", "LICENSE", "wrangler.jsonc", "tests", "docs", "scripts"]) {
    assert.ok(ignoreLines.includes(excluded), `.assetsignore should exclude ${excluded}`);
  }
  for (const included of ["index.html", "styles.css", "app.js", "og-image.png", "404.html", "_headers", "favicon.svg", "data"]) {
    assert.ok(!ignoreLines.includes(included), `.assetsignore must not exclude ${included}`);
  }
});

test("metadata, sitemap and robots agree on the live URL", () => {
  assert.match(html, /<link rel="canonical" href="https:\/\/ai-for-and-against\.thebooleanjulian\.dev\/">/);
  assert.match(html, new RegExp(`<meta property="og:url" content="${ORIGIN}/">`));
  assert.match(html, new RegExp(`<meta property="og:image" content="${ORIGIN}/og-image.png">`));
  assert.match(read("sitemap.xml"), new RegExp(`<loc>${ORIGIN}/</loc>`));
  assert.match(read("sitemap.xml"), /<lastmod>2026-12-22<\/lastmod>/);
  assert.match(read("robots.txt"), new RegExp(`Sitemap: ${ORIGIN}/sitemap.xml`));
  const headers = read("_headers");
  assert.match(headers, /Content-Security-Policy: default-src 'self';/);
  assert.match(headers, /script-src 'self';/);
  assert.match(headers, /frame-ancestors 'none'/);
});

test("scripts are syntactically valid and the 404 page reuses the shell", () => {
  assert.ok(theme.includes("afa-theme"));
  assert.ok(app.includes("casebook-bar"));
  assert.ok(notFound.includes('id="theme-toggle"'));
  assert.ok(notFound.includes("/tokens.css"));
  assert.ok(notFound.includes("/styles.css"));
  assert.ok(notFound.includes('name="robots" content="noindex"'));
});

test("the cover has an explicit Last updated stamp and all watch markers exist once", () => {
  assert.match(html, /<div class="cover-stamp" id="last-updated"[^>]*>/);
  assert.match(html, /<span class="cover-stamp__label">Last updated<\/span>/);
  assert.match(html, /case files reviewed 22 Dec 2026/);
  for (const marker of ["STAMP", "META", "RESEARCH", "OFFICIAL"]) {
    const start = `<!-- WATCH:${marker}:START -->`;
    const end = `<!-- WATCH:${marker}:END -->`;
    assert.equal(html.split(start).length - 1, 1, `${marker}: one start marker`);
    assert.equal(html.split(end).length - 1, 1, `${marker}: one end marker`);
  }
  for (const id of ["watch", "watch-meta", "watch-research", "watch-official", "watch-method"]) {
    assert.match(html, new RegExp(`id="${id}"`), `missing #${id}`);
  }
  assert.match(html, /href="\/data\/evidence-watch\.json"/);
});

test("the watch feed is valid and its items match what is rendered", () => {
  assert.equal(watch.schema, 1);
  assert.equal(watch.editorial_review, "2026-12-22");
  assert.match(watch.last_checked_utc, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
  assert.ok(watch.windows.peer_reviewed_days > 0 && watch.windows.official_days > 0);
  assert.ok(Array.isArray(watch.source_status) && watch.source_status.length >= 8);
  for (const status of watch.source_status) {
    assert.equal(typeof status.ok, "boolean");
    assert.equal(typeof status.selected, "number");
    if (!status.ok) assert.ok(status.error, `${status.id}: failed source needs an error`);
  }
  const checkedDate = new Date(watch.last_checked_utc);
  assert.ok(!Number.isNaN(checkedDate.getTime()));
  assert.ok(Array.isArray(watch.peer_reviewed) && watch.peer_reviewed.length >= 4, "expected peer-reviewed items");
  assert.ok(Array.isArray(watch.official) && watch.official.length >= 2, "expected official items");
  for (const [kind, items] of [["peer_reviewed", watch.peer_reviewed], ["official", watch.official]]) {
    for (const item of items) {
      assert.equal(item.kind, kind);
      assert.ok(item.id && item.title && item.source && item.date && item.first_seen_utc);
      assert.match(item.url, /^https:\/\//, `${item.id}: URL must be HTTPS`);
      assert.ok(!Number.isNaN(new Date(item.date).getTime()), `${item.id}: bad date`);
      assert.ok(new Date(item.date) <= checkedDate, `${item.id}: item date is in the future`);
    }
  }
  const peerSources = new Set(watch.peer_reviewed.map((item) => item.source));
  assert.ok(peerSources.size >= 1, "expected at least one research index");
  for (const source of peerSources) {
    assert.ok(["Europe PMC", "OpenAlex"].includes(source), `unexpected research source ${source}`);
  }
  const okResearch = watch.source_status.filter((status) => status.kind === "peer_reviewed" && status.ok);
  assert.ok(okResearch.length >= 1, "at least one peer-reviewed source must have succeeded");
  const renderedList = (id) => {
    const start = html.indexOf(`id="${id}"`);
    const end = html.indexOf("</ol>", start);
    return html.slice(start, end);
  };
  assert.equal((renderedList("watch-research").match(/<li class="watch-item">/g) || []).length, watch.peer_reviewed.length);
  assert.equal((renderedList("watch-official").match(/<li class="watch-item">/g) || []).length, watch.official.length);
  assert.ok((renderedList("watch-research").match(/rel="noopener noreferrer"/g) || []).length >= watch.peer_reviewed.length);
  assert.ok(renderedList("watch-research").includes(watch.peer_reviewed[0].date));
});

test("the page is substantive and contains no placeholders or obvious secrets", () => {
  const text = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const words = text.trim().split(" ").length;
  assert.ok(words > 5000, `expected a full casebook, found only ${words} words`);
  for (const source of [html, styles, app, theme, read("README.md")]) {
    assert.doesNotMatch(source, /\b(TODO|TBD|FIXME|lorem ipsum|\[insert|PLACEHOLDER)\b/i);
    assert.doesNotMatch(source, /(ghp_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----)/);
  }
});
