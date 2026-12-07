import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext';
import GoogleSignInButton from '../components/GoogleSignInButton';
import { BookOpenIcon } from '../components/Icons';

function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const navigate = useNavigate();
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
      } catch (e) {
        // ignore
      }
    }

    navigate('/', { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      setLoading(false);
      return;
    }

    try {
      const rawApiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      const baseUrl = rawApiUrl.replace(/\/+$/, '');

      const response = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Registration failed. Please try again.');
      }

      completeAuthSession(data);
    } catch (err) {
      console.error('Registration error:', err);
      setError(err.message || 'An unexpected error occurred during registration.');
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
          <h1 className="auth-title">Create Patron Account</h1>
          <p className="auth-subtitle">Join to borrow volumes, write reviews, and reserve study rooms</p>
        </div>

        {error && (
          <div className="auth-error-banner" role="alert">
            {error}
          </div>
        )}

        <GoogleSignInButton
          onSuccess={completeAuthSession}
          onError={(msg) => setError(msg)}
          label="Sign up with Google"
        />

        <div className="auth-divider" role="separator">
          <span>or register with email</span>
        </div>

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className="form-group">
            <label htmlFor="register-name" className="form-label">
              Full name
            </label>
            <input
              id="register-name"
              type="text"
              name="name"
              className="form-input"
              placeholder="Jane Doe"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoComplete="name"
            />
          </div>

          <div className="form-group">
            <label htmlFor="register-email" className="form-label">
              Email address
            </label>
            <input
              id="register-email"
              type="email"
              name="email"
              className="form-input"
              placeholder="jane@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label htmlFor="register-password" className="form-label">
              Password (minimum 6 characters)
            </label>
            <input
              id="register-password"
              type="password"
              name="password"
              className="form-input"
              placeholder="Create a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              autoComplete="new-password"
            />
          </div>

          <button
            type="submit"
            className="btn-auth-submit"
            disabled={loading}
          >
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            Already have a patron account?{' '}
            <Link to="/login" className="auth-link">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default RegisterPage;
