import { useNavigate } from 'react-router-dom';
import { useSubscription } from '../hooks/useSubscription';

export default function UpgradeBanner() {
  const { isPremium, isLoading } = useSubscription();
  const navigate = useNavigate();

  if (isLoading || isPremium) return null;

  return (
    <div className="upgrade-banner">
      <span className="upgrade-banner-text">
        Unlock unlimited applications, AI resume parsing, analytics, and more.
      </span>
      <button
        className="upgrade-banner-btn"
        onClick={() => navigate('/settings')}
      >
        Upgrade to Pro — $20/mo
      </button>
    </div>
  );
}
