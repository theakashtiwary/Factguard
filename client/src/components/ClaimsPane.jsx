import { STATUS } from '../lib/format.js';

/**
 * The AI answer rendered as its claims, inline, each coloured by status.
 * Hovering previews a claim; clicking pins it.
 */
export default function ClaimsPane({ claims, activeIndex, pinnedIndex, onHover, onSelect }) {
  return (
    <section className="pane">
      <h3 className="pane__title">AI answer</h3>
      <p className="pane__body claims" onMouseLeave={() => onHover(null)}>
        {claims.map((claim, i) => {
          const { icon, label } = STATUS[claim.status];
          const classes = ['claim', `claim--${claim.status}`];
          if (i === activeIndex) classes.push('claim--active');
          if (i === pinnedIndex) classes.push('claim--pinned');
          return (
            <span
              key={i}
              className={classes.join(' ')}
              role="button"
              tabIndex={0}
              aria-pressed={i === pinnedIndex}
              onMouseEnter={() => onHover(i)}
              onFocus={() => onHover(i)}
              onBlur={() => onHover(null)}
              onClick={() => onSelect(i)}
              onKeyDown={(e) => e.key === 'Enter' && onSelect(i)}
            >
              {claim.text}&nbsp;
              <span className="claim__tag" title={label}>
                <span aria-hidden="true">{icon}</span> {label.toLowerCase()}
              </span>{' '}
            </span>
          );
        })}
      </p>
    </section>
  );
}
