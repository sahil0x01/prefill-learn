// Client-safe learner state: no Astro imports, no content collection access.
// The server passes manifests in; components read/write this shape to
// localStorage. The same shape can later be synced to D1 or handed to a tutor.

export type Outcome = 'pass' | 'partial' | 'fail';
export type EvidenceSource = 'lesson' | 'review' | 'diagnostic' | 'tutor';
export type QuestionType = 'recall' | 'predict' | 'explain' | 'apply' | 'debug' | 'teach';

export interface Evidence {
  questionId: string;
  skillId: string;
  type: QuestionType;
  level: number;
  outcome: Outcome;
  source: EvidenceSource;
  at: string;
  note?: string;
}

export interface SkillState {
  evidence: Evidence[];
  lastReviewed?: string;
  nextReview?: string;
  needsReview?: boolean;
}

export interface LessonState {
  status: 'started' | 'done';
  completedAt?: string;
  answers: Record<string, { outcome: Outcome; at: string }>;
}

export interface CourseState {
  startedAt: string;
  lessons: Record<string, LessonState>;
  assessment?: { passed: boolean; at: string };
}

export interface LearnerState {
  version: 1;
  courses: Record<string, CourseState>;
  skills: Record<string, SkillState>;
  history: { at: string; course: string; lesson: string }[];
}

export interface SkillRef {
  id: string;
  title: string;
  subject: string;
  target?: number;
}

export interface LessonRef {
  id: string;
  title: string;
  module: string;
  mode: 'theory' | 'practice';
  type: 'lesson' | 'diagnostic' | 'lab' | 'review' | 'assessment';
  skills: string[];
  minutes?: number;
}

export interface CourseManifest {
  id: string;
  title: string;
  subject: string;
  target: number;
  skills: SkillRef[];
  lessons: LessonRef[];
}

export interface LearnerQuestion {
  id: string;
  skillId: string;
  skillTitle: string;
  subject: string;
  type: QuestionType;
  level: number;
  prompt: string;
  hints: string[];
  answer: string;
  rubric: string[];
  code?: string;
  lang?: string;
  courseId?: string;
  courseTitle?: string;
  lessonId?: string;
  lessonTitle?: string;
  lessonUrl?: string;
}

export const STATE_KEY = 'prefill:learner:v1';
export const STATE_EVENT = 'prefill:learner';
export const GENERIC_LEVELS = [
  'Unaware',
  'Heard of it',
  'Can follow along',
  'Can do with help',
  'Can do independently',
  'Can teach it / handle edge cases',
];

const DAY = 86_400_000;
const REVIEW_DAYS = [0, 1, 3, 7, 21, 60];

export const nowIso = () => new Date().toISOString();
export const isoInDays = (days: number, from = Date.now()) =>
  new Date(from + days * DAY).toISOString();

export function emptyState(): LearnerState {
  return { version: 1, courses: {}, skills: {}, history: [] };
}

export function loadState(): LearnerState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw) as LearnerState;
    if (parsed.version !== 1 || typeof parsed.courses !== 'object' || typeof parsed.skills !== 'object') {
      return emptyState();
    }
    return { ...emptyState(), ...parsed };
  } catch {
    return emptyState();
  }
}

export function saveState(state: LearnerState) {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be disabled; progress still works for this page load.
  }
  window.dispatchEvent(new CustomEvent(STATE_EVENT, { detail: state }));
}

export function resetState() {
  try {
    localStorage.removeItem(STATE_KEY);
  } catch {}
  window.dispatchEvent(new CustomEvent(STATE_EVENT, { detail: emptyState() }));
  return emptyState();
}

export function exportState(state: LearnerState) {
  return JSON.stringify(state, null, 2);
}

export function importState(raw: string): LearnerState {
  const parsed = JSON.parse(raw) as LearnerState;
  if (parsed.version !== 1 || typeof parsed.courses !== 'object' || typeof parsed.skills !== 'object') {
    throw new Error('That does not look like a Prefill Learn progress file.');
  }
  const next: LearnerState = {
    version: 1,
    courses: parsed.courses ?? {},
    skills: parsed.skills ?? {},
    history: Array.isArray(parsed.history) ? parsed.history : [],
  };
  saveState(next);
  return next;
}

function clone(state: LearnerState): LearnerState {
  return structuredClone(state);
}

function ensureCourse(state: LearnerState, courseId: string): CourseState {
  state.courses[courseId] ??= { startedAt: nowIso(), lessons: {} };
  return state.courses[courseId];
}

function ensureSkill(state: LearnerState, skillId: string): SkillState {
  state.skills[skillId] ??= { evidence: [] };
  state.skills[skillId].evidence ??= [];
  return state.skills[skillId];
}

