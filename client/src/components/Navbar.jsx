import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, stubUsers, currentStubUserId, switchStubUser } = useAuth();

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
          <NavLink to="/activity" className="nav-link">
            My Activity
          </NavLink>
          {user?.role === 'admin' && (
            <NavLink to="/admin" className="nav-link">
              Admin
            </NavLink>
          )}
          <NavLink to="/login" className="nav-link">
            Account
          </NavLink>
        </nav>

        <div className="stub-switcher">
          <label htmlFor="stub-user-select">Active User:</label>
          <select
            id="stub-user-select"
            value={user ? String(user.id) : currentStubUserId}
            onChange={(e) => switchStubUser(e.target.value)}
          >
            {stubUsers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.role})
              </option>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
}
