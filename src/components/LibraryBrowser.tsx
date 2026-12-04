import { useMemo, useState } from 'preact/hooks';
import type { GraphNode } from '../lib/graph';
import type { Subject } from '../data/subjects';

interface Props {
  items: GraphNode[];
  subjects: Subject[];
}

const KIND_LABEL: Record<string, string> = {
  concepts: 'Concept',
  labs: 'Lab',
  widgets: 'Widget',
};

export default function LibraryBrowser({ items, subjects }: Props) {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<'all' | 'concepts' | 'labs' | 'widgets'>('all');
  const [subject, setSubject] = useState('all');

  const counts = useMemo(() => {
    const out: Record<string, number> = { all: items.length, concepts: 0, labs: 0, widgets: 0 };
    for (const item of items) out[item.kind] = (out[item.kind] ?? 0) + 1;
    return out;
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (kind !== 'all' && item.kind !== kind) return false;
      if (subject !== 'all' && !item.subjects.includes(subject)) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [items, kind, subject, query]);

  return (
    <div class="library">
      <div class="library__toolbar">
        <label class="library__search">
          <span class="nf-label">Filter the library</span>
          <input
            type="search"
            value={query}
            placeholder="Search titles, summaries, tags…"
            onInput={(e) => setQuery(e.currentTarget.value)}
          />
        </label>
        <div class="library__chips" aria-label="Filter by kind">
          {(['all', 'concepts', 'labs', 'widgets'] as const).map((value) => (
            <button
              type="button"
              class={`chip${kind === value ? ' is-on' : ''}`}
              onClick={() => setKind(value)}
            >
              {value === 'all' ? 'All' : KIND_LABEL[value]}
              <span>{counts[value] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      <div class="library__subjects" aria-label="Filter by subject">
        <button type="button" class={`chip${subject === 'all' ? ' is-on' : ''}`} onClick={() => setSubject('all')}>
          Every subject
        </button>
        {subjects.map((s) => (
          <button
            type="button"
            class={`chip${subject === s.id ? ' is-on' : ''}`}
            data-subject={s.id}
            onClick={() => setSubject(s.id)}
          >
            <span class="chip__dot"></span>
            {s.title}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div class="empty-state">
          <strong>No entries match.</strong>
          Try a different filter, or clear the search.
        </div>
      ) : (
        <ol class="library__list">
          {filtered.map((item) => (
            <li>
              <a class="library__row" href={item.url} data-subject={item.primarySubject} data-preview={item.id}>
                <span class="library__kind nf-label">{KIND_LABEL[item.kind]}</span>
                <span class="library__body">
                  <span class="library__title">{item.title}</span>
                  <span class="library__sum">{item.summary}</span>
                  <span class="library__tags">
                    {item.subjects.map((id) => {
                      const s = subjects.find((x) => x.id === id);
                      return s ? <span class="subject-tab" data-subject={id}>{s.title}</span> : null;
                    })}
                    {item.tags.map((t) => <span class="library__tag">#{t}</span>)}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ol>
      )}
      <p class="library__count nf-label">{filtered.length} of {items.length} entries</p>
    </div>
  );
}
