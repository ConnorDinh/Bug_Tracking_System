import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getBugs, getModules, getUsers } from '../api.js';
import { StatusBadge, PriorityBadge, SeverityBadge } from '../components/Badges.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed', 'Reopened'];
const PRIORITIES = ['Low', 'Medium', 'High'];
const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];

export default function BugList() {
  const { user } = useAuth();
  const [bugs, setBugs] = useState([]);
  const [modules, setModules] = useState([]);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    status: '', priority: '', severity: '', module_id: '', assigned_to: '', search: '',
  });

  useEffect(() => {
    getModules().then(setModules).catch(() => {});
    getUsers().then(setUsers).catch(() => {});
  }, []);

  useEffect(() => {
    getBugs(filters).then(setBugs).catch((e) => setError(e.message));
  }, [filters]);

  const set = (field) => (e) => setFilters({ ...filters, [field]: e.target.value });
  const showMine = () => setFilters({ ...filters, assigned_to: user.id });
  const clearFilters = () =>
    setFilters({ status: '', priority: '', severity: '', module_id: '', assigned_to: '', search: '' });

  return (
    <div>
      <div className="page-head">
        <h1>Bugs</h1>
        <Link className="btn btn-primary" to="/bugs/new">+ Report Bug</Link>
      </div>

      <div className="card filter-bar">
        <input placeholder="Search title or description..." value={filters.search} onChange={set('search')} />
        <select value={filters.status} onChange={set('status')}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={filters.priority} onChange={set('priority')}>
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select value={filters.severity} onChange={set('severity')}>
          <option value="">All severities</option>
          {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={filters.module_id} onChange={set('module_id')}>
          <option value="">All modules</option>
          {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select value={filters.assigned_to} onChange={set('assigned_to')}>
          <option value="">Any assignee</option>
          {users.filter((u) => u.role === 'developer').map((u) => (
            <option key={u.id} value={u.id}>{u.name}</option>
          ))}
        </select>
        <button className="btn btn-small" onClick={showMine}>My bugs</button>
        <button className="btn btn-small" onClick={clearFilters}>Clear</button>
      </div>

      {error && <p className="error">{error}</p>}

      <table className="table">
        <thead>
          <tr>
            <th>ID</th><th>Title</th><th>Module</th><th>Severity</th>
            <th>Priority</th><th>Status</th><th>Assigned To</th>
          </tr>
        </thead>
        <tbody>
          {bugs.map((bug) => (
            <tr key={bug.id}>
              <td>#{bug.id}</td>
              <td><Link to={`/bugs/${bug.id}`}>{bug.title}</Link></td>
              <td>{bug.module_name || bug.module_id}</td>
              <td><SeverityBadge severity={bug.severity} /></td>
              <td><PriorityBadge priority={bug.priority} /></td>
              <td><StatusBadge status={bug.status} /></td>
              <td>{bug.assigned_to_name || 'Unassigned'}</td>
            </tr>
          ))}
          {bugs.length === 0 && (
            <tr><td colSpan="7" className="empty">No bugs match the current filters.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
