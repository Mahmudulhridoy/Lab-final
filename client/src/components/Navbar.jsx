import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="brand">
          DIU Lost &amp; Found
        </NavLink>

        <nav className="nav-links" aria-label="Primary navigation">
          <NavLink to="/" end className="nav-link">
            Feed
          </NavLink>
          <NavLink to="/post" className="nav-link">
            Post Item
          </NavLink>
          <NavLink to="/claims" className="nav-link">
            Claims
          </NavLink>
          {user && (
            <NavLink to="/activity" className="nav-link">
              My Activity
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/admin" className="nav-link">
              Admin
            </NavLink>
          )}
        </nav>

        <div className="nav-account">
          {user ? (
            <>
              <span className="nav-user-meta">
                <span>{user.name}</span>
                <span className="nav-role-pill">{user.role}</span>
              </span>
              <button type="button" className="btn-nav-outline" onClick={handleLogout}>
                Sign Out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="nav-link">
                Sign In
              </NavLink>
              <NavLink to="/register" className="btn-nav-outline">
                Register
              </NavLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
