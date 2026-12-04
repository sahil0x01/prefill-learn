import SkillBar from './SkillBar';
import { useLearner } from '../lib/useLearner';
import {
  isReviewDue,
  placementLevel,
  skillLevel,
  skillStatus,
  type SkillRef,
} from '../lib/learner';

interface Props {
  skills: SkillRef[];
  target: number;
  subject?: string;
}

export default function SkillMap({ skills, target, subject }: Props) {
  const { state, mounted } = useLearner();
  const rows = skills.map((skill) => {
    const level = mounted ? skillLevel(state, skill.id) : 0;
    const placement = mounted ? placementLevel(state, skill.id) : 0;
    const due = mounted ? isReviewDue(state, skill.id) : false;
    const atRisk = mounted ? Boolean(state.skills[skill.id]?.needsReview) : false;
    return { ...skill, level, placement, due, atRisk, status: skillStatus(level, target, due, atRisk) };
  });
  const focus = rows.find((r) => r.level < target);
  const overall = rows.length
    ? Math.round(
        (rows.reduce((sum, r) => sum + Math.min(r.level, target) / target, 0) / rows.length) * 100,
      )
    : 0;

  return (
    <div class="skillmap" data-subject={subject}>
      <div class="skillmap__head">
        <span class="nf-label">Skill map</span>
        <span class="skillmap__overall">
          <span class="skillbar__cell is-on" aria-hidden="true"></span>
          {mounted ? `${overall}%` : '—'} · target {target}/5
        </span>
      </div>
      {rows.length === 0 && <p class="muted">No skills declared yet.</p>}
      {rows.map((row) => (
        <div class={`skill-row${focus?.id === row.id ? ' skill-row--focus' : ''}`} key={row.id}>
          <span class="skill-row__name">{row.title}</span>
          <span class="skill-row__level">
            <SkillBar level={row.level} placement={row.placement} />
            {' '}
            {row.level}/{target}
          </span>
          <span class="skill-row__status">{row.status}</span>
        </div>
      ))}
      {mounted && focus && (
        <p class="skillmap__note">
          Current focus: <strong>{focus.title}</strong>. A level is earned with two independent checks; a failed
          review puts it at risk.
        </p>
      )}
      {mounted && !focus && rows.length > 0 && (
        <p class="skillmap__note">Every skill is at the target. The final assessment is the last gate.</p>
      )}
    </div>
  );
}
