import { STATUS, STATUS_ORDER } from '../lib/format.js';

const DESCRIPTIONS = {
  supported: 'the source entails this claim',
  contradicted: 'the source says the opposite',
  unsupported: 'nothing in the source backs it up',
};

export default function Legend() {
  return (
    <ul className="legend">
      {STATUS_ORDER.map((status) => (
        <li key={status}>
          <span className="legend__swatch" style={{ background: STATUS[status].bg, borderColor: STATUS[status].color }} />
          <strong>{STATUS[status].label}</strong>
          <span className="muted"> - {DESCRIPTIONS[status]}</span>
        </li>
      ))}
    </ul>
  );
}
