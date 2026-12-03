import { getCollection, type CollectionEntry } from 'astro:content';
import { topics } from '../data/topics';

export const KINDS = ['notes', 'widgets', 'projects'] as const;
export type Kind = (typeof KINDS)[number];
export type Entry = CollectionEntry<Kind>;

export const KIND_LABEL: Record<Kind, string> = {
  notes: 'Note',
  widgets: 'Widget',
  projects: 'Project',
};

export interface GraphNode {
  id: string;
  kind: Kind;
  title: string;
  summary: string;
  url: string;
  tags: string[];
  topic: string;
  order?: number;
}

export type EdgeType = 'requires' | 'related' | 'mentions';
export interface GraphEdge {
  from: string;
  to: string;
  type: EdgeType;
}

export interface Graph {
  nodes: Map<string, GraphNode>;
  edges: GraphEdge[];
  entries: Map<string, Entry>;
}

const WIKI = /\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g;
let cached: Promise<Graph> | undefined;
let cachedAll: Promise<Map<string, Entry>> | undefined;

/** Strip code and math so `[[...]]` inside them is not treated as a wiki link. */
function proseOnly(md: string): string {
  return md
    .replace(/^[ \t]*(```|~~~)[\s\S]*?^[ \t]*\1[^\n]*$/gm, '')
    .replace(/`[^`\n]*`/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\$\$[\s\S]*?\$\$/g, '')
    // Inline math, using remark-math's delimiter rules so "$10 and $20" stays prose.
    .replace(/\$(?=\S)([^$\n]*?[^$\s])\$(?!\d)/g, '');
}

async function loadAll(): Promise<Map<string, Entry>> {
  const lists = await Promise.all(KINDS.map((k) => getCollection(k)));
  const all = new Map<string, Entry>();
  for (const entry of lists.flat()) {
    if (all.has(entry.id)) throw new Error(`Duplicate id "${entry.id}"`);
    all.set(entry.id, entry);
  }
  return all;
}

function getAll() {
  // In dev, reload on every request so new files and edits show up.
  if (import.meta.env.DEV) return loadAll();
  cachedAll ??= loadAll();
  return cachedAll;
}

async function build(): Promise<Graph> {
  const all = await getAll();
  const entries = new Map<string, Entry>();
  const nodes = new Map<string, GraphNode>();
  const drafts = new Set<string>();
  for (const [id, entry] of all) {
    if (entry.data.draft) drafts.add(id);
    if (entry.data.draft && !import.meta.env.DEV) continue;
    if (!topics.some((t) => t.id === entry.data.topic))
      throw new Error(
        `"${id}" has unknown topic "${entry.data.topic}". Add it to src/data/topics.ts or use one of: ${topics.map((t) => t.id).join(', ')}`,
      );
    entries.set(id, entry);
    nodes.set(id, {
      id,
      kind: entry.collection,
      title: entry.data.title,
      summary: entry.data.summary,
      url: `/${entry.collection}/${id}/`,
      tags: entry.data.tags,
      topic: entry.data.topic,
      order: entry.data.order,
    });
  }

  const edges: GraphEdge[] = [];
  const seen = new Set<string>();
  const add = (from: string, to: string, type: EdgeType, where: string) => {
    if (!nodes.has(to)) {
      if (drafts.has(to))
        throw new Error(
          `"${from}" ${where} "${to}", which is still a draft. Publish it or remove the reference.`,
        );
      throw new Error(`"${from}" ${where} unknown id "${to}"`);
    }
    if (from === to || seen.has(`${from}>${to}`)) return;
    seen.add(`${from}>${to}`);
    edges.push({ from, to, type });
  };
  for (const [id, entry] of entries) {
    for (const to of entry.data.requires) add(id, to, 'requires', 'requires');
    for (const to of entry.data.related) add(id, to, 'related', 'is related to');
    for (const m of proseOnly(entry.body ?? '').matchAll(WIKI)) add(id, m[1].trim(), 'mentions', 'links to');
  }
  return { nodes, edges, entries };
}

export function getGraph() {
  // Cache for the whole production build; rebuild per request in dev so new
  // and edited files show up without restarting the server.
  if (import.meta.env.DEV) return build();
  cached ??= build();
  return cached;
}

/** What this entry points to, grouped by edge type. */
export async function outgoing(id: string) {
  const g = await getGraph();
  const pick = (type: EdgeType) =>
    g.edges.filter((e) => e.from === id && e.type === type).map((e) => g.nodes.get(e.to)!);
  return { requires: pick('requires'), related: pick('related') };
}

/** Entries that point to this one, of any edge type. */
export async function backlinks(id: string) {
  const g = await getGraph();
  const from = new Set(g.edges.filter((e) => e.to === id).map((e) => e.from));
  return [...from].map((f) => g.nodes.get(f)!).sort((a, b) => a.title.localeCompare(b.title));
}

/** Entries that list this one in `requires`; the inverse of "Before this". */
export async function unlocks(id: string) {
  const g = await getGraph();
  return g.edges
    .filter((e) => e.to === id && e.type === 'requires')
    .map((e) => g.nodes.get(e.from)!)
    .sort((a, b) => a.title.localeCompare(b.title));
}

export interface LocalNeighbor {
  node: GraphNode;
  type: EdgeType;
}

export interface LocalGraphData {
  current: GraphNode;
  neighbors: LocalNeighbor[];
  total: number;
}

const RELATION_RANK: Record<EdgeType, number> = { requires: 0, related: 1, mentions: 2 };

/** One-hop neighborhood for the local graph panel. */
export async function localGraph(id: string, limit = 6): Promise<LocalGraphData> {
  const g = await getGraph();
  const current = g.nodes.get(id);
  if (!current) throw new Error(`Unknown id "${id}"`);

  const found = new Map<string, EdgeType>();
  for (const edge of g.edges) {
    if (edge.from !== id && edge.to !== id) continue;
    const other = edge.from === id ? edge.to : edge.from;
    if (other === id) continue;
    const previous = found.get(other);
    if (!previous || RELATION_RANK[edge.type] < RELATION_RANK[previous]) {
      found.set(other, edge.type);
    }
  }

  const total = found.size;
  const neighbors = [...found.entries()]
    .map(([nid, type]) => ({ node: g.nodes.get(nid)!, type }))
    .sort(
      (a, b) =>
        RELATION_RANK[a.type] - RELATION_RANK[b.type] || a.node.title.localeCompare(b.node.title),
    )
    .slice(0, limit);

  return { current, neighbors, total };
}

export async function resolve(id: string) {
  const g = await getGraph();
  const node = g.nodes.get(id);
  if (!node) throw new Error(`Unknown id "${id}"`);
  return node;
}

export interface PathStep extends GraphNode {
  /** False when the entry is still a draft in the built site. */
  published: boolean;
}

/** Path steps, including drafts so the page can show them as coming soon. */
export async function pathSteps(ids: string[]): Promise<PathStep[]> {
  const g = await getGraph();
  const all = await getAll();
  return ids.map((id) => {
    const node = g.nodes.get(id);
    if (node) return { ...node, published: true };
    const entry = all.get(id);
    if (!entry) throw new Error(`Step "${id}" doesn't match any note, widget or project`);
    return {
      id,
      kind: entry.collection,
      title: entry.data.title,
      summary: entry.data.summary,
      url: `/${entry.collection}/${id}/`,
      tags: entry.data.tags,
      topic: entry.data.topic,
      order: entry.data.order,
      published: false,
    };
  });
}

export interface IndexChapter {
  number: number;
  id: string;
  title: string;
  items: (GraphNode & { number: string })[];
}

/** The numbered index: chapters in topics.ts order, entries by `order` then title. */
export async function getIndex(): Promise<IndexChapter[]> {
  const { nodes } = await getGraph();
  const all = [...nodes.values()];
  return topics
    .map((t) => ({
      id: t.id,
      title: t.title,
      items: all
        .filter((n) => n.topic === t.id)
        .sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || a.title.localeCompare(b.title)),
    }))
    .filter((c) => c.items.length > 0)
    .map((c, i) => ({
      ...c,
      number: i + 1,
      items: c.items.map((n, j) => ({ ...n, number: `${i + 1}.${j + 1}` })),
    }));
}
