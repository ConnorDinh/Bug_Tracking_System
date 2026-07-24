import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Navbar() {
    const {user, logoutUser} = useAuth();
    const navigate = useNavigate();

    function handleLogout() {
        logoutUser();
        navigate('/login');
    }

    return (
        <header className="navbar">
            <h2>Bug Tracking System</h2>

            <div className="navbar-user">
                <span>{user?.name || user?.email}</span>
                <button type="button" onClick={handleLogout}>Logout</button>
            </div>
        </header>
    );
}

export default Navbar;