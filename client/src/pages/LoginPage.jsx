import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext';
import GoogleSignInButton from '../components/GoogleSignInButton';
import { BookOpenIcon } from '../components/Icons';

function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const navigate = useNavigate();
  const location = useLocation();
  const { readingList, mergeList } = useReadingList();

  const completeAuthSession = (data) => {
    const token = data.access_token || data.token;
    if (token) {
      localStorage.setItem('token', token);
      localStorage.setItem('access_token', token);
    }

    if (data.user) {
      localStorage.setItem('user', JSON.stringify(data.user));

      try {
        const userAccountKey = `user_${data.user.id}_readingList`;
        const savedAccountList = JSON.parse(localStorage.getItem(userAccountKey) || '[]');

        const combined = [...readingList];
        savedAccountList.forEach((accItem) => {
          if (!combined.some((item) => item.id === accItem.id)) {
            combined.push(accItem);
          }
        });

        mergeList(savedAccountList);
        localStorage.setItem(userAccountKey, JSON.stringify(combined));
      } catch (mergeErr) {
        console.warn('Could not merge reading list on login:', mergeErr);
      }
    }

    const destination = location.state?.from?.pathname || '/';
    navigate(destination, { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const rawApiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      const baseUrl = rawApiUrl.replace(/\/+$/, '');

      const response = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed. Please check your credentials.');
      }

      completeAuthSession(data);
    } catch (err) {
      console.error('Login error:', err);
      setError(err.message || 'An unexpected error occurred during login.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page-container">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-mark" aria-hidden="true">
            <BookOpenIcon size={22} />
          </div>
          <h1 className="auth-title">Sign in to Athenaeum</h1>
          <p className="auth-subtitle">Access your reading list, borrow requests, and study spaces</p>
        </div>

        {error && (
          <div className="auth-error-banner" role="alert">
            {error}
          </div>
        )}

        <GoogleSignInButton
          onSuccess={completeAuthSession}
          onError={(msg) => setError(msg)}
          label="Continue with Google"
        />

        <div className="auth-divider" role="separator">
          <span>or sign in with email</span>
        </div>

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className="form-group">
            <label htmlFor="login-email" className="form-label">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              name="email"
              className="form-input"
              placeholder="patron@plp.dev"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password" className="form-label">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              name="password"
              className="form-input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </div>

          <button
            type="submit"
            className="btn-auth-submit"
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            New to the library?{' '}
            <Link to="/register" className="auth-link">
              Create a patron account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
