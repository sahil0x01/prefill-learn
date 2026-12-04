import { getCollection, type CollectionEntry } from 'astro:content';
import { subjects, subjectIds, type Subject } from '../data/subjects';
import { isVisible } from './graph';
import { getGraph } from './graph';
import type {
  CourseManifest,
  LearnerQuestion,
  LessonRef,
  QuestionType,
  SkillRef,
} from './learner';

export type CourseEntry = CollectionEntry<'courses'>;
export type LessonEntry = CollectionEntry<'lessons'>;
export type SkillEntry = CollectionEntry<'skills'>;

export interface CourseModule {
  id: string;
  title: string;
  summary?: string;
  lessons: LessonEntry[];
}

export interface CourseView {
  id: string;
  entry: CourseEntry;
  data: CourseEntry['data'];
  subject: Subject;
  skills: SkillEntry[];
  lessons: LessonEntry[];
  modules: CourseModule[];
  mix: { theory: number; practice: number; total: number };
  diagnostic?: LessonEntry;
  assessment?: LessonEntry;
}

interface Model {
  courses: CourseEntry[];
  lessons: LessonEntry[];
  skills: SkillEntry[];
  courseById: Map<string, CourseEntry>;
  lessonById: Map<string, LessonEntry>;
  skillById: Map<string, SkillEntry>;
  questionById: Map<string, LearnerQuestion>;
  views: Map<string, CourseView>;
}

let cached: Promise<Model> | undefined;

const REF = /<(Read|Lab|Widget)\s+id=["']([^"']+)["']/g;

/** Library entries a lesson pulls in. Used for validation and "used in" links. */
export function lessonRefs(body: string): { kind: 'concepts' | 'labs' | 'widgets'; id: string }[] {
  const out: { kind: 'concepts' | 'labs' | 'widgets'; id: string }[] = [];
  for (const m of body.matchAll(REF)) {
    const kind = m[1] === 'Read' ? 'concepts' : m[1] === 'Lab' ? 'labs' : 'widgets';
    out.push({ kind, id: m[2] });
  }
  return out;
}

const TYPE_ORDER: Record<LessonEntry['data']['type'], number> = {
  diagnostic: 0,
  lesson: 1,
  lab: 2,
  review: 3,
  assessment: 9,
};

