import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createBug, getModules } from '../api.js';

export default function CreateBug() {
  const navigate = useNavigate();
  const [modules, setModules] = useState([]);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    title: '', description: '', severity: 'Medium', priority: 'Medium', module_id: '',
  });

  useEffect(() => {
    getModules().then((m) => {
      setModules(m);
      if (m.length > 0) setForm((f) => ({ ...f, module_id: m[0].id }));
    }).catch((e) => setError(e.message));
  }, []);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const bug = await createBug({ ...form, module_id: Number(form.module_id) });
      navigate(`/bugs/${bug.id}`);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="card form-card">
      <h1>Report a Bug</h1>
      {error && <p className="error">{error}</p>}
      <form onSubmit={handleSubmit}>
        <label>Title
          <input value={form.title} onChange={set('title')} required maxLength={120}
            placeholder="Short summary of the defect" />
        </label>
        <label>Description
          <textarea rows="6" value={form.description} onChange={set('description')} required
            placeholder="What happened? What did you expect? Steps to reproduce..." />
        </label>
        <div className="form-row">
          <label>Severity
            <select value={form.severity} onChange={set('severity')}>
              {['Low', 'Medium', 'High', 'Critical'].map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label>Priority
            <select value={form.priority} onChange={set('priority')}>
              {['Low', 'Medium', 'High'].map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>
          <label>Module
            <select value={form.module_id} onChange={set('module_id')} required>
              {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </label>
        </div>
        <button className="btn btn-primary" type="submit">Submit Bug Report</button>
      </form>
    </div>
  );
}
