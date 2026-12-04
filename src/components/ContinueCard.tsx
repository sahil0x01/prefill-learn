import { useLearner } from '../lib/useLearner';
import {
  courseStats,
  resumeCourse,
  type CourseManifest,
} from '../lib/learner';

interface Props {
  manifests: CourseManifest[];
}

export default function ContinueCard({ manifests }: Props) {
  const { state, mounted } = useLearner();
  const picked = resumeCourse(manifests, state);
  const fallback = manifests[0];
  const manifest = picked?.manifest ?? fallback;
  const stats = manifest ? courseStats(manifest, state) : undefined;

  if (!manifest || !stats) {
    return (
      <div class="continue continue--empty card3d">
        <span class="nf-label">Start here</span>
        <strong>Nothing published yet.</strong>
        <p>Courses, concepts and glossary terms will appear here as they are written.</p>
        <a class="btn btn--primary" href="/subjects/">Browse subjects →</a>
      </div>
    );
  }

  const next = stats.nextLesson;
  const nextUrl = next ? `/courses/${manifest.id}/${next.id}/` : `/courses/${manifest.id}/`;

  return (
    <div class="continue card3d" data-subject={manifest.subject}>
      <span class="nf-label">{mounted && stats.lessonsDone > 0 ? 'Continue' : 'Start here'}</span>
      <a class="continue__title" href={`/courses/${manifest.id}/`}>{manifest.title}</a>
      <p class="continue__next">
        {stats.complete ? 'Every lesson is complete.' : next ? `Next: ${next.title}` : 'Open the ladder.'}
      </p>
      <div class="continue__bar" aria-hidden="true">
        <span style={`width:${stats.lessonPercent}%`}></span>
      </div>
      <div class="continue__meta">
        <span class="nf-label">{stats.lessonsDone}/{stats.lessonsTotal} lessons</span>
        <span class="nf-label">{stats.lessonPercent}%</span>
      </div>
      <a class="btn btn--primary" href={nextUrl}>
        {stats.complete ? 'Review course →' : stats.lessonsDone > 0 ? 'Resume →' : 'Start course →'}
      </a>
    </div>
  );
}
