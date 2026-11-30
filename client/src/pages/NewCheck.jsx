import { useState } from 'react';
import { checks } from '../api.js';
import { ANSWER_MAX, MODEL_SUGGESTIONS, PROMPT_TYPES, SOURCE_MAX, estimateClaims } from '../lib/format.js';

export default function NewCheck({ onCreated }) {
  const [form, setForm] = useState({ title: '', source: '', answer: '', model: 'GPT-4o', promptType: 'summarization' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const claimCount = estimateClaims(form.answer);
  const canSubmit = form.source.trim() && form.answer.trim() && form.model.trim() && !busy;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const check = await checks.create({ ...form, title: form.title.trim() || undefined });
      onCreated(check.id);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>New check</h1>
        <p className="muted">
          Paste the document an AI was given and the answer it produced. Each claim in the answer is verified
          against the source.
        </p>
      </div>

      <form className="card" onSubmit={handleSubmit}>
        <div className="two-col">
          <label>
            <span className="label-row">
              Source document <CharCount value={form.source} max={SOURCE_MAX} />
            </span>
            <textarea
              value={form.source}
              onChange={update('source')}
              maxLength={SOURCE_MAX}
              rows={14}
              placeholder="The reference text: an article, report, documentation page..."
              required
            />
          </label>
          <label>
            <span className="label-row">
              AI answer <CharCount value={form.answer} max={ANSWER_MAX} />
            </span>
            <textarea
              value={form.answer}
              onChange={update('answer')}
              maxLength={ANSWER_MAX}
              rows={14}
              placeholder="The answer the model generated from that source..."
              required
            />
          </label>
        </div>

        <div className="form-row">
          <label>
            Model
            <input list="models" value={form.model} onChange={update('model')} placeholder="e.g. GPT-4o" required />
            <datalist id="models">
              {MODEL_SUGGESTIONS.map((m) => <option key={m} value={m} />)}
            </datalist>
          </label>
          <label>
            Prompt type
            <select value={form.promptType} onChange={update('promptType')}>
              {PROMPT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          <label>
            Title <span className="muted">(optional)</span>
            <input value={form.title} onChange={update('title')} maxLength={120} placeholder="Defaults to the start of the answer" />
          </label>
        </div>

        {error && <p className="error">{error}</p>}

        <div className="form-actions">
          <button className="btn btn-primary" type="submit" disabled={!canSubmit}>
            {busy ? (
              <>
                <span className="spinner" aria-hidden="true" /> Verifying {claimCount} claim{claimCount === 1 ? '' : 's'}...
              </>
            ) : (
              'Check'
            )}
          </button>
          {!busy && claimCount > 0 && <span className="muted">{claimCount} claim{claimCount === 1 ? '' : 's'} detected</span>}
        </div>
      </form>
    </>
  );
}

function CharCount({ value, max }) {
  return (
    <span className={`muted char-count ${value.length >= max ? 'error' : ''}`}>
      {value.length.toLocaleString()} / {max.toLocaleString()}
    </span>
  );
}
