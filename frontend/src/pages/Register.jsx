import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register } from '../api.js';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'reporter' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await register(form.name, form.email, form.password, form.role);
      navigate('/login');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="auth-card card">
      <h1>Bug Tracking System</h1>
      <h2>Register</h2>
      {error && <p className="error">{error}</p>}
      <form onSubmit={handleSubmit}>
        <label>Name
          <input value={form.name} onChange={set('name')} required />
        </label>
        <label>Email
          <input type="email" value={form.email} onChange={set('email')} required />
        </label>
        <label>Password
          <input type="password" value={form.password} onChange={set('password')} required minLength={6} />
        </label>
        <label>Role
          <select value={form.role} onChange={set('role')}>
            <option value="reporter">Reporter / Tester</option>
            <option value="developer">Developer</option>
            <option value="manager">Project Manager</option>
            <option value="admin">Administrator</option>
          </select>
        </label>
        <button className="btn btn-primary" type="submit">Create Account</button>
      </form>
      <p>Already registered? <Link to="/login">Log in</Link></p>
    </div>
  );
}
