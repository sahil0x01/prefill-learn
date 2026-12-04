# Prefill Learn

**A field guide to the computing stack, starting with inference engineering.** Prefill, decode, the
KV cache, rooflines, batching and serving — structured as a **ladder** from first principles to
production. The site starts with one subject, Inference; more shelves are added only when they have
content.

Live at **https://learn.prefill.here**. Built with Astro, Preact and Pagefind, served as static
files from a Cloudflare Worker.

Source: https://github.com/sahil0x01/prefill-learn. Spotted a mistake? Open an issue or a pull request.

```bash
npm install      # once
npm run dev      # http://localhost:4321, reloads as you edit
npm run build    # checks links/frontmatter, builds the site and the Pagefind index
npm run preview  # builds, then serves the production output locally
npm run deploy   # build + upload to Cloudflare (run `npx wrangler login` once first)
```

The repository ships with **no published content**. The subject and course structure, empty
states, glossary, local progress and APIs are ready; the first course is written from the teaching
kit and then published under `src/content/`.

---

## The model: library + ladders

The site has two layers, and the split is the point.

| Layer | What it is | Where it lives |
|---|---|---|
| **Library** | Reusable ideas: concepts, labs, widgets, glossary senses | `src/content/concepts/`, `labs/`, `widgets/`, `glossary/` |
| **Ladder** | A course from 0 to a skill target | `src/content/courses/`, `lessons/`, `skills/` |

```
Subject  (Inference)
└── Course  (Inference from Zero)
    ├── Skills (4–10, tracked 0–5)
    └── Module  (The mental model)
        └── Lesson  (What inference actually is)
            ├── Read a concept
            ├── Try a widget or lab
            └── Answer the checks
```

A concept can appear in many courses. A course does not own the concept; it points at it. This is
why a note can now belong to Maths **and** Inference without being duplicated, and why a course can
be theory-only, practice-only, or mixed.

**A course is complete when the skill map says so**: every lesson done, every skill at the course
target, and the final assessment passed. Reading every page is not completion.

---

## What is on the site

```
/                         home: the field guide, how it works, continue when a course exists
/subjects/                all shelves (currently Inference)
/subjects/inference/      subject hub: courses, notes, labs, widgets
/courses/                 all ladders
/courses/<course>/        syllabus, skill map, progress
/courses/<course>/<lesson>/  the session: read, try, answer one question at a time
/library/                 all concepts, labs and widgets, filterable
/concepts/<id>/           an atomic explanation
/labs/<id>/               a hands-on guide
/widgets/<id>/            an interactive instrument
/glossary/                the dictionary, grouped by term and sense
/glossary/<id>/           one sense, with usage and sources
/review/                  spaced review queue
/graph/                   the library graph
/search/                  Pagefind
/api/courses.json         machine-readable course list
/api/questions.json       machine-readable question bank
/api/courses/<id>.json    full course manifest for a tutor/agent
/llms.txt                 a plain-text map for agents
```

---

## Content types

| Kind | Folder | Format | URL | Use it for |
|---|---|---|---|---|
| Subject | `src/data/subjects.ts` | TS data | `/subjects/<id>/` | A domain: Inference for now |
| Course | `src/content/courses/` | YAML | `/courses/<id>/` | A ladder: mode, target, skills, modules |
| Lesson | `src/content/lessons/` | MDX | `/courses/<course>/<lesson>/` | One session: reading + checks |
| Skill | `src/content/skills/` | YAML | — | A 0–5 map with a question bank |
| Concept | `src/content/concepts/` | MDX | `/concepts/<id>/` | One atomic explanation |
| Lab | `src/content/labs/` | MDX | `/labs/<id>/` | A hands-on build or measurement |
| Widget | `src/content/widgets/` | MDX | `/widgets/<id>/` | An interactive instrument |
| Glossary | `src/content/glossary/` | MDX | `/glossary/<id>/` | One **sense** of a term |
| Question | inside a skill YAML | YAML | — | Evidence for one skill level |

The full authoring rules, frontmatter tables and templates are in **[AUTHORING.md](./AUTHORING.md)**.
The Socratic method and the tutor/site workflow are in **[TEACHING.md](./TEACHING.md)**. The
Inference from Zero plan is in **[CONTENT_PLAN.md](./CONTENT_PLAN.md)**.

---

## Skills, evidence, review

Each skill is tracked 0–5:

```
0 unaware · 1 heard of it · 2 can follow along · 3 can do with help
4 can do independently · 5 can teach it / handle edge cases
```

A level is earned with **two independent passes** at that level; level 5 also needs a teach-back and
an edge-case check. Spaced reviews use growing intervals (1, 3, 7, 21, 60 days). A failed review puts
the skill at risk and schedules it again tomorrow.

Progress is **local-first**: the current lesson and review state live in `localStorage` and never
leave the browser. There is no separate progress screen; course pages and the review queue use the
state directly. The schema is versioned and can later sync to D1 or KV without changing the content
model.

The question bank and answers are in the static bundle. That is fine for self-study; it is not an
exam system. Evidence is marked `self-checked` unless a tutor/agent records it.

---

## Empty by design

`src/content/` has the folders but no entries. The site renders honest empty states in dev and
production until a course, concept, lab, widget or glossary sense is published. There is no demo
fixture to delete.

---

## Design

The look is a **field guide / lab manual**, not a docs theme:

- warm paper and ink over a faint graph-paper grid
- EB Garamond display and leads, IBM Plex Sans prose, Geist Mono labels
- **pixel frames**: 2px notched borders, inset bevels, stepped hard shadows and blocky controls
- **3D cards**: pixel-framed paper panels with a lift-on-hover press and no coloured studs
- the **ladder** as the course motif and the **skill block** (`██████░░░░`) as the progress motif
- stepped motion: page reveal, card stagger, scroll reveal, button/card press, bar fills and question
  reveals, all disabled by `prefers-reduced-motion`
- one ink-and-paper palette: no rainbow accents, no gradient cards, no coloured bars

The design tokens are in `src/styles/nullfuse.css`; the field-guide skeleton is in
`src/styles/global.css`.

---

## Deploying

```bash
npx wrangler login   # once
npm run deploy
```

This builds the site and uploads it to the `prefill-learn` Worker, which serves
**learn.prefill.here** (set in `wrangler.jsonc` under `routes`).

- The `prefill.here` zone must be on the Cloudflare account that `npx wrangler whoami` shows.
- On the first deploy, Cloudflare creates the DNS record and TLS certificate for the custom domain.
- The site is only served on the custom domain: `workers_dev` and preview URLs are off.
- Static pages need no Cloudflare resources, so "No bindings found" is expected.
- To check a deploy without uploading: `npm run build && npx wrangler deploy --dry-run`.

The domain also lives in `astro.config.mjs` (`site`), used for canonical and Open Graph URLs. If the
domain changes, update both files.

---

## License

- **Writing** (everything in `src/content/`) is [CC BY 4.0](LICENSE-CONTENT). Anyone can reuse it,
  even commercially, as long as they credit Prefill.
- **Code** (everything else) is [MIT](LICENSE).

By opening a pull request, you agree your contribution is released under the same licenses.
