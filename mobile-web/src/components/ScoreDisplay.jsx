/**
 * ScoreDisplay - Circular score gauge showing combined ATS + readability score.
 * Color: red (<50), yellow (50-74), green (>=75).
 */
function ScoreDisplay({ combinedScore, atsScore, readabilityScore }) {
  const getColor = (score) => {
    if (score >= 75) return '#059669';
    if (score >= 50) return '#D97706';
    return '#DC2626';
  };

  const color = getColor(combinedScore);
  const circumference = 2 * Math.PI * 45;
  const progress = (combinedScore / 100) * circumference;

  return (
    <div className="score-display">
      <div className="score-circle-container">
        <svg width="120" height="120" viewBox="0 0 120 120">
          <circle
            cx="60" cy="60" r="45"
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="8"
          />
          <circle
            cx="60" cy="60" r="45"
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeDasharray={circumference}
            strokeDashoffset={circumference - progress}
            strokeLinecap="round"
            transform="rotate(-90 60 60)"
            style={{ transition: 'stroke-dashoffset 0.6s ease' }}
          />
        </svg>
        <div className="score-circle-value" style={{ color }}>
          {combinedScore}
        </div>
      </div>
      <div className="score-breakdown">
        <span className="score-breakdown-item">ATS: {atsScore}</span>
        <span className="score-breakdown-divider">|</span>
        <span className="score-breakdown-item">Readability: {readabilityScore}</span>
      </div>
    </div>
  );
}

export default ScoreDisplay;
