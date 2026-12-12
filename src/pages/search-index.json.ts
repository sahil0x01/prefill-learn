import type { APIRoute } from 'astro';
import { render } from 'astro:content';
import { allSeries } from '../lib/series';

/** Every lesson's title, summary and headings: the palette's lesson list, and its search before Pagefind has an index. */
export const GET: APIRoute = async () => {
  const series = await allSeries();
  const lessons = await Promise.all(
    series.flatMap((s) =>
      s.lessons.map(async (l) => ({
        key: l.key,
        url: l.url,
        n: l.n,
        title: l.data.title,
        summary: l.data.summary,
        series: s.data.title,
        part: l.part.title,
        concepts: l.data.concepts,
        headings: (await render(l.entry)).headings.filter((h) => h.depth < 4).map((h) => ({ text: h.text, slug: h.slug })),
      })),
    ),
  );
  return Response.json(lessons);
};
