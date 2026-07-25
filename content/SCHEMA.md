# Article content schema

Every article is one JSON file at `content/<slug>.json`. The build turns it into a real page at
`/article/<slug>/`. The file **must parse as strict JSON** (no comments, no trailing commas).

Text fields are rendered as HTML text — do **not** include HTML tags, markdown, or `<br>`. Use
proper typographic characters directly: curly quotes (“ ” ‘ ’), em dashes (—), en dashes for
ranges (2019–2025), non-breaking hyphens are unnecessary. Write `£`, `%`, `°` literally.

## Top level

```json
{
  "slug": "kebab-case-matching-filename",
  "section": "Machines",
  "kicker": "Machines · First look",
  "title": "Headline As It Appears On The Article Page",
  "coverTitle": "Headline as it appears on the cover (may equal title)",
  "standfirst": "One or two sentences under the headline. 25–45 words.",
  "coverBlurb": "Teaser for the cover card. 18–32 words.",
  "briefTitle": "One-line summary for the Starting Grid list, sentence case, no full stop",
  "byline": "Arthur Vale",
  "role": "Motoring correspondent",
  "dateline": "London",
  "date": "2026-07-25",
  "archiveLabel": "June ’63",
  "readingMinutes": 8,
  "category": "machines",
  "heroCaption": "Caption for the article's illustrated panel. One sentence.",
  "keyFacts": [{ "label": "Kerb weight", "value": "440 kg" }],
  "body": [],
  "sources": [],
  "related": ["other-slug", "another-slug"]
}
```

- `category` — one of `machines`, `culture`, `workshop`, `archive`. Drives cover filtering.
- `archiveLabel` — **only** for the three archive pieces; omit otherwise.
- `keyFacts` — 3 to 5 short factual pairs for the sidebar box. Every one must be verifiable and
  appear (or be directly supported) in `sources`.
- `related` — 2 or 3 slugs from the edition list you were given. Never include your own slug.

## Body blocks

`body` is an ordered array of blocks. Use `dropcapPara` **once**, as the first block.

| type | shape |
| --- | --- |
| `dropcapPara` | `{"type":"dropcapPara","text":"…"}` — opening paragraph. First character becomes the drop cap, so start with a letter. |
| `para` | `{"type":"para","text":"…"}` |
| `subhead` | `{"type":"subhead","text":"Title Case Subhead"}` |
| `pullquote` | `{"type":"pullquote","text":"A line from the piece, ≤ 22 words","attribution":"optional"}` |
| `quote` | `{"type":"quote","text":"Verbatim published quotation.","speaker":"Name, role, organisation","sourceIndex":0}` |
| `list` | `{"type":"list","style":"numbered","title":"optional","items":["…","…"]}` — `style` is `numbered` or `bulleted` |
| `statRow` | `{"type":"statRow","items":[{"value":"27%","label":"of UK technicians hold an EV qualification","source":"IMI, 2025"}]}` — 2 or 3 items |
| `figure` | `{"type":"figure","chart":"bars","title":"…","subtitle":"optional","note":"optional","source":"Publisher, year","series":[{"label":"Caterham Seven 170","value":440,"display":"440 kg","highlight":true}]}` — 3 to 7 bars, `value` numeric, `highlight` optional |
| `table` | `{"type":"table","title":"…","source":"Publisher, year","columns":["Year","Figure"],"rows":[["2019","2,311,140"]]}` — 2–4 columns, 3–8 rows |
| `note` | `{"type":"note","text":"Editor's note / methodology aside."}` |

Every article body must contain, at minimum: one `dropcapPara`, at least two `subhead`s, one
`pullquote`, and **at least two** of `statRow` / `figure` / `table`. Data blocks must carry a
`source` string naming the real publisher and year.

## Sources

```json
"sources": [
  {
    "title": "Exact title of the page or report",
    "publisher": "Institute of the Motor Industry",
    "url": "https://…",
    "date": "2025-03-11",
    "note": "What this source supports (optional, ≤ 15 words)"
  }
]
```

- 5 to 10 sources. Real, working, publicly reachable URLs you actually opened.
- `date` may be `YYYY`, `YYYY-MM`, or `YYYY-MM-DD` — whatever the source states.
- `quote` blocks reference sources by zero-based `sourceIndex` into this array.

## Non-negotiables

1. **No invented facts.** Every number, date, name, price and percentage must come from a source
   you actually read. If you cannot verify it, leave it out and write around the gap.
2. **No invented quotations.** A `quote` block is a verbatim sentence from a published source,
   attributed to the real person or organisation that said it, with a `sourceIndex`. If you have
   no verbatim quote, use no `quote` blocks. Never put words in a real person's mouth.
3. **No fabricated attribution.** Do not credit a figure to IMI, SMMT, DVSA, DfT, RAC or anyone
   else unless that body actually published it.
4. Where a figure is contested, dated, or an estimate, say so in the prose.
5. Prefer the primary source (the IMI report, the SMMT release, the DfT table) over a news
   article summarising it — but a reputable trade or national outlet is a perfectly good source.
