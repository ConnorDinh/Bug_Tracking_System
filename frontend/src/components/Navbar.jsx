import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    signOut();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="nav-brand">Bug Tracker</div>
      <div className="nav-links">
        <NavLink to="/">Dashboard</NavLink>
        <NavLink to="/bugs">Bugs</NavLink>
        <NavLink to="/bugs/new">Report Bug</NavLink>
        <NavLink to="/risk">Module Risk</NavLink>
        <NavLink to="/developers">Dev Stats</NavLink>
      </div>
      <div className="nav-user">
        <span>{user?.name} ({user?.role})</span>
        <button className="btn btn-small" onClick={handleLogout}>Logout</button>
      </div>
    </nav>
  );
}
