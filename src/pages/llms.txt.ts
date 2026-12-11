import type { APIRoute } from 'astro';
import { allSeries, pad } from '../lib/series';

export const GET: APIRoute = async ({ site }) => {
  const base = site ?? new URL('https://learn.prefill.here');
  const series = await allSeries();
  const lines = [
    '# prefill learn',
    '',
    '> Long, hands-on series on AI systems. Each series is split into parts; each lesson teaches one idea, has a goal and a hands-on build, and ends with output the reader can check.',
    '',
  ];
  for (const s of series) {
    lines.push(`## ${s.data.title}`, '', `${base}${s.id}/ — ${s.data.tagline} Finish line: ${s.data.finish}`, '');
    for (const p of s.parts) {
      lines.push(`### Part ${p.n}: ${p.title}`, '', p.summary, '');
      if (!p.lessons.length) lines.push('- No lessons published yet.');
      for (const l of p.lessons) lines.push(`- ${pad(l.n, 3)} ${l.data.title}: ${base}${l.url.slice(1)} — ${l.data.summary}`);
      lines.push('');
    }
  }
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