/** A level is earned by two distinct passes at that level; level 5 also needs
 *  a teach-back and an edge-case/debug check. */
export function rawLevel(state: LearnerState, skillId: string): number {
  const evidence = state.skills[skillId]?.evidence ?? [];
  const passes = evidence.filter((e) => e.source !== 'diagnostic' && e.outcome === 'pass');
  let level = 0;
  for (let l = 1; l <= 5; l++) {
    const distinct = new Set(passes.filter((e) => e.level >= l).map((e) => e.questionId));
    if (distinct.size >= 2) level = l;
    else break;
  }
  if (level >= 5) {
    const five = passes.filter((e) => e.level >= 5);
    const types = new Set(five.map((e) => e.type));
    if (!types.has('teach') || !(types.has('debug') || types.has('apply'))) level = 4;
  }
  return level;
}

/** Display level after a failed review penalty. */
export function skillLevel(state: LearnerState, skillId: string): number {
  const penalty = state.skills[skillId]?.needsReview ? 1 : 0;
  return Math.max(0, rawLevel(state, skillId) - penalty);
}

export function placementLevel(state: LearnerState, skillId: string): number {
  const evidence = state.skills[skillId]?.evidence ?? [];
  return evidence
    .filter((e) => e.source === 'diagnostic' && e.outcome !== 'fail')
    .reduce((max, e) => Math.max(max, e.level), 0);
}

export function reviewIntervalDays(level: number): number {
  return REVIEW_DAYS[Math.max(0, Math.min(5, level))] || 1;
}

export function isReviewDue(state: LearnerState, skillId: string, at = Date.now()): boolean {
  const next = state.skills[skillId]?.nextReview;
  return Boolean(next && Date.parse(next) <= at);
}

export function nextReviewAt(state: LearnerState, skillId: string): string | undefined {
  return state.skills[skillId]?.nextReview;
}

export interface AnswerInput {
  question: LearnerQuestion;
  outcome: Outcome;
  source: EvidenceSource;
  note?: string;
  courseId?: string;
  lessonId?: string;
}

/** Add one piece of evidence. Returns a new state; the caller saves it. */
export function recordAnswer(state: LearnerState, input: AnswerInput): LearnerState {
  const next = clone(state);
  const at = nowIso();
  const skill = ensureSkill(next, input.question.skillId);
  skill.evidence.push({
    questionId: input.question.id,
    skillId: input.question.skillId,
    type: input.question.type,
    level: input.question.level,
    outcome: input.outcome,
    source: input.source,
    at,
    note: input.note?.trim() || undefined,
  });

  if (input.courseId && input.lessonId) {
    const course = ensureCourse(next, input.courseId);
    const lesson = (course.lessons[input.lessonId] ??= { status: 'started', answers: {} });
    lesson.answers[input.question.id] = { outcome: input.outcome, at };
    next.history = [
      { at, course: input.courseId, lesson: input.lessonId },
      ...next.history.filter((h) => !(h.course === input.courseId && h.lesson === input.lessonId)),
    ].slice(0, 12);
  }

  if (input.source === 'diagnostic') {
    // Placement is recorded separately; it does not earn a level.
    return next;
  }

  const level = rawLevel(next, input.question.skillId);
  if (input.source === 'review') {
    skill.lastReviewed = at;
    skill.needsReview = input.outcome === 'fail';
    skill.nextReview =
      input.outcome === 'fail' ? isoInDays(1) : isoInDays(reviewIntervalDays(level));
  } else {
    // Learning evidence schedules the next spaced review, but does not clear
    // a review debt from an earlier failed review. Level 0 still waits a day.
    if (!skill.needsReview) skill.nextReview = isoInDays(reviewIntervalDays(level || 1));
  }
  return next;
}

export function markLesson(
  state: LearnerState,
  courseId: string,
  lessonId: string,
  status: 'started' | 'done',
): LearnerState {
  const next = clone(state);
  const course = ensureCourse(next, courseId);
  const lesson = (course.lessons[lessonId] ??= { status, answers: {} });
  lesson.status = status;
  if (status === 'done') lesson.completedAt = nowIso();
  next.history = [
    { at: nowIso(), course: courseId, lesson: lessonId },
    ...next.history.filter((h) => !(h.course === courseId && h.lesson === lessonId)),
  ].slice(0, 12);
  return next;
}

export function markAssessment(state: LearnerState, courseId: string, passed: boolean): LearnerState {
  const next = clone(state);
  const course = ensureCourse(next, courseId);
  course.assessment = { passed, at: nowIso() };
  return next;
}

