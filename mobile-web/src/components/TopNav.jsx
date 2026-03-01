import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useClerk } from '@clerk/clerk-react';
import { useAction } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { useState } from 'react';
import { useSubscription } from '../hooks/useSubscription';

const BriefcaseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
  </svg>
);

const DashboardIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="7" height="9" rx="1"/>
    <rect x="14" y="3" width="7" height="5" rx="1"/>
    <rect x="14" y="12" width="7" height="9" rx="1"/>
    <rect x="3" y="16" width="7" height="5" rx="1"/>
  </svg>
);

const DailyActionsIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/>
    <rect x="9" y="3" width="6" height="4" rx="1"/>
    <path d="M9 14l2 2 4-4"/>
  </svg>
);

const AnalyticsIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="20" x2="18" y2="10"/>
    <line x1="12" y1="20" x2="12" y2="4"/>
    <line x1="6" y1="20" x2="6" y2="14"/>
  </svg>
);

const CreateIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
  </svg>
);

const TailorIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="6" cy="6" r="3"/>
    <circle cx="6" cy="18" r="3"/>
    <line x1="20" y1="4" x2="8.12" y2="15.88"/>
    <line x1="14.47" y1="14.48" x2="20" y2="20"/>
    <line x1="8.12" y1="8.12" x2="12" y2="12"/>
  </svg>
);

const ResumeIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
    <polyline points="14 2 14 8 20 8"/>
    <line x1="16" y1="13" x2="8" y2="13"/>
    <line x1="16" y1="17" x2="8" y2="17"/>
    <polyline points="10 9 9 9 8 9"/>
  </svg>
);

const TemplatesIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
    <polyline points="22,6 12,13 2,6"/>
  </svg>
);

const ResourcesIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
  </svg>
);

const InterviewPrepIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
    <line x1="9" y1="10" x2="9" y2="10"/>
    <line x1="12" y1="10" x2="12" y2="10"/>
    <line x1="15" y1="10" x2="15" y2="10"/>
  </svg>
);

const AccountUsageIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
    <circle cx="12" cy="7" r="4"/>
  </svg>
);

const SubscriptionIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="1" y="4" width="22" height="16" rx="2" ry="2"/>
    <line x1="1" y1="10" x2="23" y2="10"/>
  </svg>
);

const LogoutIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
    <polyline points="16 17 21 12 16 7"/>
    <line x1="21" y1="12" x2="9" y2="12"/>
  </svg>
);

function TopNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { signOut } = useClerk();
  const { isPremium } = useSubscription();
  const generatePortalUrl = useAction(api.polar.generateCustomerPortalUrl);
  const [portalLoading, setPortalLoading] = useState(false);

  const isLanding = location.pathname === '/';
  const isAuth = ['/login', '/register'].includes(location.pathname);

  if (isLanding || isAuth) return null;

  const handleLogout = () => {
    signOut({ redirectUrl: '/login' });
  };

  const handleManageSubscription = async () => {
    setPortalLoading(true);
    try {
      const { url } = await generatePortalUrl();
      if (url) {
        window.open(url, '_blank');
        return;
      }
    } catch (err) {
      console.error('Failed to generate portal URL:', err);
    } finally {
      setPortalLoading(false);
    }
    navigate('/settings');
  };

  const isProfileTab = (tab) =>
    location.pathname === '/profile' && searchParams.get('tab') === tab;

  const isProfileActive = location.pathname === '/profile';

  return (
    <nav className="sidebar">
      {/* Logo */}
      <div className="sidebar-header">
        <div className="sidebar-logo" onClick={() => navigate('/home')}>
          <div className="sidebar-logo-icon">
            <BriefcaseIcon />
          </div>
          <span className="sidebar-logo-text">JobTailor</span>
        </div>
      </div>

      {/* Navigation */}
      <div className="sidebar-nav">
        {/* Main items */}
        <button
          className={`sidebar-link ${location.pathname === '/home' ? 'active' : ''}`}
          onClick={() => navigate('/home')}
        >
          <DashboardIcon />
          <span>Dashboard</span>
        </button>

        <button
          className={`sidebar-link ${location.pathname === '/daily' ? 'active' : ''}`}
          onClick={() => navigate('/daily')}
        >
          <DailyActionsIcon />
          <span>Daily Actions</span>
        </button>

        <button
          className={`sidebar-link ${location.pathname === '/analytics' ? 'active' : ''}`}
          onClick={() => navigate('/analytics')}
        >
          <AnalyticsIcon />
          <span>Analytics</span>
        </button>

        {/* Profile section */}
        <div className="sidebar-section">
          <span className="sidebar-section-label">Profile</span>

          <button
            className={`sidebar-sublink ${isProfileTab('create') ? 'active' : ''}`}
            onClick={() => navigate('/profile?tab=create')}
          >
            <CreateIcon />
            <span>Create</span>
          </button>

          <button
            className={`sidebar-sublink ${isProfileTab('tailor') ? 'active' : ''}`}
            onClick={() => navigate('/profile?tab=tailor')}
          >
            <TailorIcon />
            <span>Tailor</span>
          </button>

          <button
            className={`sidebar-sublink ${isProfileTab('resumes') || (isProfileActive && !searchParams.get('tab')) ? 'active' : ''}`}
            onClick={() => navigate('/profile?tab=resumes')}
          >
            <ResumeIcon />
            <span>Resumes</span>
          </button>
        </div>

        {/* Resources section */}
        <div className="sidebar-section">
          <span className="sidebar-section-label">Resources</span>

          <button
            className={`sidebar-sublink ${location.pathname === '/templates' ? 'active' : ''}`}
            onClick={() => navigate('/templates')}
          >
            <TemplatesIcon />
            <span>Email Templates</span>
          </button>

          <button
            className={`sidebar-sublink ${location.pathname === '/interview-prep' ? 'active' : ''}`}
            onClick={() => navigate('/interview-prep')}
          >
            <InterviewPrepIcon />
            <span>Interview Prep</span>
          </button>

          <button
            className={`sidebar-sublink ${location.pathname === '/resources' ? 'active' : ''}`}
            onClick={() => navigate('/resources')}
          >
            <ResourcesIcon />
            <span>Engineering Blogs</span>
          </button>
        </div>
      </div>

      {/* Bottom — Settings & Logout */}
      <div className="sidebar-bottom">
        <button
          className={`sidebar-link ${location.pathname === '/settings' ? 'active' : ''}`}
          onClick={() => navigate('/settings')}
        >
          <AccountUsageIcon />
          <span>Account & Usage</span>
        </button>
        <button
          className="sidebar-link"
          onClick={handleManageSubscription}
          disabled={portalLoading}
        >
          <SubscriptionIcon />
          <span>{portalLoading ? 'Loading...' : 'Manage Subscription'}</span>
        </button>
        <button className="sidebar-link sidebar-logout" onClick={handleLogout}>
          <LogoutIcon />
          <span>Log out</span>
        </button>
      </div>
    </nav>
  );
}

export default TopNav;
