/**
 * Checks content/*.json against content/SCHEMA.md and the house rules in
 * content/STYLE.md. Errors block the build; warnings are advisory.
 *
 *   node build/validate-content.mjs
 */
import { loadArticles } from "./render-articles.mjs";

const CATEGORIES = new Set(["machines", "culture", "workshop", "archive"]);
const DATA_BLOCKS = new Set(["statRow", "figure", "table"]);

const BLOCK_FIELDS = {
  dropcapPara: ["text"],
  para: ["text"],
  subhead: ["text"],
  pullquote: ["text"],
  quote: ["text", "speaker"],
  list: ["items"],
  statRow: ["items"],
  figure: ["series"],
  table: ["columns", "rows"],
  note: ["text"],
};

const REQUIRED = [
  "slug",
  "section",
  "kicker",
  "title",
  "standfirst",
  "coverBlurb",
  "byline",
  "role",
  "date",
  "readingMinutes",
  "category",
  "body",
  "sources",
];

// From STYLE.md — words the paper does not print.
const BANNED = [
  "game-changing",
  "game changer",
  "revolutionary",
  "seismic",
  "unleash",
  "iconic",
  "delve",
  "tapestry",
  "testament to",
  "in today's fast-paced world",
  "only time will tell",
];

function textOf(article) {
  return (article.body ?? [])
    .flatMap((block) => [
      block.text,
      block.title,
      block.subtitle,
      block.note,
      ...(block.items ?? []).map((item) => (typeof item === "string" ? item : item.label)),
    ])
    .filter(Boolean)
    .join("\n");
}

function wordCount(article) {
  return (article.body ?? [])
    .filter((block) => ["para", "dropcapPara"].includes(block.type))
    .reduce((total, block) => total + String(block.text).trim().split(/\s+/).length, 0);
}

