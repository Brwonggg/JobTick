import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { SignIn, SignUp, useAuth } from '@clerk/clerk-react';

// Clerk appearance - matches the existing dark button + clean input style
const clerkAppearance = {
  elements: {
    rootBox: { width: '100%' },
    card: { boxShadow: 'none', padding: 0, background: 'transparent' },
    headerTitle: { display: 'none' },
    headerSubtitle: { display: 'none' },
    logoBox: { display: 'none' },
    formFieldInput: {
      borderRadius: '10px',
      border: '1.5px solid #E2E8F0',
      padding: '10px 14px',
      fontSize: '14px',
      background: '#F8FAFC',
    },
    formButtonPrimary: {
      background: '#000',
      borderRadius: '12px',
      padding: '14px',
      fontSize: '14px',
      fontWeight: '600',
    },
    footerAction: { display: 'none' },
    identityPreviewText: { fontSize: '14px' },
    dividerRow: { margin: '16px 0' },
  },
};

function AuthScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isSignedIn } = useAuth();
  const [activeTab, setActiveTab] = useState(
    location.pathname === '/register' ? 'register' : 'login'
  );

  useEffect(() => {
    setActiveTab(location.pathname === '/register' ? 'register' : 'login');
  }, [location.pathname]);

  // Redirect already signed-in users
  useEffect(() => {
    if (isSignedIn) navigate('/home', { replace: true });
  }, [isSignedIn, navigate]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    navigate(tab === 'register' ? '/register' : '/login', { replace: true });
  };

  return (
    <div className="auth-split">
      <div className="auth-card">
        {/* Left panel - branding (unchanged) */}
        <div className="auth-left-panel">
          <button className="auth-back-btn" onClick={() => navigate('/')}>
            ← Back
          </button>

          <div className="auth-left-content">
            <h1 className="auth-left-heading">
              Auth, search, and career growth powered by AI.
            </h1>
            <p className="auth-left-desc">
              We lean on JobTailor AI so every application stays relevant. No clutter, no surprises—just your growth.
            </p>
          </div>

          <ul className="auth-left-features">
            <li>AI-matched job recommendations</li>
            <li>Smart resume tailoring</li>
            <li>Application tracking & analytics</li>
          </ul>
        </div>

        {/* Right panel - Clerk auth */}
        <div className="auth-right-panel">
          <div className="auth-header-mini">
            <div className="auth-logo-icon">JT</div>
            <div className="auth-brand-info">
              <h2>JobTailor</h2>
              <p>Your AI career companion</p>
            </div>
          </div>

          <div className="auth-form-container">
            {/* Tab toggle */}
            <div className="auth-tabs-pill">
              <button
                className={`auth-tab-pill ${activeTab === 'register' ? 'active' : ''}`}
                onClick={() => switchTab('register')}
              >
                Create account
              </button>
              <button
                className={`auth-tab-pill ${activeTab === 'login' ? 'active' : ''}`}
                onClick={() => switchTab('login')}
              >
                Sign in
              </button>
            </div>

            {activeTab === 'login' ? (
              <SignIn
                routing="virtual"
                afterSignInUrl="/home"
                appearance={clerkAppearance}
              />
            ) : (
              <SignUp
                routing="virtual"
                afterSignUpUrl="/home"
                appearance={clerkAppearance}
              />
            )}

            <div className="auth-footer-text">
              By continuing you agree to the JobTailor Terms and confirm data is stored privately per-user via secure AI processing.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AuthScreen;
