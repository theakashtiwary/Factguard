import { useEffect, useRef } from 'react';

/** The source document as sentences; the active claim's evidence sentence is highlighted and scrolled into view. */
export default function SourcePane({ sentences, evidenceIndex, status }) {
  const bodyRef = useRef(null);

  useEffect(() => {
    const body = bodyRef.current;
    const target = body?.querySelector(`[data-index="${evidenceIndex}"]`);
    if (!body || !target) return;
    // Scroll only this pane, keeping the evidence vertically centred.
    const top = target.offsetTop - body.offsetTop - body.clientHeight / 2 + target.clientHeight / 2;
    body.scrollTo({ top, behavior: 'smooth' });
  }, [evidenceIndex]);

  return (
    <section className="pane">
      <h3 className="pane__title">Source document</h3>
      <p className="pane__body" ref={bodyRef}>
        {sentences.map((sentence, i) => {
          const isEvidence = i === evidenceIndex;
          return (
            <span
              key={i}
              data-index={i}
              className={isEvidence ? `sentence sentence--evidence sentence--${status}` : 'sentence'}
            >
              {sentence}{' '}
            </span>
          );
        })}
      </p>
    </section>
  );
}
