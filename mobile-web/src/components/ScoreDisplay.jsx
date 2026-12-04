import { useEffect, useState } from 'react';

/**
 * ScoreDisplay - before and after score rings (one ring when `single`) and suggestions.
 * Color: red (<50), yellow (50-74), green (>=75).
 */
const CHECK_LABELS = {
  action_verb: 'a strong action verb',
  specific_method: 'a specific tool or method',
  outcome: 'a result',
  metric: 'a number',
};

const getColor = (score) => (score >= 75 ? '#059669' : score >= 50 ? '#D97706' : '#DC2626');

const CIRCUMFERENCE = 2 * Math.PI * 45;
const SEQUENCE_MS = 2800;

// score sets the colour; value and fill are what is drawn right now
function ScoreRing({ score, value = score, fill = score, hidden = false }) {
  const color = getColor(score);
  return (
    <div className="score-circle-container">
      <svg viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="45" fill="none" stroke="#E2E8F0" strokeWidth="8" />
        <circle
          cx="60" cy="60" r="45" fill="none" stroke={color} strokeWidth="8"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - fill / 100)}
          strokeLinecap="round" transform="rotate(-90 60 60)"
          opacity={fill > 0 ? 1 : 0}
        />
      </svg>
      <div className="score-circle-value" style={{ color, opacity: hidden ? 0 : 1 }}>{Math.round(value)}</div>
    </div>
  );
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Plays once: before ring fills, arrow is drawn left to right, then the after ring counts from the old score to the new one
function ScoreChange({ from, to }) {
  const [time, setTime] = useState(() => (reducedMotion() ? 1 : 0));

  useEffect(() => {
    if (reducedMotion()) return;
    let frame;
    let start;
    const tick = (now) => {
      start ??= now;
      const next = Math.min(1, (now - start) / SEQUENCE_MS);
      setTime(next);
      if (next < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const phase = (begin, end) => 1 - (1 - Math.min(1, Math.max(0, (time - begin) / (end - begin)))) ** 3;
  const first = phase(0, 0.35);
  const arrow = phase(0.35, 0.65);
  // The eased arrow looks finished well before 0.65, so the after score starts here to avoid a gap
  const secondStart = 0.53;
  const second = phase(secondStart, secondStart + 0.35);
  const change = to > from ? 'up' : to < from ? 'down' : 'same';
  const label = change === 'same' ? `Score stayed at ${to}` : `Score went ${change} from ${from} to ${to}`;

  return (
    <div className="score-rings" role="img" aria-label={label}>
      <ScoreRing score={from} value={from * first} fill={from * first} />
      {/* Revealed from the left, so the line is drawn first and the head forms last */}
      <svg className={`score-arrow ${change}`} viewBox="0 0 48 24" style={{ clipPath: `inset(0 ${(1 - arrow) * 100}% 0 0)` }}>
        <path d="M3 12H44M35 4l9 8-9 8" />
      </svg>
      <ScoreRing score={to} value={from + (to - from) * second} fill={to * second} hidden={time < secondStart} />
    </div>
  );
}

function ScoreDisplay({ scores, single = false }) {
  if (!scores?.after) {
    return <p className="score-note">No score for this result.</p>;
  }
  const { before, after, swaps = [] } = scores;
  const gaps = (after.requirements || [])
    .filter(r => r.status !== 'met')
    .sort((a, b) => (a.importance === 'must' ? 0 : 1) - (b.importance === 'must' ? 0 : 1));
  const met = (after.requirements || []).filter(r => r.status === 'met');
  const weak = (after.bullets || []).filter(b => b.passed < 3); // same cut-off as isWeak in scoring.ts

  return (
    <div className="score-report">
      {single ? <ScoreRing score={after.headline} /> : <ScoreChange from={before.headline} to={after.headline} />}

      {gaps.length > 0 && (
        <div className="score-section">
          <h4>Missing or weakly shown requirements</h4>
          <ul>
            {gaps.map(r => (
              <li key={r.id}>
                {r.text} <span className="score-note">({r.importance === 'must' ? 'must have' : 'nice to have'}, {r.status === 'partial' ? 'partly shown' : 'missing'})</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {swaps.length > 0 && (
        <div className="score-section">
          <h4>Entries to swap</h4>
          <ul>
            {swaps.map(s => <li key={s.add}>Add back <strong>{s.add}</strong> in place of <strong>{s.drop}</strong>. It shows: {s.reason}</li>)}
          </ul>
        </div>
      )}

      {weak.length > 0 && (
        <div className="score-section">
          <h4>Bullets to strengthen</h4>
          <ul>
            {weak.map(b => (
              <li key={b.id}>
                <div>{b.text}</div>
                <div className="score-note">
                  {b.entry}. Needs {Object.keys(CHECK_LABELS).filter(k => !b.checks[k]).map(k => CHECK_LABELS[k]).join(', ')}.
                </div>
                {b.question && <div>{b.question}</div>}
                {b.rewrite && <div className="score-rewrite">Try: {b.rewrite}</div>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {met.length > 0 && (
        <details className="score-section">
          <summary>Requirements met ({met.length})</summary>
          <ul>
            {met.map(r => <li key={r.id}>{r.text} <span className="score-note">“{r.evidence}”</span></li>)}
          </ul>
        </details>
      )}
    </div>
  );
}

export default ScoreDisplay;
