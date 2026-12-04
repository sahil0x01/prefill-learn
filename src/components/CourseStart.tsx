import { useLearner } from '../lib/useLearner';
import { courseStats, type CourseManifest } from '../lib/learner';

interface Props {
  manifest: CourseManifest;
  firstUrl: string;
}

export default function CourseStart({ manifest, firstUrl }: Props) {
  const { state, mounted } = useLearner();
  const stats = courseStats(manifest, state);
  const next = stats.nextLesson;
  const nextUrl = next ? `/courses/${manifest.id}/${next.id}/` : firstUrl;

  if (!mounted) {
    return (
      <div class="coursestart">
        <a class="btn btn--primary" href={firstUrl}>Start course →</a>
        <span class="coursestart__meta nf-label">Progress is stored in this browser</span>
      </div>
    );
  }

  return (
    <div class="coursestart">
      <a class="btn btn--primary" href={nextUrl}>
        {stats.complete ? 'Review the ladder →' : stats.lessonsDone > 0 ? 'Resume →' : 'Start course →'}
      </a>
      <span class="coursestart__meta">
        <span class="nf-label">{stats.lessonsDone}/{stats.lessonsTotal} lessons</span>
        <span class="coursestart__bar" aria-hidden="true">
          <span style={`width:${stats.lessonPercent}%`}></span>
        </span>
      </span>
      {stats.complete && <span class="badge badge--accent">Mastered</span>}
    </div>
  );
}
