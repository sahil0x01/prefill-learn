import type { APIRoute } from 'astro';
import { getGraph } from '../lib/graph';
import { glossaryEntries, sense } from '../lib/glossary';
import { courseViews } from '../lib/curriculum';

// Prerendered at build: id -> data for hover previews and dev search.
export const GET: APIRoute = async () => {
  const { nodes } = await getGraph();
  const out: Record<string, { title: string; summary: string; kind: string; url: string }> = {};
  for (const n of nodes.values()) {
    out[n.id] = { title: n.title, summary: n.summary, kind: n.kind, url: n.url };
  }
  for (const entry of await glossaryEntries()) {
    const s = sense(entry);
    out[`term:${entry.id}`] = {
      title: s.term + (s.qualifier ? ` (${s.qualifier})` : ''),
      summary: s.summary,
      kind: 'glossary',
      url: s.url,
    };
  }
  for (const view of await courseViews()) {
    out[`course:${view.id}`] = {
      title: view.data.title,
      summary: view.data.summary,
      kind: 'course',
      url: `/courses/${view.id}/`,
    };
    for (const lesson of view.lessons) {
      out[`lesson:${view.id}:${lesson.id}`] = {
        title: lesson.data.title,
        summary: lesson.data.summary,
        kind: 'lesson',
        url: `/courses/${view.id}/${lesson.id}/`,
      };
    }
  }
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json' } });
};
