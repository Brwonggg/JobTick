import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { authAPI } from '../services/api';

function AuthScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState(
    location.pathname === '/register' ? 'register' : 'login'
  );

  useEffect(() => {
    setActiveTab(location.pathname === '/register' ? 'register' : 'login');
  }, [location.pathname]);

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Register state
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    date_of_birth: '',
    user_type: 'student',
  });
  const [registerError, setRegisterError] = useState('');
  const [registerLoading, setRegisterLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const switchTab = (tab) => {
    setActiveTab(tab);
    setLoginError('');
    setRegisterError('');
    navigate(tab === 'register' ? '/register' : '/login', { replace: true });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    try {
      const response = await authAPI.login(loginEmail, loginPassword);
      localStorage.setItem('access_token', response.access_token);
      localStorage.setItem('token_type', response.token_type);
      navigate('/home');
    } catch (err) {
      console.error('Login error:', err);

      let errorMessage = 'Login failed. Please try again.';

      if (err.response) {
        const { status, data } = err.response;

        if (data?.detail) {
          errorMessage = data.detail;
        } else if (status === 401) {
          errorMessage = 'Incorrect email or password. Please try again.';
        } else if (status === 404) {
          errorMessage = 'Account not found. Please sign up first.';
        } else if (status === 422) {
          errorMessage = 'Invalid email or password format.';
        } else if (status === 500) {
          errorMessage = 'Server error. Please try again later.';
        }
      } else if (err.request) {
        errorMessage = 'Cannot connect to server. Please check your connection.';
      }

      setLoginError(errorMessage);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setRegisterError('');

    if (formData.password.length < 8) {
      setRegisterError('Password must be at least 8 characters');
      return;
    }

    if (formData.password.length > 72) {
      setRegisterError('Password must be 72 characters or less');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setRegisterError('Passwords do not match');
      return;
    }

    setRegisterLoading(true);

    try {
      await authAPI.register({
        email: formData.email,
        password: formData.password,
        date_of_birth: formData.date_of_birth,
        user_type: formData.user_type,
      });

      const response = await authAPI.login(formData.email, formData.password);
      localStorage.setItem('access_token', response.access_token);
      localStorage.setItem('token_type', response.token_type);
      navigate('/home');
    } catch (err) {
      console.error('Registration error:', err);

      let errorMessage = 'Registration failed. Please try again.';

      if (err.response) {
        const { status, data } = err.response;

        if (data?.detail) {
          if (typeof data.detail === 'string') {
            errorMessage = data.detail;
          } else if (Array.isArray(data.detail)) {
            errorMessage = data.detail.map(e => e.msg).join(', ');
          }
        } else if (status === 400) {
          errorMessage = 'Invalid registration data. Please check your inputs.';
        } else if (status === 409 || status === 422) {
          errorMessage = 'This email is already registered. Please login instead.';
        } else if (status === 500) {
          errorMessage = 'Server error. Please try again later.';
        }
      } else if (err.request) {
        errorMessage = 'Cannot connect to server. Please check your connection.';
      }

      setRegisterError(errorMessage);
    } finally {
      setRegisterLoading(false);
    }
  };

  return (
    <div className="auth-split">
      <div className="auth-card">
        {/* Left panel - branding */}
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

        {/* Right panel - form */}
        <div className="auth-right-panel">
          <div className="auth-header-mini">
            <div className="auth-logo-icon">JT</div>
            <div className="auth-brand-info">
              <h2>JobTailor</h2>
              <p>Your AI career companion</p>
            </div>
          </div>

          <div className="auth-form-container">
            {/* Tab toggle - Pill style */}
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
              <>
                {loginError && (
                  <div className="alert alert-error">{loginError}</div>
                )}

                <form onSubmit={handleLogin}>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="oburt5669@gmail.com"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Password</label>
                    <input
                      type="password"
                      className="form-input"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                    />
                  </div>

                  <button type="submit" className="btn btn-primary btn-block" style={{ background: '#000', border: 'none', borderRadius: '12px', padding: '14px' }} disabled={loginLoading}>
                    {loginLoading ? 'Signing in...' : 'Sign in'}
                  </button>
                </form>
              </>
            ) : (
              <>
                {registerError && (
                  <div className="alert alert-error">{registerError}</div>
                )}

                <form onSubmit={handleRegister}>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      name="email"
                      className="form-input"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="you@email.com"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Password</label>
                    <input
                      type="password"
                      name="password"
                      className="form-input"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Create a password"
                      minLength={8}
                      maxLength={72}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">I am a...</label>
                    <select
                      name="user_type"
                      className="form-select"
                      value={formData.user_type}
                      onChange={handleChange}
                      required
                    >
                      <option value="teenager">Teenager (14-18)</option>
                      <option value="student">University Student</option>
                      <option value="graduate">Fresh Graduate</option>
                    </select>
                  </div>

                  <button type="submit" className="btn btn-primary btn-block" style={{ background: '#000', border: 'none', borderRadius: '12px', padding: '14px' }} disabled={registerLoading}>
                    {registerLoading ? 'Creating account...' : 'Create account'}
                  </button>
                </form>
              </>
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
