import type { APIRoute } from 'astro';
import { courseManifests, courseViews } from '../../lib/curriculum';

export const GET: APIRoute = async () => {
  const views = await courseViews();
  const manifests = await courseManifests();
  const byId = new Map(views.map((v) => [v.id, v]));
  const out = manifests.map((m) => {
    const view = byId.get(m.id)!;
    return {
      ...m,
      mode: view.data.mode,
      level: view.data.level,
      time: view.data.time,
      summary: view.data.summary,
      outcomes: view.data.outcomes,
      modules: view.data.modules,
      draft: view.data.draft,
    };
  });
  return new Response(JSON.stringify(out, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
