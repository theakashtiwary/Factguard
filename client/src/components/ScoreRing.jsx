import { STATUS, scoreStatus } from '../lib/format.js';

const SIZE = 132;
const STROKE = 11;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function ScoreRing({ score }) {
  const { color, bg } = STATUS[scoreStatus(score)];
  const offset = CIRCUMFERENCE * (1 - score / 100);

  return (
    <div className="score-ring" role="img" aria-label={`Groundedness score ${score} out of 100`}>
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" stroke={bg} strokeWidth={STROKE} />
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke={color}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          className="score-ring__arc"
        />
      </svg>
      <div className="score-ring__value">
        <strong>{score}</strong>
        <span className="muted">groundedness</span>
      </div>
    </div>
  );
}
