import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getGraph } from '../lib/graph';
import { glossaryEntries, sense } from '../lib/glossary';

export async function GET(context: APIContext) {
  const { entries } = await getGraph();
  const items = [
    ...[...entries.values()]
      .filter((entry) => entry.data.date)
      .map((entry) => ({
        title: entry.data.title,
        description: entry.data.summary,
        link: `/${entry.collection}/${entry.id}/`,
        pubDate: entry.data.date!,
      })),
    ...(await glossaryEntries())
      .filter((entry) => entry.data.date)
      .map((entry) => {
        const s = sense(entry);
        return {
          title: s.term + (s.qualifier ? ` (${s.qualifier})` : ''),
          description: s.summary,
          link: s.url,
          pubDate: entry.data.date!,
        };
      }),
  ].sort((a, b) => +b.pubDate - +a.pubDate);

  return rss({
    title: 'Prefill Learn',
    description: 'A field guide to the computing stack.',
    site: context.site ?? new URL('https://learn.prefill.here'),
    items,
    customData: '<language>en</language>',
  });
}
