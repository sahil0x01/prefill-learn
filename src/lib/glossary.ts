import { getCollection, type CollectionEntry } from 'astro:content';
import { subjectIds, subjectTitle } from '../data/subjects';
import { getGraph, isVisible, proseOnly } from './graph';
import { getModel } from './curriculum';

export type GlossaryEntry = CollectionEntry<'glossary'>;

let cached: Promise<Map<string, GlossaryEntry>> | undefined;

async function load(): Promise<Map<string, GlossaryEntry>> {
  const all = await getCollection('glossary');
  const visible = all.filter(isVisible);
  const byId = new Map<string, GlossaryEntry>();
  for (const entry of visible) {
    if (byId.has(entry.id)) throw new Error(`Duplicate glossary id "${entry.id}"`);
    if (!subjectIds.includes(entry.data.subject)) {
      throw new Error(
        `Glossary "${entry.id}" has unknown subject "${entry.data.subject}". Use one of: ${subjectIds.join(', ')}`,
      );
    }
    byId.set(entry.id, entry);
  }
  for (const entry of visible) {
    for (const related of entry.data.related) {
      if (!byId.has(related)) {
        throw new Error(`Glossary "${entry.id}" is related to unknown term "${related}"`);
      }
    }
  }

  // A published page must not link to an unpublished sense.
  const [graph, model] = await Promise.all([getGraph(), getModel()]);
  const termLink = /\[\[term:([^\]|]+)/g;
  const check = (label: string, body: string) => {
    for (const match of body.matchAll(termLink)) {
      const id = match[1].trim();
      if (!byId.has(id)) {
        throw new Error(`"${label}" links to unpublished or unknown glossary term "${id}"`);
      }
    }
  };
  for (const entry of graph.entries.values()) check(entry.id, proseOnly(entry.body ?? ''));
  for (const view of model.views.values()) {
    for (const lesson of view.lessons) check(lesson.id, proseOnly(lesson.body ?? ''));
  }

  return byId;
}

export function glossaryMap() {
  if (import.meta.env.DEV) return load();
  cached ??= load();
  return cached;
}

export async function glossaryEntries(): Promise<GlossaryEntry[]> {
  return [...(await glossaryMap()).values()].sort((a, b) => {
    const byTerm = a.data.term.localeCompare(b.data.term, undefined, { sensitivity: 'base' });
    return byTerm || (a.data.qualifier ?? '').localeCompare(b.data.qualifier ?? '');
  });
}

export async function glossaryEntry(id: string): Promise<GlossaryEntry | undefined> {
  return (await glossaryMap()).get(id);
}

export interface GlossarySense {
  id: string;
  url: string;
  term: string;
  qualifier?: string;
  subject: string;
  subjectTitle: string;
  summary: string;
  aliases: string[];
  entry: GlossaryEntry;
}

export function sense(entry: GlossaryEntry): GlossarySense {
  return {
    id: entry.id,
    url: `/glossary/${entry.id}/`,
    term: entry.data.term,
    qualifier: entry.data.qualifier,
    subject: entry.data.subject,
    subjectTitle: subjectTitle(entry.data.subject),
    summary: entry.data.summary,
    aliases: entry.data.aliases,
    entry,
  };
}

export interface GlossaryGroup {
  key: string;
  term: string;
  senses: GlossarySense[];
}

/** Group senses under one display term: Entropy (information) + Entropy (security). */
export async function glossaryGroups(): Promise<GlossaryGroup[]> {
  const entries = await glossaryEntries();
  const groups = new Map<string, GlossaryGroup>();
  for (const entry of entries) {
    const term = entry.data.term.trim();
    const key = term.toLocaleLowerCase();
    const group = groups.get(key) ?? { key, term, senses: [] };
    group.senses.push(sense(entry));
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => a.term.localeCompare(b.term));
}

export async function glossaryForSubject(subject: string): Promise<GlossaryEntry[]> {
  return (await glossaryEntries()).filter((e) => e.data.subject === subject);
}

export async function glossaryCounts(): Promise<Record<string, number>> {
  const entries = await glossaryEntries();
  return entries.reduce<Record<string, number>>((acc, entry) => {
    acc[entry.data.subject] = (acc[entry.data.subject] ?? 0) + 1;
    return acc;
  }, {});
}

export interface TermUsage {
  concepts: number;
  labs: number;
  widgets: number;
  courses: { id: string; title: string; lessons: string[] }[];
}

/** Where a sense is explicitly linked with [[term:id]]. */
export async function termUsage(id: string): Promise<TermUsage> {
  const [graph, model] = await Promise.all([getGraph(), getModel()]);
  const needle = new RegExp(`\\[\\[term:${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\||\\]\\])`);
  const usage: TermUsage = { concepts: 0, labs: 0, widgets: 0, courses: [] };

  for (const node of graph.nodes.values()) {
    const entry = graph.entries.get(node.id);
    if (entry && needle.test(proseOnly(entry.body ?? ''))) {
      if (node.kind === 'concepts') usage.concepts++;
      if (node.kind === 'labs') usage.labs++;
      if (node.kind === 'widgets') usage.widgets++;
    }
  }

  for (const view of model.views.values()) {
    const lessons = view.lessons.filter((lesson) => needle.test(proseOnly(lesson.body ?? '')));
    if (lessons.length) {
      usage.courses.push({ id: view.id, title: view.data.title, lessons: lessons.map((l) => l.id) });
    }
  }
  return usage;
}

/** A build-time report: terms that are defined but never linked. */
export async function unusedTerms(): Promise<GlossarySense[]> {
  const senses = await Promise.all((await glossaryEntries()).map(sense));
  const out: GlossarySense[] = [];
  for (const s of senses) {
    const usage = await termUsage(s.id);
    if (!usage.concepts && !usage.labs && !usage.widgets && !usage.courses.length) out.push(s);
  }
  return out;
}
