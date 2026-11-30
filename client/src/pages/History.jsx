import { useEffect, useState } from 'react';
import { checks } from '../api.js';
import { STATUS, formatDate, scoreStatus } from '../lib/format.js';

export default function History({ onOpen, onNew }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    checks.list().then(setItems).catch((err) => setError(err.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!items) return <p className="muted">Loading...</p>;

  return (
    <>
      <div className="page-head">
        <h1>History</h1>
        <p className="muted">{items.length} check{items.length === 1 ? '' : 's'} saved.</p>
      </div>

      {items.length === 0 ? (
        <div className="card empty">
          <p>No checks yet.</p>
          <button type="button" className="btn btn-primary" onClick={onNew}>Run your first check</button>
        </div>
      ) : (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Model</th>
                <th>Prompt type</th>
                <th className="num">Score</th>
                <th className="num">Claims</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <HistoryRow key={item.id} item={item} onOpen={() => onOpen(item.id)} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function HistoryRow({ item, onOpen }) {
  const tone = STATUS[scoreStatus(item.score)];
  return (
    <tr>
      <td><button type="button" className="link" onClick={onOpen}>{item.title}</button></td>
      <td>{item.model}</td>
      <td>{item.promptType}</td>
      <td className="num">
        <span className="score-pill" style={{ color: tone.color, background: tone.bg }}>
          {item.score}
        </span>
      </td>
      <td className="num">{item.claimCount}</td>
      <td className="muted">{formatDate(item.createdAt)}</td>
    </tr>
  );
}
