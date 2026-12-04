import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Every library entry is reusable: the same concept can be read in several
// courses, the same lab can be sequenced in more than one ladder. The course
// layer lives in `courses`/`lessons`; it points at these entries instead of
// owning them.
const linkable = {
  title: z.string(),
  /** One sentence. Shown in lists, previews, the graph and course references. */
  summary: z.string(),
  /** Subject ids from src/data/subjects.ts. First one is the primary accent. */
  subjects: z.array(z.string()).min(1),
  tags: z.array(z.string()).default([]),
  /** Library prerequisites, as ids of concepts, labs or widgets. */
  requires: z.array(z.string()).default([]),
  related: z.array(z.string()).default([]),
  /** External references, collected on /bibliography/. */
  sources: z.array(z.object({ title: z.string(), url: z.url() })).default([]),
  /** Publish/update date. Drives Updates and RSS. */
  date: z.coerce.date().optional(),
  /** Last date hardware/version-dependent numbers were checked. */
  verified: z.coerce.date().optional(),
  draft: z.boolean().default(false),
};

/** Atomic explanations: one idea, written to be reused by any course. */
const concepts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/concepts' }),
  schema: z.object(linkable),
});

/** Hands-on build guides and experiments. */
const labs = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/labs' }),
  schema: z.object({
    ...linkable,
    level: z.enum(['beginner', 'intermediate', 'advanced']).default('intermediate'),
    time: z.string().optional(),
    /** Safety/ethics note, especially for security labs. */
    safety: z.string().optional(),
    /** Skills this lab gives evidence for. */
    skills: z.array(z.string()).default([]),
  }),
});

/** Interactive instruments. Each has a page and can be embedded in a lesson. */
const widgets = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/widgets' }),
  schema: z.object({
    ...linkable,
    /** Skills this widget helps practise. */
    skills: z.array(z.string()).default([]),
  }),
});

/**
 * A skill is the unit of mastery: a 0-5 map with a bank of questions.
 * The file id is the global skill id, e.g. `inference.prefill-decode`.
 */
const skills = defineCollection({
  loader: glob({ pattern: '**/*.{yaml,yml}', base: './src/content/skills' }),
  schema: z.object({
    /** Canonical skill id, e.g. `inference.prefill-decode`. */
    id: z.string(),
    title: z.string(),
    subject: z.string(),
    summary: z.string(),
    /** Optional custom descriptors; the site falls back to the generic 0-5 map. */
    levels: z.array(z.string()).length(6).optional(),
    questions: z
      .array(
        z.object({
          id: z.string(),
          type: z.enum(['recall', 'predict', 'explain', 'apply', 'debug', 'teach']),
          /** The level this question gives evidence for. */
          level: z.number().int().min(1).max(5),
          prompt: z.string(),
          hints: z.array(z.string()).default([]),
          answer: z.string(),
          rubric: z.array(z.string()).default([]),
          /** Optional starter code or expected output. */
          code: z.string().optional(),
          lang: z.string().optional(),
        }),
      )
      .default([]),
  }),
});

/**
 * A course is a ladder. It declares its mode, target level, skills and module
 * order; lessons attach to it with frontmatter.
 */
const courses = defineCollection({
  loader: glob({ pattern: '**/*.{yaml,yml}', base: './src/content/courses' }),
  schema: z.object({
    title: z.string(),
    subject: z.string(),
    summary: z.string(),
    mode: z.enum(['theory', 'practice', 'mixed']),
    level: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
    /** Mastery target: 4 = independent, 5 = can teach / handle edge cases. */
    target: z.number().int().min(1).max(5).default(4),
    time: z.string().optional(),
    outcomes: z.array(z.string()).default([]),
    prerequisites: z
      .array(z.object({ skill: z.string(), level: z.number().int().min(0).max(5) }))
      .default([]),
    skills: z.array(z.string()).min(1),
    modules: z.array(
      z.object({
        id: z.string(),
        title: z.string(),
        summary: z.string().optional(),
      }),
    ),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
  }),
});

/** A lesson is one session: read, try, build, answer, reflect. */
const lessons = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/lessons' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    course: z.string(),
    module: z.string(),
    order: z.number().default(1),
    mode: z.enum(['theory', 'practice']),
    type: z.enum(['lesson', 'diagnostic', 'lab', 'review', 'assessment']).default('lesson'),
    skills: z.array(z.string()).default([]),
    /** Question ids from the skill banks, shown one at a time after the reading. */
    questions: z.array(z.string()).default([]),
    minutes: z.number().optional(),
    draft: z.boolean().default(false),
  }),
});

/**
 * Glossary entries are per sense, not per string. "Entropy (information
 * theory)" and "Entropy (security)" are separate entries.
 */
const glossary = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/glossary' }),
  schema: z.object({
    term: z.string(),
    qualifier: z.string().optional(),
    subject: z.string(),
    aliases: z.array(z.string()).default([]),
    summary: z.string(),
    related: z.array(z.string()).default([]),
    sources: z.array(z.object({ title: z.string(), url: z.url() })).default([]),
    date: z.coerce.date().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { concepts, labs, widgets, skills, courses, lessons, glossary };
