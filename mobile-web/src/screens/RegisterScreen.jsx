import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';

function RegisterScreen() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    date_of_birth: '',
    user_type: 'student',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    if (formData.password.length > 72) {
      setError('Password must be 72 characters or less');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      await authAPI.register({
        email: formData.email,
        password: formData.password,
        date_of_birth: formData.date_of_birth,
        user_type: formData.user_type,
      });

      // Auto-login after registration
      const response = await authAPI.login(formData.email, formData.password);
      localStorage.setItem('access_token', response.access_token);
      localStorage.setItem('token_type', response.token_type);
      navigate('/home');
    } catch (err) {
      console.error('Registration error:', err);

      // Get detailed error message
      let errorMessage = 'Registration failed. Please try again.';

      if (err.response) {
        // Server responded with error
        const { status, data } = err.response;

        if (data?.detail) {
          // Backend provided detailed error
          if (typeof data.detail === 'string') {
            errorMessage = data.detail;
          } else if (Array.isArray(data.detail)) {
            // Validation errors from FastAPI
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
        // Request made but no response
        errorMessage = 'Cannot connect to server. Please check your connection.';
      }

      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">Create Account</h1>
        <p className="auth-subtitle">Join JobTailor to get started</p>

        {error && (
          <div className="alert alert-error">{error}</div>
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
              placeholder="your@email.com"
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

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <div className="auth-link">
          Already have an account? <a href="/login">Sign in</a>
        </div>
      </div>
    </div>
  );
}

export default RegisterScreen;
