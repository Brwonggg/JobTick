import { useNavigate } from 'react-router-dom';

/**
 * Reusable upgrade prompt shown when a user hits a free tier limit or tries a premium feature.
 *
 * Props:
 * - feature: string — name of the feature (e.g., "Resume Tailoring")
 * - message: string — custom message (optional, defaults to generic)
 * - remaining: number | null — remaining uses (if applicable, for limited features)
 * - limit: number | null — total limit (if applicable)
 * - compact: boolean — use inline/compact layout instead of card
 * - lifetime: boolean — the limit never resets (don't say "this month")
 */
export default function UpgradePrompt({ feature, message, remaining, limit, compact = false, lifetime = false }) {
  const navigate = useNavigate();
  const period = lifetime ? '' : ' this month';

  const defaultMessage = remaining !== undefined && remaining !== null
    ? `You've used ${limit - remaining} of ${limit} free ${feature}${period}.`
    : `${feature} is available on the Pro plan.`;

  const displayMessage = message || defaultMessage;

  if (compact) {
    return (
      <div className="upgrade-prompt-inline">
        <span className="upgrade-prompt-inline-text">{displayMessage}</span>
        <button className="upgrade-prompt-inline-btn" onClick={() => navigate('/settings')}>
          Upgrade to Pro
        </button>
      </div>
    );
  }

  return (
    <div className="upgrade-prompt">
      <div className="upgrade-prompt-icon">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2L2 7l10 5 10-5-10-5z"/>
          <path d="M2 17l10 5 10-5"/>
          <path d="M2 12l10 5 10-5"/>
        </svg>
      </div>
      <p className="upgrade-prompt-text">{displayMessage}</p>
      {remaining !== undefined && remaining !== null && remaining > 0 && (
        <p className="upgrade-prompt-remaining">
          {remaining} use{remaining !== 1 ? 's' : ''} remaining{period}
        </p>
      )}
      {(remaining === 0 || remaining === undefined || remaining === null) && (
        <button className="upgrade-prompt-btn" onClick={() => navigate('/settings')}>
          Upgrade to Pro
        </button>
      )}
    </div>
  );
}
