import { Link, useNavigate } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext';

function Navbar() {
  const { count } = useReadingList();
  const navigate = useNavigate();

  const token = localStorage.getItem('token') || localStorage.getItem('access_token');
  let user = null;
  try {
    const rawUser = localStorage.getItem('user');
    if (rawUser) user = JSON.parse(rawUser);
  } catch (e) {
    // ignore
  }

  const isLibrarian = user?.role === 'LIBRARIAN';

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="nav-container">
        <Link to="/" className="brand-logo" aria-label="Library Home">
          <span className="logo-icon" aria-hidden="true">📚</span>
          <div className="brand-text">
            <span className="brand-title">Athenaeum</span>
            <span className="brand-subtitle">Patron Catalog</span>
          </div>
        </Link>

        <nav className="nav-links">
          <Link to="/" className="nav-link">
            Catalog
          </Link>

          <Link to="/space-booking" className="nav-link">
            Reserve Space
          </Link>

          <Link
            to="/reading-list"
            className="nav-link reading-list-link"
            aria-label={`Reading list with ${count} books`}
          >
            <span>Reading List</span>
            <span className="reading-list-badge" data-testid="reading-list-count">
              {count}
            </span>
          </Link>

          {isLibrarian && (
            <Link to="/admin" className="nav-link nav-admin-badge">
              Admin
            </Link>
          )}

          {token ? (
            <div className="user-nav-group">
              {user?.name && <span className="nav-user-greeting">Hi, {user.name}</span>}
              <button
                type="button"
                className="btn-nav-logout"
                onClick={handleLogout}
                aria-label="Log out"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="auth-nav-group">
              <Link to="/login" className="nav-link btn-nav-login">
                Sign In
              </Link>
              <Link to="/register" className="nav-link btn-nav-register">
                Register
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
