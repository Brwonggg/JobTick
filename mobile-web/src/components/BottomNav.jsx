import { useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';

// --- Tab Icons ---

const HomeOutline = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="7" height="9" rx="1"/>
    <rect x="14" y="3" width="7" height="5" rx="1"/>
    <rect x="14" y="12" width="7" height="9" rx="1"/>
    <rect x="3" y="16" width="7" height="5" rx="1"/>
  </svg>
);
const HomeFilled = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="7" height="9" rx="1"/>
    <rect x="14" y="3" width="7" height="5" rx="1"/>
    <rect x="14" y="12" width="7" height="9" rx="1"/>
    <rect x="3" y="16" width="7" height="5" rx="1"/>
  </svg>
);

const DailyOutline = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/>
    <rect x="9" y="3" width="6" height="4" rx="1"/>
    <path d="M9 14l2 2 4-4"/>
  </svg>
);
const DailyFilled = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/>
    <rect x="9" y="3" width="6" height="4" rx="1"/>
    <path d="M9 14l2 2 4-4" stroke="white"/>
  </svg>
);

const ProfileOutline = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
    <circle cx="12" cy="7" r="4"/>
  </svg>
);
const ProfileFilled = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
    <circle cx="12" cy="7" r="4"/>
  </svg>
);

const AnalyticsOutline = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="20" x2="18" y2="10"/>
    <line x1="12" y1="20" x2="12" y2="4"/>
    <line x1="6" y1="20" x2="6" y2="14"/>
  </svg>
);
const AnalyticsFilled = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="20" x2="18" y2="10"/>
    <line x1="12" y1="20" x2="12" y2="4"/>
    <line x1="6" y1="20" x2="6" y2="14"/>
  </svg>
);

const ResourcesOutline = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
  </svg>
);
const ResourcesFilled = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
  </svg>
);

const MoreOutline = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="1"/>
    <circle cx="12" cy="5" r="1"/>
    <circle cx="12" cy="19" r="1"/>
  </svg>
);
const MoreFilled = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="2"/>
    <circle cx="12" cy="5" r="2"/>
    <circle cx="12" cy="19" r="2"/>
  </svg>
);

// --- Menu item icons (inline, small) ---

const TemplatesIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
    <polyline points="22,6 12,13 2,6"/>
  </svg>
);

const InterviewIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
  </svg>
);

const BlogsIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
  </svg>
);

const DailyMenuIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/>
    <rect x="9" y="3" width="6" height="4" rx="1"/>
    <path d="M9 14l2 2 4-4"/>
  </svg>
);

const AnalyticsMenuIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="20" x2="18" y2="10"/>
    <line x1="12" y1="20" x2="12" y2="4"/>
    <line x1="6" y1="20" x2="6" y2="14"/>
  </svg>
);

const SettingsIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
    <circle cx="12" cy="7" r="4"/>
  </svg>
);

const LogoutIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
    <polyline points="16 17 21 12 16 7"/>
    <line x1="21" y1="12" x2="9" y2="12"/>
  </svg>
);

// --- Path groups for active state detection ---
const RESOURCES_PATHS = ['/templates', '/interview-prep', '/resources'];
const SETTINGS_PATH = '/settings';

function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const [resourcesOpen, setResourcesOpen] = useState(false);

  const navTabs = {
    home:      { path: '/home', label: 'Home', OutlineIcon: HomeOutline, FilledIcon: HomeFilled },
    profile:   { path: '/profile', label: 'Profile', OutlineIcon: ProfileOutline, FilledIcon: ProfileFilled },
    analytics: { path: '/analytics', label: 'Analytics', OutlineIcon: AnalyticsOutline, FilledIcon: AnalyticsFilled },
  };

  const resourcesItems = [
    { path: '/templates', label: 'Email Templates', Icon: TemplatesIcon },
    { path: '/interview-prep', label: 'Interview Prep', Icon: InterviewIcon },
    { path: '/resources', label: 'Engineering Blogs', Icon: BlogsIcon },
  ];

  // Don't show nav on auth/landing screens
  if (location.pathname === '/login' || location.pathname === '/register' || location.pathname === '/') {
    return null;
  }

  const isResourcesActive = RESOURCES_PATHS.includes(location.pathname);
  const isSettingsActive = location.pathname === SETTINGS_PATH;

  const handleNavigate = (path) => {
    navigate(path);
    setResourcesOpen(false);
  };

  return (
    <>
      {/* Overlay to close menus */}
      {resourcesOpen && (
        <div className="more-menu-overlay" onClick={() => { setResourcesOpen(false); }} />
      )}

      {/* Resources menu panel */}
      {resourcesOpen && (
        <div className="more-menu">
          {resourcesItems.map((item) => (
            <button
              key={item.path}
              className={`more-menu-item ${location.pathname === item.path ? 'active' : ''}`}
              onClick={() => handleNavigate(item.path)}
            >
              <item.Icon />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Bottom nav bar — order: Home, Resources, Profile, Analytics, More */}
      <div className="bottom-nav">
        {/* Home */}
        {(() => {
          const t = navTabs.home;
          const isActive = location.pathname === t.path;
          const Icon = isActive ? t.FilledIcon : t.OutlineIcon;
          return (
            <div className={`nav-item ${isActive ? 'active' : ''}`} onClick={() => { setResourcesOpen(false); navigate(t.path); }}>
              <Icon /><span className="nav-label">{t.label}</span>
            </div>
          );
        })()}

        {/* Resources */}
        <div
          className={`nav-item ${isResourcesActive || resourcesOpen ? 'active' : ''}`}
          onClick={() => { setResourcesOpen(!resourcesOpen); }}
        >
          {isResourcesActive || resourcesOpen ? <ResourcesFilled /> : <ResourcesOutline />}
          <span className="nav-label">Resources</span>
        </div>

        {/* Profile */}
        {(() => {
          const t = navTabs.profile;
          const isActive = location.pathname === t.path || location.pathname.startsWith('/profile');
          const Icon = isActive ? t.FilledIcon : t.OutlineIcon;
          return (
            <div className={`nav-item ${isActive ? 'active' : ''}`} onClick={() => { setResourcesOpen(false); navigate(t.path); }}>
              <Icon /><span className="nav-label">{t.label}</span>
            </div>
          );
        })()}

        {/* Analytics */}
        {(() => {
          const t = navTabs.analytics;
          const isActive = location.pathname === t.path;
          const Icon = isActive ? t.FilledIcon : t.OutlineIcon;
          return (
            <div className={`nav-item ${isActive ? 'active' : ''}`} onClick={() => { setResourcesOpen(false); navigate(t.path); }}>
              <Icon /><span className="nav-label">{t.label}</span>
            </div>
          );
        })()}

        {/* Settings */}
        <div
          className={`nav-item ${isSettingsActive ? 'active' : ''}`}
          onClick={() => { setResourcesOpen(false); navigate('/settings'); }}
        >
          {isSettingsActive ? <MoreFilled /> : <MoreOutline />}
          <span className="nav-label">Settings</span>
        </div>
      </div>
    </>
  );
}

export default BottomNav;
