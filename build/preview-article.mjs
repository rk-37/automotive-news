/**
 * Inlines the stylesheet into one generated article page so it can be opened or
 * shared as a single self-contained file.
 *
 *   node build/preview-article.mjs <slug> [outfile]
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const slug = process.argv[2];
if (!slug) {
  console.error("usage: node build/preview-article.mjs <slug> [outfile]");
  process.exit(1);
}

const out = process.argv[3] ?? resolve(root, `preview-${slug}.html`);

const [page, css] = await Promise.all([
  readFile(resolve(root, "article", slug, "index.html"), "utf8"),
  readFile(resolve(root, "src", "style.css"), "utf8"),
]);

const inlined = page
  // The module script pulls in the CSS at runtime; inline it instead.
  .replace(
    '<script type="module" src="/src/article.js"></script>',
    `<style>\n${css}\n</style>`,
  )
  // Bars and reveals are added by JS on scroll; show them outright in a static file.
  .replace(
    "</title>",
    `</title>
    <style>
      .data-figure, .stat-row, .article-pullquote, .article-quote,
      .key-facts, .related-card, .article-sources {
        opacity: 1 !important;
        transform: none !important;
      }
      .bar-fill { transform: scaleX(1) !important; }
      .reading-progress span { transform: scaleX(0.36); }
    </style>`,
  );

await writeFile(out, inlined, "utf8");
console.log(`Wrote ${out} (${(inlined.length / 1024).toFixed(0)} kB, self-contained)`);
