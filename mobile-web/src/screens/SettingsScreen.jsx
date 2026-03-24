import { useQuery, useAction, useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { useSubscription } from '../hooks/useSubscription';
import { PolarEmbedCheckout } from '@polar-sh/checkout/embed';
import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useClerk } from '@clerk/clerk-react';

function SettingsScreen() {
  const { signOut } = useClerk();
  const user = useQuery(api.users.getCurrentUser);
  const { isPremium, tier, usage, isLoading, devToggleAvailable, devTestingFree } = useSubscription();
  const devToggle = useMutation(api.subscriptions.devToggleTier);
  const products = useQuery(api.polar.getConfiguredProducts);
  const generateCheckoutLink = useAction(api.polar.generateCheckoutLink);
  const generatePortalUrl = useAction(api.polar.generateCustomerPortalUrl);
  const [searchParams, setSearchParams] = useSearchParams();
  const [upgradeLoading, setUpgradeLoading] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [isQuarterly, setIsQuarterly] = useState(searchParams.get('interval') === 'quarterly');
  const autoUpgradeTriggered = useRef(false);

  // Auto-trigger checkout when redirected from registration with ?upgrade=true
  useEffect(() => {
    if (
      searchParams.get('upgrade') === 'true' &&
      !autoUpgradeTriggered.current &&
      !isPremium &&
      products &&
      !isLoading
    ) {
      autoUpgradeTriggered.current = true;
      // Clean up URL params
      setSearchParams({}, { replace: true });
      handleUpgrade();
    }
  }, [products, isLoading, isPremium]);

  if (isLoading || user === undefined) {
    return (
      <div className="settings-page">
        <div className="settings-loading">Loading...</div>
      </div>
    );
  }

  const handleUpgrade = async () => {
    const product = isQuarterly ? products?.premiumQuarterly : products?.premiumMonthly;
    const productId = product?.id;
    if (!productId) {
      console.error('Product not found for checkout:', {
        isQuarterly,
        productsLoaded: products !== undefined,
        monthlyExists: !!products?.premiumMonthly,
        quarterlyExists: !!products?.premiumQuarterly,
      });
      setActionError('Subscription plans are temporarily unavailable. Please try again later.');
      return;
    }
    setUpgradeLoading(true);
    setActionError(null);
    try {
      const { url } = await generateCheckoutLink({
        productIds: [productId],
        origin: window.location.origin,
        successUrl: window.location.origin + '/settings',
      });
      if (url) await PolarEmbedCheckout.create(url, { theme: 'light' });
    } catch (err) {
      console.error('Failed to generate checkout link:', err);
      setActionError('Failed to open checkout: ' + (err.message || 'Unknown error'));
    } finally {
      setUpgradeLoading(false);
    }
  };

  const handleManageSubscription = async () => {
    setPortalLoading(true);
    setActionError(null);
    try {
      const { url } = await generatePortalUrl();
      if (url) window.location.href = url;
    } catch (err) {
      console.error('Failed to generate portal URL:', err);
      setActionError('Failed to open subscription portal: ' + (err.message || 'Unknown error'));
    } finally {
      setPortalLoading(false);
    }
  };

  return (
    <div className="settings-page">
      {/* Account Section */}
      <div className="settings-card">
        <h2 className="settings-card-title">Account</h2>
        <div className="settings-row">
          <span className="settings-label">Email</span>
          <span className="settings-value">{user?.email || '—'}</span>
        </div>
        <div className="settings-row">
          <span className="settings-label">Plan</span>
          <span className={`settings-tier-badge ${isPremium ? 'pro' : 'free'}`}>
            {isPremium ? 'Pro' : 'Free'}
          </span>
        </div>
        {devToggleAvailable && (
          <div className="settings-row">
            <span className="settings-label">Test as Free</span>
            <button
              onClick={() => devToggle()}
              style={{ padding: '4px 12px', fontSize: '12px', borderRadius: '4px', border: '1px solid #ddd', background: devTestingFree ? '#ef4444' : '#e5e7eb', color: devTestingFree ? '#fff' : '#333', cursor: 'pointer' }}
            >
              {devTestingFree ? 'ON' : 'OFF'}
            </button>
          </div>
        )}
      </div>

      {/* Usage Section */}
      <div className="settings-card">
        <h2 className="settings-card-title">
          {isPremium ? 'Your Plan' : 'Usage'}
        </h2>

        {isPremium ? (
          <div className="settings-unlimited-msg">
            All features are unlimited on the Pro plan.
          </div>
        ) : (
          <div className="settings-usage-list">
            <UsageRow
              label="Resume Tailoring"
              period="month"
              count={usage?.resumeTailoring?.count ?? 0}
              limit={usage?.resumeTailoring?.limit ?? 3}
            />
            <UsageRow
              label="Interview Prep"
              period="month"
              count={usage?.interviewPrep?.count ?? 0}
              limit={usage?.interviewPrep?.limit ?? 1}
            />
            <UsageRow
              label="Resume Uploads"
              period="lifetime"
              count={usage?.resumeUploads?.count ?? 0}
              limit={usage?.resumeUploads?.limit ?? 2}
            />
            <UsageRow
              label="Applications"
              period="lifetime"
              count={usage?.applications?.count ?? 0}
              limit={usage?.applications?.limit ?? 10}
            />
          </div>
        )}
      </div>

      {/* Action Button */}
      <div className="settings-card">
        {isPremium ? (
          <button
            className="settings-btn settings-btn-secondary"
            onClick={handleManageSubscription}
            disabled={portalLoading}
          >
            {portalLoading ? 'Loading...' : 'Manage Subscription'}
          </button>
        ) : (
          <div className="settings-upgrade-section">
            <p className="settings-upgrade-text">
              Upgrade to Pro for unlimited access to all features.
            </p>
            <div className="settings-interval-toggle">
              <button
                className={`settings-interval-btn${!isQuarterly ? ' active' : ''}`}
                onClick={() => setIsQuarterly(false)}
              >
                Monthly
              </button>
              <button
                className={`settings-interval-btn${isQuarterly ? ' active' : ''}`}
                onClick={() => setIsQuarterly(true)}
              >
                Quarterly <span style={{ fontSize: '0.75rem', color: '#22c55e' }}>-33%</span>
              </button>
            </div>
            <button
              className="settings-btn settings-btn-primary"
              onClick={handleUpgrade}
              disabled={upgradeLoading}
            >
              {upgradeLoading ? 'Loading...' : `Upgrade to Pro — ${isQuarterly
                ? (products?.premiumQuarterly?.prices?.[0]?.priceAmount ? `$${products.premiumQuarterly.prices[0].priceAmount / 100}/mo` : '$8/mo')
                : (products?.premiumMonthly?.prices?.[0]?.priceAmount ? `$${products.premiumMonthly.prices[0].priceAmount / 100}/mo` : '$12/mo')
              }`}
            </button>
          </div>
        )}
        {actionError && (
          <p style={{ color: '#e53e3e', fontSize: '0.85rem', marginTop: '0.75rem' }}>{actionError}</p>
        )}
      </div>

      {/* Mobile-only logout button */}
      <button className="mobile-logout-btn" onClick={() => signOut({ redirectUrl: '/login' })}>
        Log out
      </button>

    </div>
  );
}

function UsageRow({ label, period, count, limit }) {
  const remaining = Math.max(0, limit - count);
  const pct = limit > 0 ? (count / limit) * 100 : 0;

  return (
    <div className="settings-usage-row">
      <div className="settings-usage-header">
        <span className="settings-usage-label">{label}</span>
        <span className="settings-usage-count">
          {count}/{limit} used
          <span className="settings-usage-period"> ({period})</span>
        </span>
      </div>
      <div className="settings-usage-bar">
        <div
          className={`settings-usage-fill ${remaining === 0 ? 'depleted' : ''}`}
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>
    </div>
  );
}

export default SettingsScreen;
