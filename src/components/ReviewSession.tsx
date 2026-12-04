import { useEffect, useRef, useState } from 'preact/hooks';
import QuestionCard from './QuestionCard';
import { useLearner } from '../lib/useLearner';
import {
  dueQuestions,
  type LearnerQuestion,
  type Outcome,
} from '../lib/learner';

interface Props {
  questions: LearnerQuestion[];
}

export default function ReviewSession({ questions }: Props) {
  const { state, mounted, record } = useLearner();
  const [queue, setQueue] = useState<LearnerQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [finished, setFinished] = useState(false);
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({});
  const seeded = useRef(false);

  useEffect(() => {
    if (!mounted || seeded.current) return;
    seeded.current = true;
    setQueue(dueQuestions(state, questions, 12));
  }, [mounted, state, questions]);

  if (!mounted) {
    return <p class="muted">Reading the review queue…</p>;
  }

  if (queue.length === 0) {
    return (
      <div class="empty-state">
        <strong>Nothing to review today.</strong>
        <p>Questions you've answered before will come back here on a schedule.</p>
      </div>
    );
  }

  if (finished) {
    return (
      <div class="review-done">
        <span class="nf-label">Review complete</span>
        <h2 class="h2">The queue is clear.</h2>
        <p class="muted">
          {Object.values(outcomes).filter((o) => o === 'pass').length} passed ·{' '}
          {Object.values(outcomes).filter((o) => o === 'partial').length} partly ·{' '}
          {Object.values(outcomes).filter((o) => o === 'fail').length} not yet.
          A failed review brings that question back tomorrow.
        </p>
        <div class="page-actions">
            <a class="btn" href="/review/">Check again</a>
        </div>
      </div>
    );
  }

  const question = queue[index];
  const marked = outcomes[question.id];

  const answer = (outcome: Outcome, note?: string) => {
    setOutcomes((prev) => ({ ...prev, [question.id]: outcome }));
    record({ question, outcome, source: 'review', note });
  };

  const next = () => {
    if (index < queue.length - 1) setIndex((n) => n + 1);
    else setFinished(true);
  };

  return (
    <div class="review-session">
      <div class="review-session__head">
        <span class="nf-label">Review · {index + 1} of {queue.length}</span>
        <p class="muted">No new teaching here. Recall first, then check the rubric.</p>
      </div>
      <QuestionCard
        key={question.id}
        question={question}
        index={index}
        total={queue.length}
        mode="review"
        marked={marked}
        onMark={answer}
        onNext={next}
        isLast={index === queue.length - 1}
      />
    </div>
  );
}
