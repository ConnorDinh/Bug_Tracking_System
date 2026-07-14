import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getBug, updateBug, deleteBug, addComment, getBugHistory, getUsers } from '../api.js';
import { StatusBadge, PriorityBadge, SeverityBadge } from '../components/Badges.jsx';
import { useAuth } from '../context/AuthContext.jsx';

// Allowed transitions per FR-11 to FR-13:
// Open -> In Progress -> Resolved -> Closed, Resolved -> Reopened -> In Progress
const NEXT_STATUS = {
  'Open': ['In Progress'],
  'In Progress': ['Resolved'],
  'Resolved': ['Closed', 'Reopened'],
  'Reopened': ['In Progress'],
  'Closed': [],
};

export default function BugDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [bug, setBug] = useState(null);
  const [history, setHistory] = useState([]);
  const [developers, setDevelopers] = useState([]);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  const canAssign = user.role === 'manager' || user.role === 'admin';

  const load = useCallback(() => {
    getBug(id).then(setBug).catch((e) => setError(e.message));
    getBugHistory(id).then(setHistory).catch(() => setHistory([]));
  }, [id]);

  useEffect(() => {
    load();
    getUsers()
      .then((all) => setDevelopers(all.filter((u) => u.role === 'developer')))
      .catch(() => {});
  }, [load]);

  const changeStatus = async (status) => {
    try { await updateBug(id, { status }); load(); }
    catch (e) { setError(e.message); }
  };

  const assign = async (e) => {
    try { await updateBug(id, { assigned_to: Number(e.target.value) || null }); load(); }
    catch (err) { setError(err.message); }
  };

  const changePriority = async (e) => {
    try { await updateBug(id, { priority: e.target.value }); load(); }
    catch (err) { setError(err.message); }
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    try { await addComment(id, comment); setComment(''); load(); }
    catch (err) { setError(err.message); }
  };

  const removeBug = async () => {
    if (!window.confirm('Delete this bug permanently?')) return;
    try { await deleteBug(id); navigate('/bugs'); }
    catch (err) { setError(err.message); }
  };

  if (error && !bug) return <p className="error">{error}</p>;
  if (!bug) return <p>Loading bug...</p>;

  return (
    <div>
      <div className="page-head">
        <h1>#{bug.id} — {bug.title}</h1>
        {(user.role === 'admin') && (
          <button className="btn btn-danger" onClick={removeBug}>Delete</button>
        )}
      </div>
      {error && <p className="error">{error}</p>}

      <div className="detail-grid">
        <div className="card">
          <h2>Details</h2>
          <p className="description">{bug.description}</p>
          <div className="meta-row"><span>Status:</span> <StatusBadge status={bug.status} /></div>
          <div className="meta-row"><span>Severity:</span> <SeverityBadge severity={bug.severity} /></div>
          <div className="meta-row">
            <span>Priority:</span>
            {canAssign ? (
              <select value={bug.priority} onChange={changePriority}>
                {['Low', 'Medium', 'High'].map((p) => <option key={p}>{p}</option>)}
              </select>
            ) : <PriorityBadge priority={bug.priority} />}
          </div>
          <div className="meta-row"><span>Module:</span> {bug.module_name || bug.module_id}</div>
          <div className="meta-row"><span>Reported by:</span> {bug.created_by_name || bug.created_by}</div>
          <div className="meta-row">
            <span>Assigned to:</span>
            {canAssign ? (
              <select value={bug.assigned_to || ''} onChange={assign}>
                <option value="">Unassigned</option>
                {developers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            ) : (bug.assigned_to_name || 'Unassigned')}
          </div>
          <div className="meta-row"><span>Created:</span> {bug.created_at}</div>
          <div className="meta-row"><span>Updated:</span> {bug.updated_at}</div>

          <div className="status-actions">
            {(NEXT_STATUS[bug.status] || []).map((s) => (
              <button key={s} className="btn btn-primary" onClick={() => changeStatus(s)}>
                Mark {s}
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <h2>Comments</h2>
          <div className="comments">
            {(bug.comments || []).map((c) => (
              <div key={c.id} className="comment">
                <div className="comment-head">
                  <strong>{c.user_name || `User ${c.user_id}`}</strong>
                  <span className="muted">{c.created_at}</span>
                </div>
                <p>{c.comment_text}</p>
              </div>
            ))}
            {(!bug.comments || bug.comments.length === 0) && <p className="muted">No comments yet.</p>}
          </div>
          <form onSubmit={submitComment} className="comment-form">
            <textarea
              rows="3"
              placeholder="Describe your progress or fix..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            <button className="btn btn-primary" type="submit">Add Comment</button>
          </form>
        </div>
      </div>

      <div className="card">
        <h2>History</h2>
        {history.length === 0 ? <p className="muted">No history recorded.</p> : (
          <table className="table">
            <thead>
              <tr><th>When</th><th>Who</th><th>Field</th><th>From</th><th>To</th></tr>
            </thead>
            <tbody>
              {history.map((h) => (
                <tr key={h.id}>
                  <td>{h.changed_at}</td>
                  <td>{h.user_name || h.user_id}</td>
                  <td>{h.field_changed}</td>
                  <td>{h.old_value ?? '—'}</td>
                  <td>{h.new_value ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
