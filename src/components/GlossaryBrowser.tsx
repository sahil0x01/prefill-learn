import { useMemo, useState } from 'preact/hooks';
import type { Subject } from '../data/subjects';

export interface GlossaryItem {
  id: string;
  url: string;
  term: string;
  qualifier?: string;
  subject: string;
  subjectTitle: string;
  summary: string;
  aliases: string[];
}
export interface GlossaryGroupView {
  key: string;
  term: string;
  senses: GlossaryItem[];
}

interface Props {
  groups: GlossaryGroupView[];
  subjects: Subject[];
}

export default function GlossaryBrowser({ groups, subjects }: Props) {
  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groups
      .map((group) => ({
        ...group,
        senses: group.senses.filter((sense) => {
          if (subject !== 'all' && sense.subject !== subject) return false;
          if (!q) return true;
          return (
            sense.term.toLowerCase().includes(q) ||
            (sense.qualifier ?? '').toLowerCase().includes(q) ||
            sense.summary.toLowerCase().includes(q) ||
            sense.aliases.some((a) => a.toLowerCase().includes(q))
          );
        }),
      }))
      .filter((group) => group.senses.length > 0);
  }, [groups, query, subject]);

  const letters = useMemo(() => {
    const set = new Set(filtered.map((g) => g.term[0]?.toUpperCase()).filter(Boolean));
    return [...set].sort();
  }, [filtered]);

  return (
    <div class="glossary-browser">
      <div class="glossary-browser__toolbar">
        <label class="library__search">
          <span class="nf-label">Search the glossary</span>
          <input
            type="search"
            value={query}
            placeholder="Term, alias, or definition…"
            onInput={(e) => setQuery(e.currentTarget.value)}
          />
        </label>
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
      </div>

      {filtered.length === 0 ? (
        <div class="empty-state">
          <strong>No terms match.</strong>
          Clear the search or choose another subject.
        </div>
      ) : (
        <>
          <nav class="letters" aria-label="Jump to a letter">
            {letters.map((letter) => <a href={`#letter-${letter}`}>{letter}</a>)}
          </nav>
          {letters.map((letter) => (
            <section class="glossary-letter" id={`letter-${letter}`} key={letter}>
              <h2 class="glossary-letter__head">{letter}</h2>
              <dl class="glossary-list">
                {filtered
                  .filter((g) => g.term[0]?.toUpperCase() === letter)
                  .map((group) => (
                    <div class="glossary-entry" id={`term-${group.key.replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`} key={group.key}>
                      <dt>{group.term}</dt>
                      <dd>
                        {group.senses.map((sense) => (
                          <a class="glossary-sense card3d card3d--small" href={sense.url} data-subject={sense.subject}>
                            <span class="glossary-sense__meta">
                              {sense.qualifier && <span class="badge">{sense.qualifier}</span>}
                              <span class="subject-tab">{sense.subjectTitle}</span>
                            </span>
                            <span class="glossary-sense__sum">{sense.summary}</span>
                          </a>
                        ))}
                      </dd>
                    </div>
                  ))}
              </dl>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
