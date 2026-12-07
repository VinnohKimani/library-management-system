import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext';
import { useToast } from '../context/ToastContext';
import { BookOpenIcon, BookmarkIcon } from './Icons';

function Navbar() {
  const { count, resetForLogout } = useReadingList();
  const toast = useToast();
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
  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'P';

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    resetForLogout();
    toast.info('You have signed out.');
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="nav-container">
        <Link to="/" className="brand-logo" aria-label="Athenaeum Home">
          <span className="brand-mark" aria-hidden="true">
            <BookOpenIcon size={20} />
          </span>
          <div className="brand-text">
            <span className="brand-title">Athenaeum</span>
            <span className="brand-subtitle">Public Catalog &amp; Commons</span>
          </div>
        </Link>

        <nav className="nav-links" aria-label="Primary Navigation">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Catalog
          </NavLink>

          <NavLink
            to="/space-booking"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Study Spaces
          </NavLink>

          <NavLink
            to="/reading-list"
            className={({ isActive }) => `nav-link reading-list-link ${isActive ? 'active' : ''}`}
            aria-label={`Reading list with ${count} books`}
          >
            <BookmarkIcon size={15} filled={count > 0} />
            <span>Reading List</span>
            <span className="reading-list-badge" data-testid="reading-list-count">
              {count}
            </span>
          </NavLink>

          {isLibrarian && (
            <NavLink
              to="/admin"
              className={({ isActive }) => `nav-link nav-admin-link ${isActive ? 'active' : ''}`}
            >
              Admin
            </NavLink>
          )}

          {token ? (
            <div className="user-nav-group">
              <div className="nav-user-pill">
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="nav-user-avatar"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="nav-user-initials" aria-hidden="true">
                    {initials}
                  </span>
                )}
                <span className="nav-user-name">{user?.name || 'Patron'}</span>
              </div>
              <button
                type="button"
                className="btn-nav-logout"
                onClick={handleLogout}
                aria-label="Log out"
              >
                Sign out
              </button>
            </div>
          ) : (
            <div className="auth-nav-group">
              <NavLink
                to="/login"
                className={({ isActive }) => `nav-link btn-nav-login ${isActive ? 'active' : ''}`}
              >
                Sign in
              </NavLink>
              <Link to="/register" className="btn-nav-register">
                Join library
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
