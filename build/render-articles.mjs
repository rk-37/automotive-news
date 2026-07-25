import { readdir, readFile, mkdir, writeFile, rm } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const contentDir = resolve(root, "content");
const outDir = resolve(root, "article");

const SITE = "UK Motors Post";
const ORIGIN = "https://the-motor-ledger.ricus-klotins.chatgpt.site";
const ISSUE = "Vol. I · No. 01";
const ISSUE_DATE = "2026-07-25";
const ISSUE_DATE_LONG = "Saturday · 25 July 2026";

/* ------------------------------------------------------------------ helpers */

const esc = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const attr = esc;

const slugify = (value) =>
  String(value ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function longDate(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? ""));
  if (!match) return String(iso ?? "");
  const [, year, month, day] = match;
  return `${Number(day)} ${MONTHS[Number(month) - 1]} ${year}`;
}

function sourceDate(value) {
  const raw = String(value ?? "");
  const full = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (full) return longDate(raw);
  const month = /^(\d{4})-(\d{2})$/.exec(raw);
  if (month) return `${MONTHS[Number(month[2]) - 1]} ${month[1]}`;
  return raw;
}

function hostOf(url) {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/* ------------------------------------------------------------- body blocks */

function renderBars(block) {
  const series = Array.isArray(block.series) ? block.series : [];
  const max = series.reduce((peak, item) => Math.max(peak, Number(item.value) || 0), 0) || 1;

  const rows = series
    .map((item) => {
      const value = Number(item.value) || 0;
      const width = Math.max((value / max) * 100, 1.5);
      const display = item.display ?? String(item.value ?? "");
      return `          <div class="bar-row${item.highlight ? " is-highlight" : ""}">
            <span class="bar-label">${esc(item.label)}</span>
            <span class="bar-track" title="${attr(item.label)}: ${attr(display)}">
              <span class="bar-fill" style="--bar-width: ${width.toFixed(2)}%"></span>
            </span>
            <span class="bar-value">${esc(display)}</span>
          </div>`;
    })
    .join("\n");

  return `        <div class="bar-chart">
${rows}
        </div>`;
}

function renderTable(block) {
  const columns = Array.isArray(block.columns) ? block.columns : [];
  const rows = Array.isArray(block.rows) ? block.rows : [];

  const head = columns.map((column) => `<th scope="col">${esc(column)}</th>`).join("");
  const body = rows
    .map((row) => {
      const cells = row
        .map((cell, index) =>
          index === 0
            ? `<th scope="row">${esc(cell)}</th>`
            : `<td>${esc(cell)}</td>`,
        )
        .join("");
      return `            <tr>${cells}</tr>`;
    })
    .join("\n");

  return `        <div class="data-table-scroll">
          <table class="data-table">
            <thead><tr>${head}</tr></thead>
            <tbody>
${body}
            </tbody>
          </table>
        </div>`;
}

function renderFigureShell(block, inner) {
  const head = [];
  if (block.title) head.push(`          <p class="data-figure-title">${esc(block.title)}</p>`);
  if (block.subtitle) head.push(`          <p class="data-figure-sub">${esc(block.subtitle)}</p>`);

  const foot = [];
  if (block.note) foot.push(`        <p class="data-figure-note">${esc(block.note)}</p>`);
  if (block.source)
    foot.push(`        <p class="data-figure-source">Source: ${esc(block.source)}</p>`);

  return `      <figure class="data-figure">
${head.length ? `        <figcaption class="data-figure-head">\n${head.join("\n")}\n        </figcaption>\n` : ""}${inner}
${foot.join("\n")}
      </figure>`;
}

function renderBlock(block, article) {
  switch (block.type) {
    case "dropcapPara":
      return `      <p class="article-para article-para--lead"><span class="drop-cap">${esc(
        String(block.text).charAt(0),
      )}</span>${esc(String(block.text).slice(1))}</p>`;

    case "para":
      return `      <p class="article-para">${esc(block.text)}</p>`;

    case "subhead": {
      const id = slugify(block.text);
      return `      <h2 class="article-subhead" id="${attr(id)}">${esc(block.text)}</h2>`;
    }

    case "pullquote":
      return `      <aside class="article-pullquote">
        <p>${esc(block.text)}</p>
        ${block.attribution ? `<cite>— ${esc(block.attribution)}</cite>` : ""}
      </aside>`;

    case "quote": {
      const source = article.sources?.[block.sourceIndex];
      const cited = source
        ? ` <a class="quote-source" href="${attr(source.url)}" target="_blank" rel="noopener noreferrer">${esc(
            source.publisher,
          )}<span aria-hidden="true">↗</span></a>`
        : "";
      return `      <blockquote class="article-quote">
        <p>${esc(block.text)}</p>
        <footer><cite>${esc(block.speaker)}</cite>${cited}</footer>
      </blockquote>`;
    }

    case "list": {
      const tag = block.style === "numbered" ? "ol" : "ul";
      const items = (block.items ?? [])
        .map((item) => `          <li>${esc(item)}</li>`)
        .join("\n");
      return `      <div class="article-list-block">
${block.title ? `        <p class="article-list-title">${esc(block.title)}</p>\n` : ""}        <${tag} class="article-list article-list--${
        block.style === "numbered" ? "numbered" : "bulleted"
      }">
${items}
        </${tag}>
      </div>`;
    }

    case "statRow": {
      const tiles = (block.items ?? [])
        .map(
          (item) => `        <div class="stat-tile">
          <strong>${esc(item.value)}</strong>
          <p>${esc(item.label)}</p>
          ${item.source ? `<small>${esc(item.source)}</small>` : ""}
        </div>`,
        )
        .join("\n");
      return `      <div class="stat-row">
${tiles}
      </div>`;
    }

    case "figure":
      return renderFigureShell(block, renderBars(block));

    case "table":
      return renderFigureShell(block, renderTable(block));

    case "note":
      return `      <aside class="article-note"><span>Note</span><p>${esc(block.text)}</p></aside>`;

    default:
      return "";
  }
}

/* -------------------------------------------------------------- page pieces */

function renderHero(article) {
  const category = article.category ?? "machines";

  if (article.slug === "sunday-car-every-day") {
    return `        <div class="article-hero article-hero--photo">
          <img
            src="/assets/uk-motoring-post-roadster.webp"
            alt="Period-style illustration of a streamlined 1930s coupe on a country road"
          />
          <div class="article-hero-shade"></div>
        </div>`;
  }

  const decor = {
    machines: `          <span class="hero-sun"></span>
          <span class="hero-car"></span>`,
    culture: `          <span class="hero-moon"></span>
          <span class="hero-ridge"></span>
          <span class="hero-lane"></span>`,
    workshop: `          <span class="hero-ring"></span>
          <span class="hero-spanner"></span>
          <span class="hero-grid"></span>`,
    archive: `          <span class="hero-route"></span>
          <span class="hero-route hero-route--second"></span>
          <span class="hero-pin"></span>
          <span class="hero-grid"></span>`,
  };

  return `        <div class="article-hero article-hero--${attr(category)}" aria-hidden="true">
${decor[category] ?? decor.machines}
          <span class="hero-script">${esc(article.section)}</span>
          <span class="article-hero-stamp">${esc(article.archiveLabel ?? "No. 01")}</span>
        </div>`;
}

function renderKeyFacts(article) {
  if (!article.keyFacts?.length) return "";
  const rows = article.keyFacts
    .map(
      (fact) => `            <div class="key-fact">
              <dt>${esc(fact.label)}</dt>
              <dd>${esc(fact.value)}</dd>
            </div>`,
    )
    .join("\n");

  return `        <aside class="key-facts" aria-labelledby="key-facts-title">
          <p class="key-facts-title" id="key-facts-title">In brief</p>
          <dl>
${rows}
          </dl>
        </aside>`;
}

function renderSources(article) {
  if (!article.sources?.length) return "";
  const items = article.sources
    .map((source, index) => {
      const host = hostOf(source.url);
      return `            <li id="source-${index + 1}">
              <span class="source-index">${String(index + 1).padStart(2, "0")}</span>
              <div>
                <a href="${attr(source.url)}" target="_blank" rel="noopener noreferrer">${esc(
                  source.title,
                )} <span aria-hidden="true">↗</span></a>
                <small>${esc(source.publisher)}${
                  source.date ? ` · ${esc(sourceDate(source.date))}` : ""
                }${host ? ` · ${esc(host)}` : ""}</small>
                ${source.note ? `<em>${esc(source.note)}</em>` : ""}
              </div>
            </li>`;
    })
    .join("\n");

  return `        <section class="article-sources" aria-labelledby="sources-title">
          <div class="section-heading section-heading--compact is-visible">
            <p>Working out our figures</p>
            <h2 id="sources-title">Sources</h2>
          </div>
          <p class="sources-intro">
            Every figure in this article is drawn from the published material below. Where a source
            reports an estimate or a projection rather than a measurement, the text says so.
          </p>
          <ol class="source-list">
${items}
          </ol>
        </section>`;
}

function renderRelated(article, bySlug) {
  const related = (article.related ?? [])
    .map((slug) => bySlug.get(slug))
    .filter(Boolean)
    .slice(0, 3);

  if (!related.length) return "";

  const cards = related
    .map(
      (item) => `            <a class="related-card" href="/article/${attr(item.slug)}/">
              <p class="eyebrow">${esc(item.kicker ?? item.section)}</p>
              <strong>${esc(item.title)}</strong>
              <p class="related-blurb">${esc(item.coverBlurb ?? item.standfirst)}</p>
              <small>${esc(item.readingMinutes)} min read <span aria-hidden="true">→</span></small>
            </a>`,
    )
    .join("\n");

  return `        <section class="related-section" aria-labelledby="related-title">
          <div class="section-heading section-heading--compact is-visible">
            <p>Also in this issue</p>
            <h2 id="related-title">Read next</h2>
          </div>
          <div class="related-grid">
${cards}
          </div>
        </section>`;
}

function structuredData(article) {
  const data = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.standfirst,
    datePublished: article.date,
    dateModified: article.date,
    articleSection: article.section,
    author: { "@type": "Person", name: article.byline },
    publisher: { "@type": "Organization", name: SITE },
    mainEntityOfPage: `${ORIGIN}/article/${article.slug}/`,
    isAccessibleForFree: true,
    citation: (article.sources ?? []).map((source) => ({
      "@type": "CreativeWork",
      name: source.title,
      publisher: source.publisher,
      url: source.url,
    })),
  };
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function renderPage(article, bySlug) {
  const body = (article.body ?? [])
    .map((block) => renderBlock(block, article))
    .filter(Boolean)
    .join("\n\n");

  const wordCount = (article.body ?? [])
    .filter((block) => ["para", "dropcapPara"].includes(block.type))
    .reduce((total, block) => total + String(block.text).split(/\s+/).length, 0);

  return `<!doctype html>
<html lang="en-GB">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="description" content="${attr(article.standfirst)}" />
    <meta name="theme-color" content="#efe5cf" />
    <link rel="canonical" href="${ORIGIN}/article/${attr(article.slug)}/" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="${SITE}" />
    <meta property="og:title" content="${attr(article.title)} — ${SITE}" />
    <meta property="og:description" content="${attr(article.standfirst)}" />
    <meta property="og:url" content="${ORIGIN}/article/${attr(article.slug)}/" />
    <meta property="og:image" content="${ORIGIN}/og.png" />
    <meta property="article:published_time" content="${attr(article.date)}" />
    <meta property="article:section" content="${attr(article.section)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${attr(article.title)}" />
    <meta name="twitter:description" content="${attr(article.standfirst)}" />
    <meta name="twitter:image" content="${ORIGIN}/og.png" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,400;0,500;0,600;0,700;0,800;1,500&family=DM+Serif+Display:ital@0;1&family=Mr+Dafoe&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&display=swap"
      rel="stylesheet"
    />
    <title>${esc(article.title)} — ${SITE}</title>
    <script type="application/ld+json">
      ${structuredData(article)}
    </script>
  </head>
  <body class="article-body">
    <a class="skip-link" href="#article">Skip to the article</a>
    <div class="reading-progress" aria-hidden="true"><span></span></div>

    <div class="paper-shell">
      <div class="utility-bar" aria-label="Issue information">
        <span>${ISSUE}</span>
        <span class="utility-motto">For drivers, dreamers &amp; the mechanically curious</span>
        <time datetime="${ISSUE_DATE}">${ISSUE_DATE_LONG}</time>
      </div>

      <header class="article-masthead">
        <a class="masthead-return" href="/">
          <span aria-hidden="true">←</span> The front page
        </a>
        <a class="brand brand--compact" href="/" aria-label="${SITE} home">
          <span class="brand-script">UK</span>
          <span class="brand-name">Motors Post</span>
        </a>
        <nav class="article-nav" aria-label="Sections">
          <a href="/#road">On the road</a>
          <a href="/#workshop">Workshop</a>
          <a href="/#archive">The archive</a>
        </nav>
      </header>

      <main id="article">
        <article class="article-page">
          <header class="article-head">
            <p class="eyebrow">${esc(article.kicker ?? article.section)}</p>
            <h1>${esc(article.title)}</h1>
            <p class="article-standfirst">${esc(article.standfirst)}</p>

            <div class="article-meta">
              <div class="article-meta-byline">
                <span class="byline-monogram" aria-hidden="true">${esc(
                  article.byline
                    .split(" ")
                    .map((part) => part.charAt(0))
                    .join("")
                    .slice(0, 2),
                )}</span>
                <div>
                  <p>Words by <strong>${esc(article.byline)}</strong></p>
                  <small>${esc(article.role)}${
                    article.dateline ? ` · ${esc(article.dateline)}` : ""
                  }</small>
                </div>
              </div>
              <div class="article-meta-facts">
                <time datetime="${attr(article.date)}">${esc(longDate(article.date))}</time>
                <span aria-hidden="true">·</span>
                <span>${esc(article.readingMinutes)} min read</span>
                <span aria-hidden="true">·</span>
                <span>${wordCount.toLocaleString("en-GB")} words</span>
              </div>
              <div class="article-tools">
                <button class="article-tool" type="button" data-copy-link>
                  Copy link <span aria-hidden="true">⧉</span>
                </button>
                <button class="article-tool" type="button" data-print-article>
                  Print <span aria-hidden="true">⎙</span>
                </button>
              </div>
            </div>
          </header>

${renderHero(article)}
${article.heroCaption ? `        <p class="art-caption art-caption--article">${esc(article.heroCaption)}</p>` : ""}

        <div class="article-shell">
          <div class="article-copy">
${body}
          </div>

${renderKeyFacts(article)}
        </div>

${renderSources(article)}
${renderRelated(article, bySlug)}
        </article>
      </main>

      <footer class="site-footer">
        <a class="footer-brand" href="/">
          <span>UK</span>
          <strong>Motors Post</strong>
        </a>
        <p>Britain's independent newspaper for the road ahead—and the good ones behind us.</p>
        <div class="footer-links">
          <a href="/#dispatches">Front page</a>
          <a href="/#newsletter">The Saturday telegram</a>
          <a href="/#archive">The archive</a>
        </div>
        <p class="copyright">© 2026 · Issue made with ink, oil &amp; optimism.</p>
      </footer>
    </div>

    <script type="module" src="/src/article.js"></script>
  </body>
</html>
`;
}

/* -------------------------------------------------------------------- build */

export async function loadArticles() {
  const files = (await readdir(contentDir)).filter((name) => name.endsWith(".json"));
  const articles = [];

  for (const file of files.sort()) {
    const raw = await readFile(resolve(contentDir, file), "utf8");
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      throw new Error(`content/${file} is not valid JSON: ${error.message}`);
    }
    const expected = file.replace(/\.json$/, "");
    if (parsed.slug !== expected) {
      throw new Error(`content/${file} has slug "${parsed.slug}" — expected "${expected}"`);
    }
    articles.push(parsed);
  }

  return articles;
}

