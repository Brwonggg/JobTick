import { useQuery, useAction, useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { useSubscription } from '../hooks/useSubscription';
import { PolarEmbedCheckout } from '@polar-sh/checkout/embed';
import { useState } from 'react';

function SettingsScreen() {
  const user = useQuery(api.users.getCurrentUser);
  const { isPremium, tier, usage, isLoading } = useSubscription();
  const products = useQuery(api.polar.getConfiguredProducts);
  const generateCheckoutLink = useAction(api.polar.generateCheckoutLink);
  const generatePortalUrl = useAction(api.polar.generateCustomerPortalUrl);
  const [upgradeLoading, setUpgradeLoading] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);
  // --- DEV ONLY ---
  const devSetTier = useMutation(api.subscriptions.devSetTier);
  const [devLoading, setDevLoading] = useState(false);
  const handleDevTier = async (newTier) => {
    setDevLoading(true);
    try {
      localStorage.removeItem('dev_force_tier');
      await devSetTier({ tier: newTier });
    } catch (err) {
      console.error('devSetTier failed:', err);
      alert('Failed to switch tier: ' + err.message);
    } finally {
      setDevLoading(false);
    }
  };
  // --- END DEV ONLY ---

  if (isLoading || user === undefined) {
    return (
      <div className="settings-page">
        <div className="settings-loading">Loading...</div>
      </div>
    );
  }

  const handleUpgrade = async () => {
    const productId = products?.premiumMonthly?.id;
    if (!productId) return;
    setUpgradeLoading(true);
    try {
      const { url } = await generateCheckoutLink({
        productIds: [productId],
        origin: window.location.origin,
        successUrl: window.location.origin + '/settings',
      });
      if (url) await PolarEmbedCheckout.create(url, { theme: 'light' });
    } catch (err) {
      console.error('Failed to generate checkout link:', err);
    } finally {
      setUpgradeLoading(false);
    }
  };

  const handleManageSubscription = async () => {
    setPortalLoading(true);
    try {
      const { url } = await generatePortalUrl();
      if (url) window.location.href = url;
    } catch (err) {
      console.error('Failed to generate portal URL:', err);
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
              label="ATS Scoring"
              period="month"
              count={usage?.atsScore?.count ?? 0}
              limit={usage?.atsScore?.limit ?? 3}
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
            <button
              className="settings-btn settings-btn-primary"
              onClick={handleUpgrade}
              disabled={upgradeLoading || !products?.premiumMonthly}
            >
              {upgradeLoading ? 'Loading...' : 'Upgrade to Pro — $20/mo'}
            </button>
          </div>
        )}
      </div>

      {/* --- DEV ONLY: tier toggle (remove before launch) --- */}
      <div className="settings-card dev-tier-toggle">
        <h2 className="settings-card-title">Dev: View As</h2>
        <div className="dev-tier-toggle-btns">
          <button
            className={`dev-tier-btn ${tier === 'free' ? 'active' : ''}`}
            onClick={() => handleDevTier('free')}
            disabled={devLoading}
          >
            {devLoading ? '...' : 'Free'}
          </button>
          <button
            className={`dev-tier-btn ${tier === 'premium' ? 'active' : ''}`}
            onClick={() => handleDevTier('premium')}
            disabled={devLoading}
          >
            {devLoading ? '...' : 'Pro'}
          </button>
        </div>
      </div>
      {/* --- END DEV ONLY --- */}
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