async function load(): Promise<Model> {
  const [allCourses, allLessons, allSkills, graph] = await Promise.all([
    getCollection('courses'),
    getCollection('lessons'),
    getCollection('skills'),
    getGraph(),
  ]);

  const courses = allCourses.filter(isVisible);
  const courseById = new Map(courses.map((c) => [c.id, c]));
  const lessons = allLessons.filter((l) => isVisible(l) && courseById.has(l.data.course));
  const skillById = new Map<string, SkillEntry>();
  for (const skill of allSkills) {
    if (skillById.has(skill.data.id)) throw new Error(`Duplicate skill id "${skill.data.id}"`);
    skillById.set(skill.data.id, skill);
  }
  const lessonById = new Map(lessons.map((l) => [l.id, l]));

  // Validate skills and questions once.
  const questionById = new Map<string, LearnerQuestion>();
  for (const skill of allSkills) {
    if (!subjectIds.includes(skill.data.subject)) {
      throw new Error(`Skill "${skill.id}" has unknown subject "${skill.data.subject}"`);
    }
    for (const q of skill.data.questions) {
      if (questionById.has(q.id)) {
        throw new Error(`Duplicate question id "${q.id}" (in skill "${skill.data.id}")`);
      }
      questionById.set(q.id, {
        id: q.id,
        skillId: skill.data.id,
        skillTitle: skill.data.title,
        subject: skill.data.subject,
        type: q.type,
        level: q.level,
        prompt: q.prompt,
        hints: q.hints,
        answer: q.answer,
        rubric: q.rubric,
        code: q.code,
        lang: q.lang,
      });
    }
  }

  // Validate courses.
  for (const course of courses) {
    if (!subjectIds.includes(course.data.subject)) {
      throw new Error(
        `Course "${course.id}" has unknown subject "${course.data.subject}". Use one of: ${subjectIds.join(', ')}`,
      );
    }
    if (!course.data.modules.length) throw new Error(`Course "${course.id}" has no modules`);
    const moduleIds = new Set<string>();
    for (const mod of course.data.modules) {
      if (moduleIds.has(mod.id)) throw new Error(`Course "${course.id}" has duplicate module "${mod.id}"`);
      moduleIds.add(mod.id);
    }
    for (const skillId of course.data.skills) {
      if (!skillById.has(skillId)) {
        throw new Error(`Course "${course.id}" references unknown skill "${skillId}"`);
      }
      if (skillById.get(skillId)!.data.subject !== course.data.subject) {
        // Cross-subject skills are allowed only if they are declared as a
        // prerequisite, not as a core skill of this course.
        throw new Error(
          `Course "${course.id}" lists skill "${skillId}" from another subject. Move it to prerequisites.`,
        );
      }
    }
    for (const prereq of course.data.prerequisites) {
      const skill = skillById.get(prereq.skill);
      if (!skill) throw new Error(`Course "${course.id}" requires unknown skill "${prereq.skill}"`);
    }
  }

  // Validate lessons and build the per-course question map.
  for (const lesson of lessons) {
    const course = courseById.get(lesson.data.course)!;
    const module = course.data.modules.find((m) => m.id === lesson.data.module);
    if (!module) {
      throw new Error(
        `Lesson "${lesson.id}" is in module "${lesson.data.module}", which is not listed on course "${course.id}"`,
      );
    }
    for (const skillId of lesson.data.skills) {
      if (!skillById.has(skillId)) {
        throw new Error(`Lesson "${lesson.id}" references unknown skill "${skillId}"`);
      }
      if (!course.data.skills.includes(skillId)) {
        throw new Error(`Lesson "${lesson.id}" uses skill "${skillId}" not declared on course "${course.id}"`);
      }
    }
    for (const questionId of lesson.data.questions) {
      const question = questionById.get(questionId);
      if (!question) {
        throw new Error(`Lesson "${lesson.id}" references unknown question "${questionId}"`);
      }
      if (!course.data.skills.includes(question.skillId)) {
        throw new Error(
          `Lesson "${lesson.id}" includes question "${questionId}" from skill "${question.skillId}", which is not in course "${course.id}"`,
        );
      }
    }
    for (const ref of lessonRefs(lesson.body ?? '')) {
      if (!graph.nodes.has(ref.id)) {
        throw new Error(
          `Lesson "${lesson.id}" embeds unknown or unpublished ${ref.kind.slice(0, -1)} "${ref.id}"`,
        );
      }
    }
  }

  const views = new Map<string, CourseView>();
  for (const course of courses) {
    const courseLessons = lessons
      .filter((l) => l.data.course === course.id)
      .sort((a, b) => {
        const am = course.data.modules.findIndex((m) => m.id === a.data.module);
        const bm = course.data.modules.findIndex((m) => m.id === b.data.module);
        return (
          am - bm ||
          TYPE_ORDER[a.data.type] - TYPE_ORDER[b.data.type] ||
          a.data.order - b.data.order ||
          a.data.title.localeCompare(b.data.title)
        );
      });
    const modules: CourseModule[] = course.data.modules
      .map((m) => ({
        ...m,
        lessons: courseLessons.filter((l) => l.data.module === m.id),
      }))
      .filter((m) => m.lessons.length > 0);
    const theory = courseLessons.filter((l) => l.data.mode === 'theory').length;
    const practice = courseLessons.filter((l) => l.data.mode === 'practice').length;
    views.set(course.id, {
      id: course.id,
      entry: course,
      data: course.data,
      subject: subjects.find((s) => s.id === course.data.subject)!,
      skills: course.data.skills.map((id) => skillById.get(id)!).filter(Boolean),
      lessons: courseLessons,
      modules,
      mix: { theory, practice, total: courseLessons.length },
      diagnostic: courseLessons.find((l) => l.data.type === 'diagnostic'),
      assessment: courseLessons.find((l) => l.data.type === 'assessment'),
    });
  }

  return {
    courses,
    lessons,
    skills: allSkills,
    courseById,
    lessonById,
    skillById,
    questionById,
    views,
  };
}

export function getModel() {
  if (import.meta.env.DEV) return load();
  cached ??= load();
  return cached;
}

export async function courseViews(): Promise<CourseView[]> {
  const model = await getModel();
  return [...model.views.values()].sort(
    (a, b) =>
      subjects.findIndex((s) => s.id === a.data.subject) -
        subjects.findIndex((s) => s.id === b.data.subject) ||
      a.data.title.localeCompare(b.data.title),
  );
}

export async function courseView(id: string): Promise<CourseView | undefined> {
  const model = await getModel();
  return model.views.get(id);
}

export async function coursesForSubject(subject: string): Promise<CourseView[]> {
  return (await courseViews()).filter((c) => c.data.subject === subject);
}

export async function featuredCourse(): Promise<CourseView | undefined> {
  const views = await courseViews();
  return views.find((v) => v.data.featured) ?? views[0];
}

