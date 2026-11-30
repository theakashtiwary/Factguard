import { STATUS, percent } from '../lib/format.js';
import StatusTag from './StatusTag.jsx';

export default function EvidenceCard({ claim }) {
  if (!claim) {
    return (
      <aside className="card evidence">
        <p className="muted">Hover or click a claim to see its evidence.</p>
      </aside>
    );
  }

  const { color } = STATUS[claim.status];
  return (
    <aside className="card evidence" style={{ borderLeftColor: color }}>
      <div className="evidence__head">
        <StatusTag status={claim.status} />
        <span className="muted">Confidence {percent(claim.confidence * 100)}</span>
      </div>
      <dl>
        <dt>Claim</dt>
        <dd>{claim.text}</dd>
        <dt>Closest source sentence</dt>
        <dd>{claim.evidence || <span className="muted">No matching sentence found.</span>}</dd>
      </dl>
    </aside>
  );
}
