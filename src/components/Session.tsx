import { useEffect, useMemo, useState } from 'preact/hooks';
import QuestionCard from './QuestionCard';
import SkillBar from './SkillBar';
import { useLearner } from '../lib/useLearner';
import {
  placementLevel,
  skillLevel,
  type LearnerQuestion,
  type Outcome,
  type SkillRef,
} from '../lib/learner';

interface Props {
  courseId: string;
  courseTitle: string;
  courseUrl: string;
  lessonId: string;
  lessonTitle: string;
  mode: 'lesson' | 'review' | 'diagnostic' | 'assessment';
  questions: LearnerQuestion[];
  skills: SkillRef[];
  next?: { title: string; url: string };
}

const MODE_LABEL: Record<Props['mode'], string> = {
  lesson: 'Session',
  review: 'Review',
  diagnostic: 'Placement',
  assessment: 'Assessment',
};

export default function Session({
  courseId,
  courseTitle,
  courseUrl,
  lessonId,
  lessonTitle,
  mode,
  questions,
  skills,
  next,
}: Props) {
  const { state, mounted, record, completeLesson } = useLearner();
  const [current, setCurrent] = useState(0);
  const [finished, setFinished] = useState(false);
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({});

  useEffect(() => {
    setCurrent(0);
    setFinished(false);
    setOutcomes({});
  }, [lessonId]);

  useEffect(() => {
    if (!mounted) return;
    const answers = state.courses[courseId]?.lessons[lessonId]?.answers ?? {};
    const seed: Record<string, Outcome> = {};
    for (const [id, value] of Object.entries(answers)) seed[id] = value.outcome;
    setOutcomes((prev) => ({ ...seed, ...prev }));
    const firstUnanswered = questions.findIndex((q) => !answers[q.id]);
    if (firstUnanswered === -1) {
      setFinished(true);
      if (questions.length > 0 && state.courses[courseId]?.lessons[lessonId]?.status !== 'done') {
        const pass = Object.values(seed).filter((o) => o === 'pass').length;
        const passed = questions.length ? pass >= Math.ceil(questions.length * 0.7) : undefined;
        completeLesson(courseId, lessonId, mode === 'assessment' ? passed : undefined);
      }
    } else {
      setCurrent(firstUnanswered);
    }
    // Seed only when the lesson is opened; later answer updates are handled
    // by the question card and the record call.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, courseId, lessonId]);

  const question = questions[current];
  const source = mode === 'diagnostic' ? 'diagnostic' : mode === 'review' ? 'review' : 'lesson';

  const marked = question
    ? (outcomes[question.id] ??
      state.courses[courseId]?.lessons[lessonId]?.answers?.[question.id]?.outcome)
    : undefined;

  const passCount = Object.values(outcomes).filter((o) => o === 'pass').length;
  const partialCount = Object.values(outcomes).filter((o) => o === 'partial').length;
  const failCount = Object.values(outcomes).filter((o) => o === 'fail').length;
  const passedAssessment = questions.length
    ? passCount >= Math.ceil(questions.length * 0.7)
    : true;

  const skillSummary = useMemo(
    () =>
      skills.map((skill) => ({
        ...skill,
        level: skillLevel(state, skill.id),
        placement: placementLevel(state, skill.id),
      })),
    [skills, state],
  );

  if (questions.length === 0) {
    return (
      <div class="session-empty card3d">
        <span class="nf-label">No checks yet</span>
        <p>This lesson has no questions in the bank yet. The reading is still useful; the checks will appear here.</p>
        {(mode === 'lesson') && (
          <button
            type="button"
            class="btn btn--primary btn--small"
            onClick={() => {
              completeLesson(courseId, lessonId);
              setFinished(true);
            }}
          >
            Mark lesson complete
          </button>
        )}
      </div>
    );
  }

  const finish = () => {
    setFinished(true);
    completeLesson(courseId, lessonId, mode === 'assessment' ? passedAssessment : undefined);
  };

  const nextQuestion = () => {
    if (current < questions.length - 1) setCurrent((n) => n + 1);
    else finish();
  };

  const answer = (outcome: Outcome, note?: string) => {
    if (!question || outcomes[question.id]) return;
    setOutcomes((prev) => ({ ...prev, [question.id]: outcome }));
    record({
      question,
      outcome,
      source,
      note,
      courseId,
      lessonId,
    });
  };

  if (finished) {
    return (
      <section class="session session--done" aria-label="Session summary">
        <header class="session__head">
          <span class="nf-label">{MODE_LABEL[mode]} complete</span>
          <h2 class="h2">{lessonTitle}</h2>
          <p class="muted">
            {passCount} got it · {partialCount} partly · {failCount} not yet
            {mode === 'assessment' && (
              <> · {passedAssessment ? 'assessment recorded as passed' : 'assessment needs another pass'}</>
            )}
          </p>
        </header>

        <div class="session__skills">
          <span class="nf-label">Skills touched</span>
          {skillSummary.map((skill) => (
            <div class="session__skill" key={skill.id}>
              <span>{skill.title}</span>
              <SkillBar level={skill.level} placement={skill.placement} />
              <span class="nf-label">{skill.level}/5</span>
            </div>
          ))}
        </div>

        <p class="session__note">
          {mode === 'assessment'
            ? 'Mastery is decided by the course skill map: every skill must reach the target, not just this assessment.'
            : 'Progress is saved in this browser.'}
        </p>

        <div class="session__actions">
          <a class="btn btn--primary" href={courseUrl}>Back to {courseTitle}</a>
          {next && <a class="btn" href={next.url}>Next: {next.title} →</a>}
        </div>
      </section>
    );
  }

  return (
    <section class="session" aria-label={`${MODE_LABEL[mode]} questions`}>
      <header class="session__head">
        <span class="nf-label">{MODE_LABEL[mode]} · {courseTitle}</span>
        <h2 class="h2">{mode === 'assessment' ? 'Final assessment' : mode === 'diagnostic' ? 'Placement' : 'Checks'}</h2>
        <p class="session__lede muted">
          One question at a time. Answer first; the model answer and rubric stay hidden until you ask for them.
        </p>
      </header>

      <div class="session__rail" aria-label="Question progress">
        {questions.map((q, i) => (
          <span
            key={q.id}
            class={`session__seg${i === current ? ' is-current' : ''}${outcomes[q.id] ? ' is-done' : ''}`}
            aria-label={`Question ${i + 1}: ${outcomes[q.id] ? 'answered' : 'unanswered'}`}
          />
        ))}
      </div>

      {question && (
        <QuestionCard
          key={question.id}
          question={question}
          index={current}
          total={questions.length}
          mode={mode}
          marked={marked}
          onMark={answer}
          onNext={nextQuestion}
          isLast={current === questions.length - 1}
        />
      )}
    </section>
  );
}
