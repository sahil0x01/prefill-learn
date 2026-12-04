import type { APIRoute } from 'astro';
import { courseViews, courseManifest } from '../lib/curriculum';
import { subjects } from '../data/subjects';
import { glossaryEntries, sense } from '../lib/glossary';
import { libraryNodes } from '../lib/graph';

export const GET: APIRoute = async ({ site }) => {
  const views = await courseViews();
  const library = await libraryNodes();
  const glossary = await glossaryEntries();
  const base = site ?? new URL('https://learn.prefill.here');

  const lines = [
    '# Prefill Learn',
    '',
    '> A field guide to the computing stack, starting with inference engineering: prefill, decode, the KV cache, rooflines, batching and serving. The site starts with one subject, Inference. Courses are ladders from 0 to mastery; concepts, labs, widgets and glossary terms are reusable library entries.',
    '',
    '## How it works',
    '',
    'Each course declares 4-10 skills. A skill is tracked 0-5: unaware, heard of it, can follow along, can do with help, can do independently, can teach. A level is earned with two independent checks; spaced reviews keep it honest. Course completion requires every skill at the target and a final assessment.',
    '',
    '## Subjects',
    '',
    ...subjects.map((s) => `- ${s.title}: ${base}subjects/${s.id}/ — ${s.blurb}`),
    '',
    '## Courses',
    '',
    ...(views.length
      ? views.map((v) => {
          const m = courseManifest(v);
          return `- ${v.data.title}: ${base}courses/${v.id}/ — ${v.data.summary} (${v.data.mode}, target ${v.data.target}/5, ${m.lessons.length} lessons)`;
        })
      : ['- No courses published yet.']),
    '',
    '## Library',
    '',
    ...(library.length
      ? library.map((n) => `- ${n.title}: ${base}${n.url.slice(1)} — ${n.summary}`)
      : ['- No library entries published yet.']),
    '',
    '## Glossary',
    '',
    ...(glossary.length
      ? glossary.map((e) => {
          const s = sense(e);
          return `- ${s.term}${s.qualifier ? ` (${s.qualifier})` : ''}: ${base}${s.url.slice(1)} — ${s.summary}`;
        })
      : ['- No glossary terms published yet.']),
    '',
    '## Machine-readable',
    '',
    `- Courses: ${base}api/courses.json`,
    `- Questions: ${base}api/questions.json`,
    `- Each course: ${base}api/courses/<course-id>.json`,
    '',
    'The site is human-written. Drafts are local development fixtures and are not published.',
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
