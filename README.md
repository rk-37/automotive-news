# UK Motors Post

A period-inspired independent automotive newspaper, built as a responsive editorial website.

The design combines 1930s Streamline Moderne, mid-century motoring ephemera, hand-painted
signwriter script, and traditional newspaper hierarchy.

## What is real and what is not

This matters, so it is stated plainly:

- **The reporting is real.** Every article is researched from published sources — the Institute of
  the Motor Industry, the SMMT, the DfT and DVSA, the ONS, the RAC and AA, Euro NCAP, and the
  motoring and trade press. Every figure carries a date, and every article ends with a numbered
  source list linking to the material it was built from. Quotations are verbatim from a named,
  cited source or they are not used.
- **The masthead is not.** *UK Motors Post* is an independent editorial project rather than a
  registered news organisation, and the bylines — Arthur Vale, Iris Calloway, Mae Foster,
  Dev Chatterjee, Eleanor Pyke — are pen names for it. The proprietors' page is the site's own
  invention.

In short: the paper is a fiction, the facts inside it are not, and nothing here should be
attributed to a real journalist or presented as the output of a real newsroom.

## Issue No. 01 — contents

Every item on the front page is a full article. 14,027 words, 110 cited sources.

| Slot | Article | Words |
| --- | --- | --- |
| Cover story | [A Sunday Car for Every Day of the Week](content/sunday-car-every-day.json) — SMMT segment tables on the withdrawal of the affordable driver's car | 1,582 |
| Machines | [Small Engine, Long Shadow](content/small-engine-long-shadow.json) — Caterham, Morgan, Ariel and what is left of Lotus | 1,053 |
| Machines | [Where the Needle Ought to Live](content/where-the-needle-lives.json) — Euro NCAP's 2026 HMI assessment and the return of the switch | 1,300 |
| Culture | [The Midnight Motor Club Rides Again](content/midnight-motor-club.json) — the welcomed car meet and the injuncted one | 1,272 |
| Touring | [The Persuasive Case for Getting a Little Lost](content/getting-a-little-lost.json) — satnav, the hippocampus, and 246,500 miles of road | 1,078 |
| Workshop | [Oil Under the Fingernails](content/oil-under-the-fingernails.json) — the IMI's EV technician count, plus three practical checks | 1,699 |
| Workshop | [In Defence of the Glovebox Toolkit](content/glovebox-toolkit.json) — what actually strands British drivers | 997 |
| People | [The People Who Keep Britain Moving](content/who-keeps-britain-moving.json) — the trade in verified numbers | 1,479 |
| Archive · June '63 | [The Small-Car Revolution](content/small-car-revolution-1963.json) — the Hillman Imp, Linwood and industrial policy | 1,228 |
| Archive · October '71 | [Across Wales on One Tank](content/across-wales-one-tank-1971.json) — what the drive cost when a gallon was 34.25p | 1,182 |
| Archive · February '84 | [When Dashboards Went Digital](content/when-dashboards-went-digital-1984.json) — the Maestro, the Lagonda, and the retreat | 1,157 |

The workshop piece carries three deep-linkable sections (`#reading-a-cold-start`,
`#the-five-minute-belt-check`, `#what-the-spark-plug-remembers`) that the front page links into
directly.

## Structure

```
content/               one JSON file per article — the only place copy lives
  SCHEMA.md            the article contract (block types, required fields, sourcing rules)
  STYLE.md             house voice, British English rules, source preferences
  <slug>.json
build/
  render-articles.mjs  content/*.json → article/<slug>/index.html, plus link checking
  validate-content.mjs schema + house-style checks
index.html             the front page (hand-built; the decorative panels are bespoke)
src/
  style.css            one stylesheet for the front page and the article pages
  main.js              front-page behaviour (nav, filters, reveals, newsletter)
  article.js           article behaviour (reading progress, copy link, chart reveals, anchors)
article/               generated — not committed, rebuilt on every dev/build
```

Article pages are generated **before** Vite resolves its inputs, so each story is a genuine
static HTML page at `/article/<slug>/` with its own `<title>`, meta description, Open Graph tags,
canonical URL and `NewsArticle` structured data — not a client-side route.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Working on content

```bash
npm run articles        # regenerate article pages from content/*.json
npm run check:content   # validate every article against SCHEMA.md and STYLE.md
```

`npm run build` does both automatically and **fails** if an article breaks the schema, if a
`related` slug points nowhere, or if the front page links to an article that does not exist.
Warnings (thin sourcing, missing pullquote, straight quotes, banned house-style words) are
printed but do not block.

To add an article: write `content/<new-slug>.json` to the schema, link it from `index.html`, and
run `npm run check:content`.
