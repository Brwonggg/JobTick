import { useLocation, useNavigate } from 'react-router-dom';

const DashboardIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <path d="M9 12l2 2 4-4"/>
  </svg>
);

const JobsIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8"/>
    <line x1="21" y1="21" x2="16.65" y2="16.65"/>
  </svg>
);

const ProfileIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
    <circle cx="12" cy="7" r="4"/>
  </svg>
);

const AnalyticsIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="20" x2="18" y2="10"/>
    <line x1="12" y1="20" x2="12" y2="4"/>
    <line x1="6" y1="20" x2="6" y2="14"/>
  </svg>
);

function TopNav() {
  const location = useLocation();
  const navigate = useNavigate();

  const isLanding = location.pathname === '/';
  const isAuth = ['/login', '/register'].includes(location.pathname);

  // Hide on auth screens only
  if (isAuth) {
    return null;
  }

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('token_type');
    navigate('/login');
  };

  const navItems = [
    { path: '/home', label: 'Dashboard', Icon: DashboardIcon },
    { path: '/search', label: 'Jobs', Icon: JobsIcon },
    { path: '/profile', label: 'Profile', Icon: ProfileIcon },
    { path: '/analytics', label: 'Analytics', Icon: AnalyticsIcon },
  ];

  // Landing page nav: logo + feature links + Log in / Get Started
  if (isLanding) {
    const scrollTo = (id) => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    };

    return (
      <div className="top-nav">
        <div className="top-nav-inner">
          <div className="nav-logo" onClick={() => navigate('/')}>
            JobTailor
          </div>
          <div className="nav-links">
            <button className="nav-link" onClick={() => scrollTo('ai-tailoring')}>AI Tailoring</button>
            <button className="nav-link" onClick={() => scrollTo('ats-scoring')}>ATS Scoring</button>
            <button className="nav-link" onClick={() => scrollTo('app-tracking')}>Tracking</button>
            <button className="nav-link" onClick={() => scrollTo('ats-scoring')}>Compare</button>
            <button
              className="nav-link"
              onClick={() => navigate('/login')}
            >
              Log in
            </button>
            <button
              className="btn btn-dark"
              style={{ padding: '8px 20px', fontSize: '14px' }}
              onClick={() => navigate('/register')}
            >
              Get Started
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="top-nav">
      <div className="top-nav-inner">
        <div className="nav-logo" onClick={() => navigate('/home')}>
          JobTailor
        </div>
        <div className="nav-links">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.path}
                className={`nav-link ${isActive ? 'active' : ''}`}
                onClick={() => navigate(item.path)}
              >
                <item.Icon />
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            className="nav-link"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}

export default TopNav;
