import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuth, useSignIn, useSignUp, useClerk } from '@clerk/clerk-react';

function AuthScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoaded, isSignedIn } = useAuth();
  const { signIn, setActive: setSignInActive, isLoaded: signInLoaded } = useSignIn();
  const { signUp, setActive: setSignUpActive, isLoaded: signUpLoaded } = useSignUp();
  const { signOut } = useClerk();
  const [signingOut, setSigningOut] = useState(false);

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

  useEffect(() => {
    setActiveTab(location.pathname === '/register' ? 'register' : 'login');
  }, [location.pathname]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    navigate(tab === 'register' ? '/register' : '/login', { replace: true });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!signInLoaded) return;
    setLoginLoading(true);
    setLoginError('');
    try {
      const result = await signIn.create({ identifier: loginEmail, password: loginPassword });
      if (result.status === 'complete') {
        await setSignInActive({ session: result.createdSessionId });
        navigate('/home', { replace: true });
      }
    } catch (err) {
      setLoginError(err.errors?.[0]?.message || 'Sign in failed. Please try again.');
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
        navigate('/home', { replace: true });
      } else {
        setRegisterError('Please check your email to verify your account.');
      }
    } catch (err) {
      setRegisterError(err.errors?.[0]?.message || 'Sign up failed. Please try again.');
    } finally {
      setRegisterLoading(false);
    }
  };

  // If user is signed in and lands on /login or /register, sign them out
  // so the auth form is accessible (explicitly visiting login = wanting to re-auth)
  useEffect(() => {
    if (isLoaded && isSignedIn && !signingOut) {
      setSigningOut(true);
      signOut({ redirectUrl: location.pathname }).finally(() => setSigningOut(false));
    }
  }, [isLoaded, isSignedIn]);

  if (!isLoaded || signingOut) return null;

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
              We lean on JobTailor AI so every application stays relevant. No clutter, no surprises—just your growth.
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
            <div className="auth-logo-icon">JT</div>
            <div className="auth-brand-info">
              <h2>JobTailor</h2>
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
              By continuing you agree to the JobTailor Terms and confirm data is stored privately per-user via secure AI processing.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AuthScreen;
