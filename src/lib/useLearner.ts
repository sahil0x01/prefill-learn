import { useCallback, useEffect, useState } from 'preact/hooks';
import {
  completeLesson as completeLessonState,
  emptyState,
  exportState as serialize,
  importState as parseAndSave,
  loadState,
  markAssessment as markAssessmentState,
  markLesson as markLessonState,
  recordAnswer,
  resetState,
  saveState,
  STATE_EVENT,
  type AnswerInput,
  type LearnerState,
} from './learner';

export function useLearner() {
  const [state, setState] = useState<LearnerState>(emptyState);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setState(loadState());
    setMounted(true);
    const sync = () => setState(loadState());
    window.addEventListener(STATE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(STATE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const commit = useCallback((next: LearnerState) => {
    saveState(next);
    setState(next);
  }, []);

  const record = useCallback(
    (input: AnswerInput) => {
      const next = recordAnswer(state, input);
      commit(next);
      return next;
    },
    [state, commit],
  );

  const markLesson = useCallback(
    (courseId: string, lessonId: string, status: 'started' | 'done') => {
      const next = markLessonState(state, courseId, lessonId, status);
      commit(next);
      return next;
    },
    [state, commit],
  );

  const markAssessment = useCallback(
    (courseId: string, passed: boolean) => {
      const next = markAssessmentState(state, courseId, passed);
      commit(next);
      return next;
    },
    [state, commit],
  );

  const completeLesson = useCallback(
    (courseId: string, lessonId: string, assessment?: boolean) => {
      const next = completeLessonState(state, courseId, lessonId, assessment);
      commit(next);
      return next;
    },
    [state, commit],
  );

  const reset = useCallback(() => {
    const next = resetState();
    setState(next);
    return next;
  }, []);

  const exportJson = useCallback(() => serialize(state), [state]);

  const importJson = useCallback(
    (raw: string) => {
      const next = parseAndSave(raw);
      setState(next);
      return next;
    },
    [],
  );

  return {
    state,
    mounted,
    record,
    markLesson,
    markAssessment,
    completeLesson,
    reset,
    exportJson,
    importJson,
    save: commit,
  };
}
