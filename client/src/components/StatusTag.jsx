import { STATUS } from '../lib/format.js';

/** Small coloured pill: icon + status label (optionally with a count). */
export default function StatusTag({ status, count }) {
  const { label, icon, color, bg } = STATUS[status];
  return (
    <span className="tag" style={{ color, background: bg }}>
      <span aria-hidden="true">{icon}</span>
      {count !== undefined && <strong>{count}</strong>} {label.toLowerCase()}
    </span>
  );
}
