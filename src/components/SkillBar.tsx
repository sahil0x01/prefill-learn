interface Props {
  level: number;
  placement?: number;
  max?: number;
  size?: 'small' | 'normal' | 'large';
}

export default function SkillBar({ level, placement = 0, max = 5, size = 'normal' }: Props) {
  const cells = max * 2;
  const filled = Math.max(0, Math.min(cells, level * 2));
  const hollow = Math.max(0, Math.min(cells, placement * 2));
  return (
    <span
      class={`skillbar${size === 'small' ? ' skillbar--small' : size === 'large' ? ' skillbar--large' : ''}`}
      role="img"
      aria-label={`Skill level ${level} of ${max}${placement > level ? `, placed at ${placement}` : ''}`}
    >
      {Array.from({ length: cells }, (_, i) => (
        <span
          class={`skillbar__cell${i < filled ? ' is-on' : i < hollow ? ' is-placement' : ''}`}
        />
      ))}
    </span>
  );
}
