import type { APIRoute } from 'astro';
import {
  courseQuestions,
  courseViews,
  courseManifest,
  type CourseView,
} from '../../../lib/curriculum';

export async function getStaticPaths() {
  const views = await courseViews();
  return views.map((view) => ({ params: { id: view.id }, props: { view } }));
}

export const GET: APIRoute = async ({ props }) => {
  const { view } = props as { view: CourseView };
  const questions = await courseQuestions(view);
  const manifest = courseManifest(view);
  const out = {
    ...manifest,
    mode: view.data.mode,
    level: view.data.level,
    time: view.data.time,
    summary: view.data.summary,
    outcomes: view.data.outcomes,
    modules: view.data.modules,
    prerequisites: view.data.prerequisites,
    draft: view.data.draft,
    skills: manifest.skills.map((skill) => ({
      ...skill,
      levels: view.skills.find((s) => s.data.id === skill.id)?.data.levels,
      questions: questions.filter((q) => q.skillId === skill.id),
    })),
    lessons: view.lessons.map((lesson) => ({
      id: lesson.id,
      title: lesson.data.title,
      summary: lesson.data.summary,
      module: lesson.data.module,
      order: lesson.data.order,
      mode: lesson.data.mode,
      type: lesson.data.type,
      skills: lesson.data.skills,
      questions: lesson.data.questions,
      minutes: lesson.data.minutes,
      url: `/courses/${view.id}/${lesson.id}/`,
    })),
  };
  return new Response(JSON.stringify(out, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
