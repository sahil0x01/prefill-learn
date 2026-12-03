import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getGraph } from '../lib/graph';

export async function GET(context: APIContext) {
  const { entries } = await getGraph();
  const items = [...entries.values()]
    .filter((entry) => entry.data.date)
    .sort((a, b) => +b.data.date! - +a.data.date!)
    .map((entry) => ({
      title: entry.data.title,
      description: entry.data.summary,
      link: `/${entry.collection}/${entry.id}/`,
      pubDate: entry.data.date!,
    }));

  return rss({
    title: 'Prefill Learn',
    description: "What we're learning about building with AI, mostly how to run models fast and cheap.",
    site: context.site ?? new URL('https://learn.prefill.here'),
    items,
    customData: '<language>en</language>',
  });
}
