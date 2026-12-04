import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import RichText from './RichText';
import type { LearnerQuestion, Outcome } from '../lib/learner';

interface Props {
  question: LearnerQuestion;
  index: number;
  total: number;
  mode: 'lesson' | 'review' | 'diagnostic' | 'assessment';
  marked?: Outcome;
  onMark: (outcome: Outcome, note?: string) => void;
  onNext?: () => void;
  isLast?: boolean;
}

const OUTCOME_LABEL: Record<Outcome, string> = {
  pass: 'Got it',
  partial: 'Partly',
  fail: 'Not yet',
};

const TYPE_LABEL: Record<string, string> = {
  recall: 'Recall',
  predict: 'Predict',
  explain: 'Explain',
  apply: 'Apply',
  debug: 'Debug',
  teach: 'Teach',
};

export default function QuestionCard({
  question,
  index,
  total,
  mode,
  marked,
  onMark,
  onNext,
  isLast,
}: Props) {
  const [answer, setAnswer] = useState('');
  const [hints, setHints] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [note, setNote] = useState('');
  const [localMark, setLocalMark] = useState<Outcome | undefined>(marked);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    setAnswer('');
    setHints(0);
    setRevealed(false);
    setNote('');
    setLocalMark(marked);
    heading.current?.focus();
    // Reset only when the question changes. Recording an outcome updates
    // `marked` and must not throw away the answer the learner just revealed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id]);

  useEffect(() => {
    if (marked) setLocalMark(marked);
  }, [marked]);

  const hintList = useMemo(() => question.hints.slice(0, hints), [question.hints, hints]);
  const outcome = localMark ?? marked;

  const mark = (value: Outcome) => {
    if (outcome) return;
    setLocalMark(value);
    onMark(value, note);
  };

  return (
    <article class="qcard card3d" data-subject={question.subject} aria-labelledby={`q-${question.id}`} data-question={question.id}>
      <header class="qcard__head">
        <span class="nf-label">
          Question {index + 1} / {total} · {TYPE_LABEL[question.type] ?? question.type} · level {question.level}
        </span>
        <span class="qcard__skill">
          {mode === 'review' && question.lessonUrl ? (
            <a href={question.lessonUrl}>{question.lessonTitle}</a>
          ) : (
            question.skillTitle
          )}
        </span>
      </header>

      <div
        class="qcard__prompt"
        id={`q-${question.id}`}
        role="heading"
        aria-level={3}
        tabIndex={-1}
        ref={heading}
      >
        <RichText text={question.prompt} />
      </div>

      {question.code && (
        <pre class="qcard__code"><code data-lang={question.lang || undefined}>{question.code}</code></pre>
      )}

      <label class="qcard__field">
        <span class="nf-label">Your answer</span>
        <textarea
          rows={4}
          value={answer}
          placeholder="Say it in your own words. The model answer is not shown yet."
          onInput={(e) => setAnswer(e.currentTarget.value)}
        />
      </label>

      <div class="qcard__actions">
        {hints < question.hints.length && !revealed && (
          <button
            type="button"
            class="btn btn--ghost btn--small"
            onClick={() => setHints((n) => n + 1)}
          >
            Hint {hints + 1} of {question.hints.length}
          </button>
        )}
        {!revealed && (
          <button type="button" class="btn btn--primary btn--small" onClick={() => setRevealed(true)}>
            Compare with the model answer
          </button>
        )}
        {!revealed && (
          <button
            type="button"
            class="qcard__override"
            onClick={() => {
              setRevealed(true);
              setLocalMark('fail');
              onMark('fail', 'Revealed the answer without attempting.');
            }}
          >
            I don't know — show me
          </button>
        )}
      </div>

      {hintList.length > 0 && !revealed && (
        <ul class="qcard__hints" aria-live="polite">
          {hintList.map((hint, i) => (
            <li key={i}><RichText text={hint} /></li>
          ))}
        </ul>
      )}

      {outcome && !revealed && (
        <div class="qcard__done">
          <span class={`qcard__result qcard__result--${outcome}`}>Recorded: {OUTCOME_LABEL[outcome]}</span>
          <button type="button" class="btn btn--ghost btn--small" onClick={() => setRevealed(true)}>
            Review answer
          </button>
          {onNext && (
            <button type="button" class="btn btn--primary btn--small" onClick={onNext}>
              {isLast ? 'Finish session' : 'Next question'} →
            </button>
          )}
        </div>
      )}

      {revealed && (
        <section class="qcard__reveal" aria-live="polite">
          <div class="qcard__answer">
            <span class="nf-label">Model answer</span>
            <RichText text={question.answer} />
          </div>
          {question.rubric.length > 0 && (
            <div class="qcard__rubric">
              <span class="nf-label">A good answer mentions</span>
              <ul>
                {question.rubric.map((item, i) => <li key={i}>{item}</li>)}
              </ul>
            </div>
          )}

          {!outcome ? (
            <div class="qcard__mark">
              <p class="qcard__mark-q">How close was it? Be strict. A level is earned, not given.</p>
              <div class="qcard__mark-buttons">
                {(['pass', 'partial', 'fail'] as Outcome[]).map((value) => (
                  <button
                    type="button"
                    class={`btn btn--small${value === 'pass' ? ' btn--primary' : ''}`}
                    onClick={() => mark(value)}
                  >
                    {OUTCOME_LABEL[value]}
                  </button>
                ))}
              </div>
              <label class="qcard__field qcard__field--note">
                <span class="nf-label">What did you miss? (optional, private)</span>
                <input
                  type="text"
                  value={note}
                  placeholder="One line for your review later"
                  onInput={(e) => setNote(e.currentTarget.value)}
                />
              </label>
            </div>
          ) : (
            <div class="qcard__done">
              <span class={`qcard__result qcard__result--${outcome}`}>
                Recorded: {OUTCOME_LABEL[outcome]}
              </span>
              {onNext && (
                <button type="button" class="btn btn--primary btn--small" onClick={onNext}>
                  {isLast ? 'Finish session' : 'Next question'} →
                </button>
              )}
            </div>
          )}
        </section>
      )}

      {mode === 'diagnostic' && (
        <p class="qcard__note">This is placement, not a test. A guess is more useful than a blank.</p>
      )}
    </article>
  );
}
