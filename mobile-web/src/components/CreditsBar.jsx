import { useCredits } from '../hooks/useCredits';

export default function CreditsBar() {
  const credits = useCredits();
  if (!credits) return null;

  const balance = credits.unlimited
    ? 'AI credits: unlimited (admin)'
    : `${credits.left} of ${credits.limit} AI credits left today · resets at midnight (Singapore time)`;

  return (
    <div className={`credits-bar${credits.notice ? ' credits-bar-blocked' : ''}`}>
      {credits.notice || balance}
    </div>
  );
}
