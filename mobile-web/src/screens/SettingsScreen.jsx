import { useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { useClerk } from '@clerk/clerk-react';
import { useCredits } from '../hooks/useCredits';

function SettingsScreen() {
  const { signOut } = useClerk();
  const user = useQuery(api.users.getCurrentUser);
  const credits = useCredits();

  if (credits === undefined || user === undefined) {
    return (
      <div className="settings-page">
        <div className="settings-loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="settings-page">
      {/* Account Section */}
      <div className="settings-card">
        <h2 className="settings-card-title">Account</h2>
        <div className="settings-row">
          <span className="settings-label">Email</span>
          <span className="settings-value">{user?.email || '—'}</span>
        </div>
      </div>

      {/* Credits Section */}
      {credits && (
        <div className="settings-card">
          <h2 className="settings-card-title">AI Credits</h2>
          {credits.unlimited ? (
            <div className="settings-unlimited-msg">Your admin account has no daily credit limit.</div>
          ) : (
            <div className="settings-usage-list">
              <div className="settings-usage-row">
                <div className="settings-usage-header">
                  <span className="settings-usage-label">Used today</span>
                  <span className="settings-usage-count">
                    {credits.limit - credits.left}/{credits.limit}
                    <span className="settings-usage-period"> (resets at midnight, Singapore time)</span>
                  </span>
                </div>
                <div className="settings-usage-bar">
                  <div
                    className={`settings-usage-fill ${credits.left === 0 ? 'depleted' : ''}`}
                    style={{ width: `${((credits.limit - credits.left) / credits.limit) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          )}
          {credits.notice && <p style={{ color: '#b91c1c', fontSize: '0.85rem', marginTop: '0.75rem' }}>{credits.notice}</p>}
        </div>
      )}

      {/* Mobile-only logout button */}
      <button className="mobile-logout-btn" onClick={() => signOut({ redirectUrl: '/login' })}>
        Log out
      </button>
    </div>
  );
}

export default SettingsScreen;
