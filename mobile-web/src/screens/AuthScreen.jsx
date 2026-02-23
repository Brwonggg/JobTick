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
      {/* Left panel - branding */}
      <div className="auth-left-panel">
        <div className="auth-left-content">
          <div className="auth-left-logo">JobTailor</div>
          <h1 className="auth-left-heading">
            Your AI-powered career companion.
          </h1>
          <p className="auth-left-desc">
            Get personalized job recommendations tailored to your skills, experience, and career goals.
          </p>
          <ul className="auth-left-features">
            <li>AI-matched job recommendations</li>
            <li>Smart resume tailoring</li>
            <li>Application tracking & analytics</li>
          </ul>
        </div>
      </div>

      {/* Right panel - form */}
      <div className="auth-right-panel">
        <div className="auth-form-container">
          {/* Tab toggle */}
          <div className="auth-tabs">
            <button
              className={`auth-tab ${activeTab === 'register' ? 'active' : ''}`}
              onClick={() => switchTab('register')}
            >
              Create account
            </button>
            <button
              className={`auth-tab ${activeTab === 'login' ? 'active' : ''}`}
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
                    placeholder="you@email.com"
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
                    placeholder="Enter your password"
                    required
                  />
                </div>

                <button type="submit" className="btn btn-primary btn-block" disabled={loginLoading}>
                  {loginLoading ? 'Signing in...' : 'Sign In'}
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
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Must be 8-72 characters
                  </p>
                </div>

                <div className="form-group">
                  <label className="form-label">Confirm Password</label>
                  <input
                    type="password"
                    name="confirmPassword"
                    className="form-input"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Confirm your password"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Date of Birth</label>
                  <input
                    type="date"
                    name="date_of_birth"
                    className="form-input"
                    value={formData.date_of_birth}
                    onChange={handleChange}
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

                <button type="submit" className="btn btn-primary btn-block" disabled={registerLoading}>
                  {registerLoading ? 'Creating account...' : 'Create Account'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default AuthScreen;
