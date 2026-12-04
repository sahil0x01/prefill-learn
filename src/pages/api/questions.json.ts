import type { APIRoute } from 'astro';
import { allQuestions, courseViews, lessonUrl } from '../../lib/curriculum';

export const GET: APIRoute = async () => {
  const views = await courseViews();
  const origin = new Map<string, { courseId: string; courseTitle: string; lessonId: string; lessonTitle: string; lessonUrl: string }>();
  for (const view of views) {
    for (const lesson of view.lessons) {
      for (const qid of lesson.data.questions) {
        if (!origin.has(qid)) {
          origin.set(qid, {
            courseId: view.id,
            courseTitle: view.data.title,
            lessonId: lesson.id,
            lessonTitle: lesson.data.title,
            lessonUrl: lessonUrl(view.id, lesson.id),
          });
        }
      }
    }
  }
  const questions = (await allQuestions()).map((q) => ({ ...q, ...origin.get(q.id) }));
  return new Response(JSON.stringify(questions, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
