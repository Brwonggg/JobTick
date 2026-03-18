import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuth, useSignIn, useSignUp } from '@clerk/clerk-react';

function AuthScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoaded, isSignedIn } = useAuth();
  const { signIn, setActive: setSignInActive, isLoaded: signInLoaded } = useSignIn();
  const { signUp, setActive: setSignUpActive, isLoaded: signUpLoaded } = useSignUp();

  const [activeTab, setActiveTab] = useState(
    location.pathname === '/register' ? 'register' : 'login'
  );

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Register form state
  const [registerName, setRegisterName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [registerError, setRegisterError] = useState('');
  const [registerLoading, setRegisterLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [clerkTimedOut, setClerkTimedOut] = useState(false);

  useEffect(() => {
    if (isLoaded) return;
    const timer = setTimeout(() => setClerkTimedOut(true), 10000);
    return () => clearTimeout(timer);
  }, [isLoaded]);

  const searchParams = new URLSearchParams(location.search);
  const planParam = searchParams.get('plan');
  const intervalParam = searchParams.get('interval') || 'monthly';
  const upgradeRedirect = planParam === 'pro'
    ? `/settings?upgrade=true&interval=${intervalParam}`
    : '/home';

  useEffect(() => {
    setActiveTab(location.pathname === '/register' ? 'register' : 'login');
  }, [location.pathname]);

  // Auto-trigger Google OAuth after redirect from failed password attempt
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('auto_google') === 'true' && signInLoaded) {
      handleGoogleSignIn();
    }
  }, [signInLoaded]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    navigate(tab === 'register' ? '/register' : '/login', { replace: true });
  };

  const handleGoogleSignIn = async () => {
    if (!signInLoaded) return;
    setGoogleLoading(true);
    try {
      await signIn.authenticateWithRedirect({
        strategy: 'oauth_google',
        redirectUrl: '/sso-callback',
        redirectUrlComplete: upgradeRedirect,
      });
    } catch (err) {
      setLoginError(err.errors?.[0]?.message || 'Google sign in failed. Please try again.');
      setGoogleLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!signInLoaded) return;
    setLoginLoading(true);
    setLoginError('');
    try {
      const result = await signIn.create({
        identifier: loginEmail,
        strategy: 'password',
        password: loginPassword,
      });
      if (result.status === 'complete') {
        await setSignInActive({ session: result.createdSessionId });
        navigate(upgradeRedirect, { replace: true });
      }
    } catch (err) {
      const msg = err.errors?.[0]?.message || err.message || '';
      if (msg.toLowerCase().includes('strategy') || msg.toLowerCase().includes('verification')) {
        window.location.href = `${location.pathname}?auto_google=true`;
        return;
      } else {
        setLoginError(msg || 'Sign in failed. Please try again.');
      }
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!signUpLoaded) return;
    setRegisterLoading(true);
    setRegisterError('');
    try {
      const nameParts = registerName.trim().split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';
      const result = await signUp.create({
        firstName,
        lastName,
        emailAddress: registerEmail,
        password: registerPassword,
      });
      if (result.status === 'complete') {
        await setSignUpActive({ session: result.createdSessionId });
        navigate(upgradeRedirect, { replace: true });
      } else {
        setRegisterError('Please check your email to verify your account.');
      }
    } catch (err) {
      setRegisterError(err.errors?.[0]?.message || 'Sign up failed. Please try again.');
    } finally {
      setRegisterLoading(false);
    }
  };

  if (!isLoaded) {
    return (
      <div className="auth-split" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
        <div className="loading-spinner" />
        {clerkTimedOut && (
          <div style={{ textAlign: 'center', maxWidth: '300px' }}>
            <p style={{ fontSize: '13px', color: '#999', marginBottom: '12px' }}>
              Authentication is taking longer than expected.
            </p>
            <button
              onClick={() => window.location.reload()}
              style={{ padding: '8px 20px', borderRadius: '6px', border: '1px solid #ddd', background: '#fff', color: '#333', cursor: 'pointer', fontSize: '13px' }}
            >
              Refresh page
            </button>
          </div>
        )}
      </div>
    );
  }

  // If already signed in, redirect away from auth page
  if (isSignedIn) {
    return <Navigate to={upgradeRedirect} replace />;
  }

  return (
    <div className="auth-split">
      <div className="auth-card">
        {/* Left panel */}
        <div className="auth-left-panel">
          <button className="auth-back-btn" onClick={() => navigate('/')}>
            ← Back
          </button>

          <div className="auth-left-content">
            <h1 className="auth-left-heading">
              Auth, search, and career growth powered by AI.
            </h1>
            <p className="auth-left-desc">
              We lean on JobTick AI so every application stays relevant. No clutter, no surprises—just your growth.
            </p>
          </div>

          <ul className="auth-left-features">
            <li>AI-matched job recommendations</li>
            <li>Smart resume tailoring</li>
            <li>Application tracking & analytics</li>
          </ul>
        </div>

        {/* Right panel */}
        <div className="auth-right-panel">
          <div className="auth-header-mini">
            <img src="/logo.png" alt="JobTick" className="auth-logo-icon" />
            <div className="auth-brand-info">
              <h2>JobTick</h2>
              <p>Your AI career companion</p>
            </div>
          </div>

          <div className="auth-form-container">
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

            <button
              className="auth-google-btn"
              onClick={handleGoogleSignIn}
              disabled={googleLoading}
              type="button"
            >
              <svg viewBox="0 0 24 24" width="18" height="18">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              {googleLoading ? 'Redirecting...' : 'Continue with Google'}
            </button>

            <div className="auth-divider">
              <span>or</span>
            </div>

            {activeTab === 'login' ? (
              <form onSubmit={handleLogin}>
                <div className="auth-form-field">
                  <label className="auth-form-label">Email</label>
                  <input
                    className="auth-form-input"
                    type="email"
                    placeholder="you@example.com"
                    value={loginEmail}
                    onChange={e => setLoginEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="auth-form-field">
                  <label className="auth-form-label">Password</label>
                  <input
                    className="auth-form-input"
                    type="password"
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={e => setLoginPassword(e.target.value)}
                    required
                  />
                </div>
                {loginError && <p className="auth-error-msg">{loginError}</p>}
                <button className="auth-submit-btn" type="submit" disabled={loginLoading}>
                  {loginLoading ? 'Signing in...' : 'Sign in'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister}>
                <div className="auth-form-field">
                  <label className="auth-form-label">Full name</label>
                  <input
                    className="auth-form-input"
                    type="text"
                    placeholder="Nia Patel"
                    value={registerName}
                    onChange={e => setRegisterName(e.target.value)}
                    required
                  />
                </div>
                <div className="auth-form-field">
                  <label className="auth-form-label">Email</label>
                  <input
                    className="auth-form-input"
                    type="email"
                    placeholder="you@example.com"
                    value={registerEmail}
                    onChange={e => setRegisterEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="auth-form-field">
                  <label className="auth-form-label">Password</label>
                  <input
                    className="auth-form-input"
                    type="password"
                    placeholder="••••••••"
                    value={registerPassword}
                    onChange={e => setRegisterPassword(e.target.value)}
                    required
                  />
                </div>
                {registerError && <p className="auth-error-msg">{registerError}</p>}
                <button className="auth-submit-btn" type="submit" disabled={registerLoading}>
                  {registerLoading ? 'Creating account...' : 'Create account'}
                </button>
              </form>
            )}

            <div className="auth-footer-text">
              By continuing you agree to the JobTick Terms and confirm data is stored privately per-user via secure AI processing.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AuthScreen;
