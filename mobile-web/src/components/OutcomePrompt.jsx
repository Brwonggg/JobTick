/**
 * OutcomePrompt - Gentle prompt card asking users for application outcome updates.
 * Shown for applications 14+ days old without an outcome recorded.
 */
import { useState } from 'react';

function OutcomePrompt({ application, onRecord }) {
  const [recording, setRecording] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  const outcomes = [
    { id: 'callback', label: 'Got a callback' },
    { id: 'interview', label: 'Interview scheduled' },
    { id: 'no_response', label: 'No response yet' },
    { id: 'rejection', label: 'Rejected' },
  ];

  const handleOutcome = async (outcomeId) => {
    setRecording(true);
    try {
      await onRecord(application._id, outcomeId);
      setDismissed(true);
    } catch (err) {
      console.error('Failed to record outcome:', err);
    } finally {
      setRecording(false);
    }
  };

  const jobTitle = application.job?.title || 'your application';
  const company = application.job?.company || '';
  const displayName = company ? `${jobTitle} at ${company}` : jobTitle;

  return (
    <div className="outcome-prompt">
      <div className="outcome-prompt-text">
        Any updates on <strong>{displayName}</strong>?
        <span className="outcome-prompt-sub">This helps us improve your future resumes.</span>
      </div>
      <div className="outcome-prompt-actions">
        {outcomes.map((o) => (
          <button
            key={o.id}
            className={`outcome-btn outcome-btn-${o.id}`}
            onClick={() => handleOutcome(o.id)}
            disabled={recording}
          >
            {o.label}
          </button>
        ))}
        <button
          className="outcome-btn outcome-btn-dismiss"
          onClick={() => setDismissed(true)}
          disabled={recording}
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}

export default OutcomePrompt;
