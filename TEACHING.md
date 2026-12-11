# Teaching with Prefill Learn

> **Note (Dec 2026):** written for the earlier course/skill layout. The site now uses series,
> parts and lessons; see the README.

The site is the **workbook**. The tutor is the **Socratic loop**. The writing is **yours**.

This document is the contract between the three:

1. The site holds the ladder, the skills, the question bank and the progress state.
2. The tutor runs the session, asks one question at a time, and gives you the complete material you
   need — glossary senses, concept explanation, derivation, code, lab steps, questions, answers,
   rubrics and sources.
3. You rewrite that material in your own words and publish it. The site never publishes generated
   prose as final copy.

The goal is not "finish the reading." The goal is to make the skill map say you are done.

---

## 1. The map

Every skill is tracked 0–5:

```
0 unaware · 1 heard of it · 2 can follow along · 3 can do with help
4 can do independently · 5 can teach it / handle edge cases
```

The default target is **4**. A course can set **5** for full mastery.

A level is earned, not given:

- **2 independent passes** at that level, from different questions.
- At least one pass should be unprompted recall or a transfer question, not a repeat immediately
  after the answer was shown. The site enforces the two distinct passes; the tutor enforces the
  unprompted/transfer check before it calls a level earned.
- **Level 5** also needs a `teach` question and a `debug`/`apply` edge case.
- A vague or partly-correct answer is not a pass. The tutor probes until it knows what you actually
  understand.

Spaced review uses growing intervals: 1, 3, 7, 21 and 60 days. A failed review puts the skill at
risk and schedules it again tomorrow. The display drops one level until you recover it.

A course is complete only when:

- every lesson is done,
- every core skill is at the course target,
- the final mixed assessment is passed.

Reading every page is not completion.

---

## 2. The session loop

A lesson is one sitting. The tutor runs it in this order:

### Before

- Show the skill map and the current focus.
- State the one objective for the session.
- Ask 2–3 quick recall questions from earlier skills. This is spaced review, not a warm-up ritual.
- If the lesson is a diagnostic, ask 3–5 questions across the course skills, easiest to hardest. Do
  not teach before the diagnostic; it is placement, not a test.

### During

1. **Encounter** — a short concept, with definitions and notation. Keep it to one idea.
2. **Predict** — ask what happens before revealing the result. The learner commits to an answer.
3. **Derive / explain** — one question at a time. No hints unless asked. After 2–3 failed attempts,
   explain directly, then re-test from a different angle.
4. **Do** — a code snippet, a measurement, a lab step or a widget interaction. Ask the learner to
   predict the output before running it.
5. **Transfer** — a new case, a debug question, or a "what breaks if…" question.
6. **Teach-back** — for level 5, explain the idea to a peer in under 150 words.
7. **Reflect** — one line: what surprised you, what did you miss, what would you test next?

### After

- Mark each question honestly: got it / partly / not yet.
- Update the skill map.
- If a level changed, show the map.
- Schedule the review. Do not ask "do you want to review?"; the schedule owns that.
- Hand over the rewritten material for the next session.

---

## 3. The content kit

For every session, the tutor gives you a complete kit. You rewrite it; you do not have to invent the
structure or hunt for the code.

```md
## Session kit — <course> / <module> / <lesson>

### 1. Objective
One sentence: what the learner can do at the end.

### 2. Glossary senses
For each term:
- term:
- qualifier:
- one-sentence definition:
- notation / formula:
- aliases:
- related senses:
- sources:

### 3. Concept draft
A complete explanation in sections:
- definitions and notation
- assumptions
- derivation or result
- cost / complexity
- numerical and implementation notes
- failure modes
- what this changes in the engine

### 4. Worked example
A concrete input, the steps, the output, and the assumption that makes it valid.

### 5. Code
A short, runnable snippet with:
- language and filename
- what it does
- expected output
- one thing to change and predict

### 6. Lab / exercise
Goal, setup, steps, checkpoints, what to record, safety note.

### 7. Question bank
For each question:
- id:
- type: recall | predict | explain | apply | debug | teach
- level: 1–5
- prompt:
- hints (questions, not answers):
- model answer:
- rubric:
- source:

### 8. Sources
Links and what each one supports.

### 9. Rewrite targets
The 5–8 sentences or paragraphs that must be in your own words before publishing.
```

