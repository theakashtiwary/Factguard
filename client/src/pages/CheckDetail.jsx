import { useEffect, useState } from 'react';
import { checks } from '../api.js';
import { STATUS_ORDER, formatDate } from '../lib/format.js';
import ScoreRing from '../components/ScoreRing.jsx';
import StatusTag from '../components/StatusTag.jsx';
import Legend from '../components/Legend.jsx';
import ClaimsPane from '../components/ClaimsPane.jsx';
import SourcePane from '../components/SourcePane.jsx';
import EvidenceCard from '../components/EvidenceCard.jsx';

export default function CheckDetail({ id, onBack, onDeleted }) {
  const [check, setCheck] = useState(null);
  const [error, setError] = useState('');
  const [pinned, setPinned] = useState(null);
  const [hovered, setHovered] = useState(null);

  useEffect(() => {
    checks
      .get(id)
      .then((data) => {
        setCheck(data);
        // Start on the first problematic claim so the evidence card is never empty.
        const firstFlagged = data.claims.findIndex((c) => c.status !== 'supported');
        setPinned(data.claims.length ? Math.max(firstFlagged, 0) : null);
      })
      .catch((err) => setError(err.message));
  }, [id]);

  async function handleDelete() {
    if (!window.confirm('Delete this check? This cannot be undone.')) return;
    try {
      await checks.remove(id);
      onDeleted();
    } catch (err) {
      setError(err.message);
    }
  }

  if (error) return <p className="error">{error}</p>;
  if (!check) return <p className="muted">Loading...</p>;

  const activeIndex = hovered ?? pinned;
  const activeClaim = activeIndex === null ? null : check.claims[activeIndex];

  return (
    <>
      <div className="page-head detail-head">
        <div>
          <button type="button" className="link muted" onClick={onBack}>&larr; History</button>
          <h1>{check.title}</h1>
          <p className="muted">
            {check.model} &middot; {check.promptType} &middot; {formatDate(check.createdAt)}
          </p>
        </div>
        <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
      </div>

      <div className="card summary">
        <ScoreRing score={check.score} />
        <div className="summary__text">
          <h2>
            {check.counts.supported} of {check.claims.length} claims are grounded in the source
          </h2>
          <div className="chips">
            {STATUS_ORDER.map((status) => (
              <StatusTag key={status} status={status} count={check.counts[status]} />
            ))}
          </div>
          <Legend />
        </div>
      </div>

      <div className="panes">
        <ClaimsPane
          claims={check.claims}
          activeIndex={activeIndex}
          pinnedIndex={pinned}
          onHover={setHovered}
          onSelect={(i) => setPinned(i === pinned ? null : i)}
        />
        <SourcePane
          sentences={check.sourceSentences}
          evidenceIndex={activeClaim?.evidenceIndex ?? -1}
          status={activeClaim?.status}
        />
      </div>

      <EvidenceCard claim={activeClaim} />
    </>
  );
}