/** Mark a lesson done and, for an assessment, record the result in one write. */
export function completeLesson(
  state: LearnerState,
  courseId: string,
  lessonId: string,
  assessment?: boolean,
): LearnerState {
  const next = markLesson(state, courseId, lessonId, 'done');
  if (assessment !== undefined) {
    const course = ensureCourse(next, courseId);
    course.assessment = { passed: assessment, at: nowIso() };
  }
  return next;
}

export function lessonDone(state: LearnerState, courseId: string, lessonId: string): boolean {
  return state.courses[courseId]?.lessons[lessonId]?.status === 'done';
}

export interface CourseStats {
  lessonsDone: number;
  lessonsTotal: number;
  skillsAtTarget: number;
  skillsTotal: number;
  lessonPercent: number;
  skillPercent: number;
  overallPercent: number;
  complete: boolean;
  nextLesson?: LessonRef;
}

export function courseStats(manifest: CourseManifest, state: LearnerState): CourseStats {
  const lessonsTotal = manifest.lessons.length;
  const lessonsDone = manifest.lessons.filter((l) => lessonDone(state, manifest.id, l.id)).length;
  const skillsAtTarget = manifest.skills.filter(
    (s) => skillLevel(state, s.id) >= (s.target ?? manifest.target),
  ).length;
  const skillsTotal = manifest.skills.length;
  const lessonPercent = lessonsTotal ? Math.round((lessonsDone / lessonsTotal) * 100) : 0;
  const skillPercent = skillsTotal
    ? Math.round(
        (manifest.skills.reduce(
          (sum, s) => sum + Math.min(skillLevel(state, s.id), s.target ?? manifest.target) / (s.target ?? manifest.target),
          0,
        ) /
          skillsTotal) *
          100,
      )
    : 0;
  const assessment = manifest.lessons.find((l) => l.type === 'assessment');
  const assessmentPassed = assessment ? state.courses[manifest.id]?.assessment?.passed === true : true;
  const complete =
    lessonsTotal > 0 &&
    lessonsDone === lessonsTotal &&
    skillsAtTarget === skillsTotal &&
    assessmentPassed;
  const firstIncomplete = manifest.lessons.find((l) => !lessonDone(state, manifest.id, l.id));
  const nextLesson =
    firstIncomplete ??
    (assessment && !assessmentPassed ? assessment : manifest.lessons[0]);
  return {
    lessonsDone,
    lessonsTotal,
    skillsAtTarget,
    skillsTotal,
    lessonPercent,
    skillPercent,
    overallPercent: Math.round((lessonPercent + skillPercent) / 2),
    complete,
    nextLesson,
  };
}

/** Most recently touched course that is not complete; otherwise the first. */
export function resumeCourse(
  manifests: CourseManifest[],
  state: LearnerState,
): { manifest: CourseManifest; stats: CourseStats } | undefined {
  const byId = new Map(manifests.map((m) => [m.id, m]));
  const recent = state.history
    .map((h) => byId.get(h.course))
    .find((m): m is CourseManifest => Boolean(m && !courseStats(m, state).complete));
  const manifest = recent ?? manifests.find((m) => !courseStats(m, state).complete) ?? manifests[0];
  if (!manifest) return undefined;
  return { manifest, stats: courseStats(manifest, state) };
}

export function dueQuestions(
  state: LearnerState,
  questions: LearnerQuestion[],
  limit = 12,
): LearnerQuestion[] {
  const dueSkills = new Set(
    [...new Set(questions.map((q) => q.skillId))].filter((id) => isReviewDue(state, id)),
  );
  return questions
    .filter((q) => dueSkills.has(q.skillId))
    .filter((q) => {
      const level = Math.max(skillLevel(state, q.skillId), placementLevel(state, q.skillId));
      return q.level <= Math.max(1, level + 1);
    })
    .sort((a, b) => {
      const da = state.skills[a.skillId]?.nextReview ?? '';
      const db = state.skills[b.skillId]?.nextReview ?? '';
      return da.localeCompare(db) || a.level - b.level;
    })
    .slice(0, limit);
}

export function nextReviewDate(state: LearnerState): string | undefined {
  const dates = Object.values(state.skills)
    .map((s) => s.nextReview)
    .filter((d): d is string => Boolean(d))
    .sort();
  return dates[0];
}

export function skillStatus(level: number, target: number, due: boolean, atRisk = false): string {
  if (atRisk) return 'at risk';
  if (level >= target) return due ? 'review due' : 'at target';
  if (level > 0) return due ? 'review due' : 'in progress';
  return 'not started';
}
