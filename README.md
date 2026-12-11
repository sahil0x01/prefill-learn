# prefill learn

**Long, hands-on series on AI systems.** Short lessons, one idea each, and every lesson ends with
something that runs. The first series builds an LLM inference engine from scratch, in Rust, on a GPU.

Live at **https://learn.prefill.here**. Built with Astro, MDX, KaTeX and Pagefind, served as static
files from a Cloudflare Worker. The look is the prefill apps' design: paper and ink, Geist, pixel
corners and hard shadows.

```bash
npm install      # once
npm run dev      # http://localhost:4321, reloads as you edit, shows drafts
npm run build    # checks front matter, builds the site and the search index
npm run preview  # builds, then serves the production output locally
npm run deploy   # build + upload to Cloudflare (run `npx wrangler login` once first)
```

To see drafts in a production build: `SHOW_DRAFTS=1 npm run build`.

---

## The model: series, parts, lessons

```
Series   src/content/series/inference-engine.yaml     /inference-engine/
└── Part     (listed in the series file)              /inference-engine/#part-baseline
    └── Lesson   src/content/lessons/inference-engine/012-kv-cache.mdx
                                                      /inference-engine/kv-cache/
```

- **A series** is one long build with a finish line. Its YAML file has the title, tagline, summary,
  finish line, what a reader needs, and the ordered list of parts.
- **A part** groups lessons and ends with a milestone: what runs at the end of the part.
- **A lesson** is one MDX file. The number in the file name only orders files in the folder; the URL
  drops it, and the lesson number on the site is its position in the series. So you can insert a
  lesson (`012a-...` or renumber files) without breaking any link.

Lessons are ordered by their part (in the series file's order), then by file name.

---

## Writing a lesson

Copy the template and edit it:

```bash
cp src/content/lessons/inference-engine/000-lesson-template.mdx \
   src/content/lessons/inference-engine/001-hello-gpu.mdx
```

The template is a draft: it shows in `npm run dev` and is never published. Set `draft: false` (or
remove the line) when a lesson is ready.

### Front matter

| Field | Required | What it does |
|---|---|---|
| `title` | yes | The lesson title. |
| `summary` | yes | One sentence for lists, search and RSS. |
| `part` | yes | A part `id` from the series file. The build fails on an unknown part. |
| `goal` | yes | What the reader can do after the lesson. Shown in the lesson card. |
| `build` | yes | What runs at the end, the output that matters. Shown in the lesson card. |
| `minutes` | no | Reading and doing time. Summed per part and per series. |
| `concepts` | no | Ideas the lesson introduces, shown as tags. |
| `papers` | no | `title`, `url`, optional `authors`, `year`, `note`. Listed at the end of the lesson and on `/papers/`. |
| `code` | no | A link to the code at the end of the lesson (a tag or commit). |
| `date`, `updated` | no | Shown at the end of the lesson; `date` puts it in RSS. |
| `draft` | no | `true` keeps it out of the published site. |

### Components

Every lesson can use these without importing them:

| Component | Use it for |
|---|---|
| `<Step n={1} title="...">` | A numbered hands-on step. Leave blank lines inside it so Markdown and code fences work. |
| `<Output command="cargo run">` | What the reader should see. Put a ```` ```text ```` fence inside, or pass `text="..."`. |
| `<Callout type="intuition">` | `note`, `intuition`, `maths`, `warning` or `try`, with an optional `title`. |
| `<Figure caption="..." src={img}>` | A diagram. Pass an imported image as `src`, or put an inline `<svg>` inside. `wide` lets it spill past the text column. |
| `<Paper title url authors year>` | A paper to read at this point, with an optional note inside. |
| `<Checkpoint href="...">` | Where the code stands now. |

Code fences get a frame with a Copy button. Add a file name with `title`, and `output` to show a
fence as terminal output:

````md
```rust title="src/main.rs"
fn main() {}
```

```text output
hello from the engine
```
````

Maths is KaTeX: `$x$` inline, `$$ ... $$` on its own lines.

Images for a lesson can sit next to it, in `src/content/lessons/<series>/images/`, and be imported
at the top of the MDX file: `import attn from './images/attention.png';`.

Interactive figures can be Preact components (`.tsx`) used with `client:visible`.

---

## Progress

"Mark this lesson as done" saves to `localStorage` in the reader's browser. The series page, the site
home and the lesson sidebar read it to show progress and a Continue button. Nothing is sent anywhere
and there are no accounts.

---

## What is on the site

```
/                         home: the series, how a lesson works
/<series>/                series home: finish line, what you need, parts and lessons, progress
/<series>/<lesson>/       a lesson: goal, build, explanation, code, output, papers, previous/next
/papers/                  every paper the lessons read, in lesson order
/search/                  Pagefind full-text search (title filter in dev)
/rss.xml                  new lessons (those with a `date`)
/llms.txt                 a plain-text map of the series for agents
```

Old URLs from the earlier course/library layout (`/courses`, `/library`, `/glossary` and so on)
redirect to the home page. Nothing had been published under them.

---

## Design

The same five colours as prefill Notes, Journal and Tasks, swapped as a set for dark mode:

| Token | Light | Dark |
|---|---|---|
| `--paper` | `#f7f6f2` | `#151515` |
| `--ink` | `#0b0b0b` | `#ece9e1` |
| `--side` | `#efede7` | `#0e0e0e` |
| `--muted` | `#5c5952` | `#a09c92` |
| `--hair` | `#d6d3cb` | `#302f2c` |

- Geist for text, Geist Mono for labels and code.
- Pixel corners (`.notch`, `.notch-sm`), hard offset shadows, 1-bit dither, and pixel icons drawn
  as ASCII grids in `src/lib/sprites.ts`.
- Buttons press into their shadow; motion is stepped and turned off by `prefers-reduced-motion`.
- The lesson reader has a sidebar of lessons (a drawer on phones and tablets), an "On this page"
  list on wide screens, and text sized like the Notes editor.

Tokens and shared pieces are in `src/styles/global.css`; each page keeps its own styles.

---

## Deploying

```bash
npx wrangler login   # once
npm run deploy
```

This builds the site and uploads it to the `prefill-learn` Worker, which serves
**learn.prefill.here** (set in `wrangler.jsonc` under `routes`). To check a deploy without
uploading: `npm run build && npx wrangler deploy --dry-run`.

---

## License

- **Writing** (everything in `src/content/`) is [CC BY 4.0](LICENSE-CONTENT). Anyone can reuse it,
  even commercially, as long as they credit prefill.
- **Code** (everything else) is [MIT](LICENSE).

By opening a pull request, you agree your contribution is released under the same licenses.
