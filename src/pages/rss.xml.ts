import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { allSeries, pad } from '../lib/series';

export async function GET(context: APIContext) {
  const series = await allSeries();
  const items = series
    .flatMap((s) =>
      s.lessons
        .filter((l) => l.data.date)
        .map((l) => ({
          title: `${s.data.title} · ${pad(l.n, 3)} ${l.data.title}`,
          description: l.data.summary,
          link: l.url,
          pubDate: l.data.date!,
        })),
    )
    .sort((a, b) => +b.pubDate - +a.pubDate);

  return rss({
    title: 'prefill learn',
    description: 'Long, hands-on series on AI systems.',
    site: context.site ?? new URL('https://learn.prefill.here'),
    items,
    customData: '<language>en</language>',
  });
}
