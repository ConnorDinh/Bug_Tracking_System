import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Sidebar() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'admin';

    return (
        <aside className="sidebar">
            <nav>
                <NavLink to="/dashboard">Dashboard</NavLink>
                <NavLink to="/bugs">Bugs</NavLink>
                <NavLink to="/bugs/new">New Bug</NavLink>
                <NavLink to="/modules">Modules</NavLink>
                {isAdmin && <NavLink to="/users">Users</NavLink>}
            </nav>
        </aside>
    );
}

export default Sidebar;
