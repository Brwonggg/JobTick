import { useLocation, useNavigate } from 'react-router-dom';
import { useClerk } from '@clerk/clerk-react';

const BriefcaseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
  </svg>
);

const DashboardIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="7" height="9" rx="1"/>
    <rect x="14" y="3" width="7" height="5" rx="1"/>
    <rect x="14" y="12" width="7" height="9" rx="1"/>
    <rect x="3" y="16" width="7" height="5" rx="1"/>
  </svg>
);

const SearchIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8"/>
    <line x1="21" y1="21" x2="16.65" y2="16.65"/>
  </svg>
);

const ProfileIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
    <circle cx="12" cy="7" r="4"/>
  </svg>
);

const AnalyticsIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="20" x2="18" y2="10"/>
    <line x1="12" y1="20" x2="12" y2="4"/>
    <line x1="6" y1="20" x2="6" y2="14"/>
  </svg>
);

const LogoutIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
    <polyline points="16 17 21 12 16 7"/>
    <line x1="21" y1="12" x2="9" y2="12"/>
  </svg>
);

function TopNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useClerk();

  const isLanding = location.pathname === '/';
  const isAuth = ['/login', '/register'].includes(location.pathname);

  // Hide on landing and auth screens (landing has its own built-in header)
  if (isLanding || isAuth) {
    return null;
  }

  const handleLogout = () => {
    signOut({ redirectUrl: '/login' });
  };

  const navItems = [
    { path: '/home', label: 'Dashboard', Icon: DashboardIcon },
    { path: '/search', label: 'Search', Icon: SearchIcon },
    { path: '/profile', label: 'Profile', Icon: ProfileIcon },
    { path: '/analytics', label: 'Analytics', Icon: AnalyticsIcon },
  ];

  return (
    <nav className="sidebar">
      {/* Logo — matches landing page */}
      <div className="sidebar-header">
        <div className="sidebar-logo" onClick={() => navigate('/home')}>
          <div className="sidebar-logo-icon">
            <BriefcaseIcon />
          </div>
          <span className="sidebar-logo-text">JobTailor</span>
        </div>
      </div>

      {/* Navigation items */}
      <div className="sidebar-nav">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <button
              key={item.path}
              className={`sidebar-link ${isActive ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <item.Icon />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Bottom section — Logout */}
      <div className="sidebar-bottom">
        <button
          className="sidebar-link sidebar-logout"
          onClick={handleLogout}
        >
          <LogoutIcon />
          <span>Log out</span>
        </button>
      </div>
    </nav>
  );
}

export default TopNav;