export async function courseQuestionIds(view: CourseView): Promise<string[]> {
  const ids = view.lessons.flatMap((l) => l.data.questions);
  return [...new Set(ids)];
}

export async function courseQuestions(view: CourseView): Promise<LearnerQuestion[]> {
  const model = await getModel();
  return (await courseQuestionIds(view))
    .map((id) => model.questionById.get(id))
    .filter((q): q is LearnerQuestion => Boolean(q));
}

export async function lessonQuestions(lesson: LessonEntry): Promise<LearnerQuestion[]> {
  const model = await getModel();
  return lesson.data.questions
    .map((id) => model.questionById.get(id))
    .filter((q): q is LearnerQuestion => Boolean(q));
}

export async function question(id: string): Promise<LearnerQuestion | undefined> {
  return (await getModel()).questionById.get(id);
}

export async function allQuestions(): Promise<LearnerQuestion[]> {
  const model = await getModel();
  const visibleSkillIds = new Set(model.courses.flatMap((c) => c.data.skills));
  return [...model.questionById.values()].filter((q) => visibleSkillIds.has(q.skillId));
}

const TYPE_LABEL: Record<QuestionType, string> = {
  recall: 'Recall',
  predict: 'Predict',
  explain: 'Explain',
  apply: 'Apply',
  debug: 'Debug',
  teach: 'Teach',
};
export const questionTypeLabel = (type: QuestionType) => TYPE_LABEL[type];

export function lessonUrl(courseId: string, lessonId: string) {
  return `/courses/${courseId}/${lessonId}/`;
}

export function lessonRef(lesson: LessonEntry): LessonRef {
  return {
    id: lesson.id,
    title: lesson.data.title,
    module: lesson.data.module,
    mode: lesson.data.mode,
    type: lesson.data.type,
    skills: lesson.data.skills,
    minutes: lesson.data.minutes,
  };
}

export function skillRefs(view: CourseView): SkillRef[] {
  return view.skills.map((s) => ({
    id: s.data.id,
    title: s.data.title,
    subject: s.data.subject,
    target: view.data.target,
  }));
}

export function courseManifest(view: CourseView): CourseManifest {
  return {
    id: view.id,
    title: view.data.title,
    subject: view.data.subject,
    target: view.data.target,
    skills: skillRefs(view),
    lessons: view.lessons.map(lessonRef),
  };
}

export async function courseManifests(): Promise<CourseManifest[]> {
  return (await courseViews()).map(courseManifest);
}

export async function skillInfo(id: string): Promise<{ id: string; title: string; subject: string } | undefined> {
  const skill = (await getModel()).skillById.get(id);
  return skill ? { id: skill.data.id, title: skill.data.title, subject: skill.data.subject } : undefined;
}

/** Next lesson in course order, skipping an assessment until the end. */
export function nextLesson(view: CourseView, lessonId: string): LessonEntry | undefined {
  const index = view.lessons.findIndex((l) => l.id === lessonId);
  return index >= 0 ? view.lessons[index + 1] : undefined;
}

export function previousLesson(view: CourseView, lessonId: string): LessonEntry | undefined {
  const index = view.lessons.findIndex((l) => l.id === lessonId);
  return index > 0 ? view.lessons[index - 1] : undefined;
}

/** Courses whose lesson bodies embed a library entry. */
export async function usedInCourses(entryId: string): Promise<CourseView[]> {
  const model = await getModel();
  const courseIds = new Set<string>();
  for (const lesson of model.lessons) {
    if (lessonRefs(lesson.body ?? '').some((ref) => ref.id === entryId)) {
      courseIds.add(lesson.data.course);
    }
  }
  return [...courseIds].map((id) => model.views.get(id)!).filter(Boolean);
}

export interface SubjectSummary {
  subject: Subject;
  courses: CourseView[];
  concepts: number;
  labs: number;
  widgets: number;
  lessons: number;
}

export async function subjectSummaries(): Promise<SubjectSummary[]> {
  const [views, graph] = await Promise.all([courseViews(), getGraph()]);
  return subjects.map((subject) => {
    const courses = views.filter((c) => c.data.subject === subject.id);
    const nodes = [...graph.nodes.values()].filter((n) => n.subjects.includes(subject.id));
    return {
      subject,
      courses,
      concepts: nodes.filter((n) => n.kind === 'concepts').length,
      labs: nodes.filter((n) => n.kind === 'labs').length,
      widgets: nodes.filter((n) => n.kind === 'widgets').length,
      lessons: courses.reduce((sum, c) => sum + c.lessons.length, 0),
    };
  });
}