export function validate(articles) {
  const errors = [];
  const warnings = [];
  const known = new Set(articles.map((article) => article.slug));

  for (const article of articles) {
    const where = `content/${article.slug ?? "unknown"}.json`;
    const fail = (message) => errors.push(`${where}: ${message}`);
    const warn = (message) => warnings.push(`${where}: ${message}`);

    for (const field of REQUIRED) {
      const value = article[field];
      if (value === undefined || value === null || value === "") {
        fail(`missing required field "${field}"`);
      }
    }

    if (!CATEGORIES.has(article.category)) {
      fail(`category "${article.category}" is not one of ${[...CATEGORIES].join(", ")}`);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(article.date))) {
      fail(`date "${article.date}" must be YYYY-MM-DD`);
    }
    if (typeof article.readingMinutes !== "number") {
      fail(`readingMinutes must be a number, got ${typeof article.readingMinutes}`);
    }
    if (article.category === "archive" && !article.archiveLabel) {
      warn("archive piece has no archiveLabel");
    }
    if (article.category !== "archive" && article.archiveLabel) {
      warn(`archiveLabel "${article.archiveLabel}" on a non-archive piece`);
    }

    /* ---- body ---- */
    const body = Array.isArray(article.body) ? article.body : [];
    if (!body.length) fail("body is empty");

    const counts = {};
    body.forEach((block, index) => {
      const at = `body[${index}]`;
      if (!BLOCK_FIELDS[block.type]) {
        fail(`${at} has unknown type "${block.type}"`);
        return;
      }
      counts[block.type] = (counts[block.type] ?? 0) + 1;

      for (const field of BLOCK_FIELDS[block.type]) {
        if (block[field] === undefined) fail(`${at} (${block.type}) is missing "${field}"`);
      }

      if (block.type === "quote") {
        const index_ = block.sourceIndex;
        if (typeof index_ !== "number" || !article.sources?.[index_]) {
          fail(`${at} quote has sourceIndex ${index_} with no matching source`);
        }
      }
      if (block.type === "figure") {
        const series = block.series ?? [];
        if (series.length < 3 || series.length > 7) {
          warn(`${at} figure has ${series.length} bars (schema asks for 3–7)`);
        }
        for (const item of series) {
          if (typeof item.value !== "number" || Number.isNaN(item.value)) {
            fail(`${at} figure bar "${item.label}" has a non-numeric value`);
          }
        }
        if (!block.source) warn(`${at} figure has no source`);
      }
      if (block.type === "table") {
        const width = (block.columns ?? []).length;
        (block.rows ?? []).forEach((row, rowIndex) => {
          if (row.length !== width) {
            fail(`${at} table row ${rowIndex} has ${row.length} cells, expected ${width}`);
          }
        });
        if (!block.source) warn(`${at} table has no source`);
      }
      if (block.type === "statRow") {
        const items = block.items ?? [];
        if (items.length < 2 || items.length > 3) {
          warn(`${at} statRow has ${items.length} tiles (schema asks for 2–3)`);
        }
      }
    });

    if (counts.dropcapPara !== 1) {
      fail(`expected exactly 1 dropcapPara, found ${counts.dropcapPara ?? 0}`);
    } else if (body[0]?.type !== "dropcapPara") {
      fail("dropcapPara must be the first block");
    }
    if ((counts.subhead ?? 0) < 2) warn(`only ${counts.subhead ?? 0} subheads (schema asks for 2+)`);
    if (!counts.pullquote) warn("no pullquote");

    const dataBlocks = [...DATA_BLOCKS].reduce((total, type) => total + (counts[type] ?? 0), 0);
    if (dataBlocks < 2) fail(`only ${dataBlocks} data block(s); schema requires at least 2`);

    /* ---- sources ---- */
    const sources = Array.isArray(article.sources) ? article.sources : [];
    if (sources.length < 5) warn(`only ${sources.length} sources (schema asks for 5–10)`);
    if (sources.length > 10) warn(`${sources.length} sources (schema asks for 5–10)`);
    sources.forEach((source, index) => {
      if (!source.url || !/^https?:\/\//.test(source.url)) {
        fail(`sources[${index}] has no usable url`);
      }
      if (!source.publisher) fail(`sources[${index}] has no publisher`);
      if (!source.title) fail(`sources[${index}] has no title`);
    });

    /* ---- key facts & related ---- */
    const facts = article.keyFacts ?? [];
    if (facts.length < 3 || facts.length > 5) {
      warn(`${facts.length} keyFacts (schema asks for 3–5)`);
    }
    const related = article.related ?? [];
    if (related.length < 2 || related.length > 3) {
      warn(`${related.length} related links (schema asks for 2–3)`);
    }
    for (const slug of related) {
      if (slug === article.slug) warn('lists itself in "related"');
      else if (!known.has(slug)) warn(`related slug "${slug}" not yet written`);
    }

    /* ---- prose checks ---- */
    const prose = textOf(article);
    if (/<[a-z/][^>]*>/i.test(prose)) fail("body text contains HTML tags");
    if (/&(?:amp|lt|gt|quot|#\d+);/.test(prose)) warn("body text contains HTML entities");
    if (/\*\*|^#{1,6}\s|\[[^\]]+\]\(/m.test(prose)) warn("body text looks like it contains markdown");

    const straightDoubles = (prose.match(/"/g) ?? []).length;
    if (straightDoubles) warn(`${straightDoubles} straight double quote(s) — house style is curly`);

    for (const banned of BANNED) {
      if (prose.toLowerCase().includes(banned)) warn(`uses banned phrase “${banned}”`);
    }

    const words = wordCount(article);
    const expected = article.readingMinutes * 200;
    if (words < expected * 0.6) {
      warn(`${words} words is short for a ${article.readingMinutes} min read (~${expected})`);
    }
    if (words > expected * 1.5) {
      warn(`${words} words is long for a ${article.readingMinutes} min read (~${expected})`);
    }
  }

  return { errors, warnings };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const articles = await loadArticles();
  const { errors, warnings } = validate(articles);

  console.log(`Checked ${articles.length} article(s).\n`);

  for (const article of articles) {
    console.log(
      `  ${article.slug.padEnd(34)} ${String(wordCount(article)).padStart(5)} words · ` +
        `${String(article.body?.length ?? 0).padStart(2)} blocks · ` +
        `${String(article.sources?.length ?? 0).padStart(2)} sources`,
    );
  }

  if (warnings.length) {
    console.log(`\n${warnings.length} warning(s):`);
    for (const warning of warnings) console.log(`  ! ${warning}`);
  }

  if (errors.length) {
    console.log(`\n${errors.length} error(s):`);
    for (const error of errors) console.log(`  ✗ ${error}`);
    process.exitCode = 1;
  } else {
    console.log("\nNo errors.");
  }
}
