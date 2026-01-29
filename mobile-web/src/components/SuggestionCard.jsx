/**
 * SuggestionCard - Shows a resume section suggestion with original vs suggested text,
 * explanation, and accept/reject buttons.
 */
function SuggestionCard({ suggestion, onAccept, onReject, disabled }) {
  const impactColors = {
    'ATS keyword match': '#1E40AF',
    'Readability': '#059669',
    'Relevance': '#7C3AED',
    'Impact': '#D97706',
  };

  const impactColor = impactColors[suggestion.impact] || '#64748B';

  return (
    <div className="suggestion-card">
      <div className="suggestion-header">
        <span className="suggestion-section">{suggestion.section}</span>
        <span className="suggestion-impact" style={{ color: impactColor, borderColor: impactColor }}>
          {suggestion.impact}
        </span>
      </div>

      <div className="suggestion-comparison">
        <div className="suggestion-original">
          <div className="suggestion-label">Current</div>
          <div className="suggestion-text">{suggestion.original}</div>
        </div>
        <div className="suggestion-new">
          <div className="suggestion-label">Suggested</div>
          <div className="suggestion-text">{suggestion.suggested}</div>
        </div>
      </div>

      <div className="suggestion-explanation">
        {suggestion.explanation}
      </div>

      <div className="suggestion-actions">
        <button
          className="btn-accept"
          onClick={() => onAccept(suggestion)}
          disabled={disabled}
        >
          Accept
        </button>
        <button
          className="btn-reject"
          onClick={() => onReject(suggestion)}
          disabled={disabled}
        >
          Reject
        </button>
      </div>
    </div>
  );
}

export default SuggestionCard;