/**
 * Every /article/<slug>/ link on the front page must resolve to a real generated
 * page, and every `related` slug must exist. A dead link on the cover is the one
 * failure mode that makes the whole thing look unfinished, so it breaks the build.
 */
async function verifyLinks(articles) {
  const known = new Set(articles.map((article) => article.slug));
  const problems = [];
  const soft = [];

  // An unresolved "related" slug is dropped from the rendered page rather than
  // shipped as a dead link, so it only warrants a warning — an edition part-way
  // through being written is a normal state.
  for (const article of articles) {
    for (const slug of article.related ?? []) {
      if (slug === article.slug) {
        soft.push(`content/${article.slug}.json lists itself in "related"`);
      } else if (!known.has(slug)) {
        soft.push(`content/${article.slug}.json → related slug "${slug}" not yet written`);
      }
    }
  }

  let cover;
  try {
    cover = await readFile(resolve(root, "index.html"), "utf8");
  } catch {
    cover = "";
  }

  const linked = new Set();
  for (const match of cover.matchAll(/href="\/article\/([a-z0-9-]+)\/?(?:#[^"]*)?"/g)) {
    linked.add(match[1]);
    if (!known.has(match[1])) {
      problems.push(`index.html links to /article/${match[1]}/ which has no content file`);
    }
  }

  const orphans = [...known].filter((slug) => !linked.has(slug));

  if (problems.length) {
    throw new Error(`Article link check failed:\n  - ${problems.join("\n  - ")}`);
  }

  return { orphans, soft };
}

export async function renderArticles() {
  const articles = await loadArticles();
  const bySlug = new Map(articles.map((article) => [article.slug, article]));

  await rm(outDir, { recursive: true, force: true });

  const inputs = {};
  for (const article of articles) {
    const dir = resolve(outDir, article.slug);
    await mkdir(dir, { recursive: true });
    await writeFile(resolve(dir, "index.html"), renderPage(article, bySlug), "utf8");
    inputs[`article-${article.slug}`] = resolve(dir, "index.html");
  }

  const { orphans, soft } = await verifyLinks(articles);
  for (const warning of soft) console.warn(`[uk-motors-post] ${warning}`);
  if (orphans.length) {
    console.warn(
      `[uk-motors-post] not linked from the front page: ${orphans.join(", ")}`,
    );
  }

  return { articles, inputs };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(here, "render-articles.mjs")) {
  const { articles } = await renderArticles();
  console.log(`Rendered ${articles.length} article page(s):`);
  for (const article of articles) {
    console.log(`  /article/${article.slug}/  —  ${article.title}`);
  }
}
