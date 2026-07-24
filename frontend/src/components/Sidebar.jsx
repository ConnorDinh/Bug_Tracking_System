import { NavLink } from 'react-router-dom';

function Sidebar() {
    return (
        <aside className="sidebar">
            <nav>
                <NavLink to="/dashboard">Dashboard</NavLink>
                <NavLink to="/bugs">Bugs</NavLink>
                <NavLink to="/bugs/new">New Bug</NavLink>
                <NavLink to="/modules">Modules</NavLink>
                <NavLink to="/users">Users</NavLink>
            </nav>
        </aside>
    );
}

export default Sidebar;