The kit is deliberately complete. The point is to remove "I don't know what to write" friction, not
to remove the writing. You rewrite the concept, the explanations, the code comments and the lab
steps. The tutor's draft is scaffolding.

### What the tutor does not do

- It does not publish generated prose as final copy.
- It does not invent citations. A source must be real and checked.
- It does not copy copyrighted text or figures.
- It does not claim you understand something you did not say.
- It does not mark a level from one correct answer.
- It does not hide the answer forever. After 2–3 honest attempts, it teaches directly and re-tests.

---

## 4. Using the site during a session

1. Open the course: `/courses/<course>/`.
2. Read the skill map and the target. The tutor starts at the diagnostic or at the first skill below
   target.
3. Open the lesson. Read the concept, then answer the checks one at a time.
4. Mark each answer honestly. The site records evidence and schedules the next review.
5. The site keeps the current lesson and review state in this browser.
6. The tutor can read `/api/courses/<course>.json` and `/api/questions.json` for the full manifest.
7. The review page brings earlier questions back when they are due.

There is no separate progress screen. State lives in the browser and is never sent anywhere by the
site.

### Self-checked vs tutor-verified

The site cannot tell whether your free-response answer was actually right; you mark it. A tutor can
verify it. Keep that distinction honest:

- self-checked evidence is useful for practice;
- tutor-verified evidence is stronger;
- the final assessment should be tutor-verified or done without notes.

The static bundle contains the answers. Do not treat the site as a secure exam.

---

## 5. How the tutor starts a course

At the start of a course, the tutor:

1. Reads the course manifest and skill map.
2. Runs a 3–5 question diagnostic across the skills. The diagnostic is placement, not a gate.
3. Shows the initial map with provisional levels.
4. Proposes a starting module. The learner can override.
5. Starts the first session with one question, not a lecture.

The diagnostic does not earn levels. It only tells the tutor where to start.

---

## 6. Parallel courses

Inference is the first ladder, but you can run another course in parallel when the mood changes.
The rules are:

- Keep one **primary** course in focus for the week.
- A parallel course must not require a skill you have not started, unless you accept the readiness
  warning.
- The review queue is global: it brings back skills from every course. Do not ignore it for weeks.
- The skill map is per course, but the skills are global. A maths skill earned in one course counts
  in another.

A good parallel pair is **Inference + Rust** (theory + systems) or **Inference + Proofs** (applied +
theory). Do not run three new courses at once.

---

## 7. Commands you can use

- **"show progress"** — render the skill map and the current focus.
- **"harder" / "easier"** — adjust the difficulty of the next question, not the target.
- **"just tell me"** — override Socratic mode for the current question only.
- **"save state"** — emit a compact block: course, skill map, misconceptions, what was covered.
- **"resume from: …"** — restore that block and continue.
- **"give me the kit"** — produce the full session kit for the next lesson.
- **"audit this"** — check a concept/lab for missing definitions, assumptions, failure modes or
  sources.
- **"what's due?"** — list the review queue.


---

## 8. The first course

The first real course is **Inference from Zero**. The repo starts empty; the course is built from
the session kits and your writing. The outline is in **[CONTENT_PLAN.md](./CONTENT_PLAN.md)**.

The rule for the first course is the same as for the site: one rung at a time. Do not write Act VII
before Act I works. Do not publish a skill map with skills that have no questions. Do not add a lab
that has no checkpoint.

The course is done when a learner can:

- explain prefill and decode without mixing the metrics,
- measure TTFT and TPOT and state the workload,
- reason about the roofline and the KV cache,
- read a serving benchmark without confusing throughput with user experience,
- defend the trade-offs in an optimisation.

That is the target. The skill map decides when you are there.
