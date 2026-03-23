import { useNavigate } from 'react-router-dom';
import { useSubscription } from '../hooks/useSubscription';
import { useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';

export default function UpgradeBanner() {
  const { isPremium, isLoading } = useSubscription();
  const navigate = useNavigate();
  const products = useQuery(api.polar.getConfiguredProducts);

  if (isLoading || isPremium) return null;

  const priceLabel = products?.premiumMonthly?.prices?.[0]?.priceAmount
    ? `$${products.premiumMonthly.prices[0].priceAmount / 100}/mo`
    : '$12/mo';

  return (
    <div className="upgrade-banner">
      <span className="upgrade-banner-text">
        Unlock unlimited applications, AI resume parsing, analytics, and more.
      </span>
      <button
        className="upgrade-banner-btn"
        onClick={() => navigate('/settings')}
      >
        Upgrade to Pro — {priceLabel}
      </button>
    </div>
  );
}
