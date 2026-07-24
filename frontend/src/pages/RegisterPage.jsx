import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../utils/errorMessage';

function RegisterPage() {
    const [form, setForm] = useState({
        email: '',
        password: '',
        confirmPassword: '',
        name: '',
    });
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const { registerUser } = useAuth();
    const navigate = useNavigate();

    function handleChange(e) {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    }

    function validateForm() {
        if (!form.name.trim()) {
            setError('Name is required');
            return false;
        }
        if (!form.email.trim()) {
            setError('Email is required');
            return false;
        }
        if (form.password.length < 8) {
            setError('Password must be at least 8 characters long');
            return false;
        }
        if (form.password !== form.confirmPassword) {
            setError('Passwords do not match');
            return false;
        }
        return true;
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setError(null);
        if (!validateForm()) return;

        setSubmitting(true);
        try {
            await registerUser({
                name: form.name.trim(),
                email: form.email.trim(),
                password: form.password,
            });
            navigate('/dashboard');
        } catch (requestError) {
            setError(
                getApiErrorMessage(
                    requestError,
                    'Unable to register. Please try again.'
                )
            );
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <main className="auth-page">
            <form className="auth-form" onSubmit={handleSubmit}>
                <div className="auth-heading">
                    <h1>Register</h1>
                    <p>Create a new account to get started.</p>
                </div>
                {error && <p className="error-message">{error}</p>}
                <label htmlFor="name">
                    Name
                    <input
                        type="text"
                        id="name"
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        autoComplete="name"
                        disabled={submitting}
                        required
                    />
                </label>
                <label htmlFor="email">
                    Email
                    <input
                        type="email"
                        id="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        autoComplete="email"
                        disabled={submitting}
                        required
                    />
                </label>
                <label htmlFor="password">
                    Password
                    <input
                        type="password"
                        id="password"
                        name="password"
                        value={form.password}
                        onChange={handleChange}
                        autoComplete="new-password"
                        minLength="8"
                        disabled={submitting}
                        required
                    />
                </label>
                <label htmlFor="confirmPassword">
                    Confirm Password
                    <input
                        type="password"
                        id="confirmPassword"
                        name="confirmPassword"
                        value={form.confirmPassword}
                        onChange={handleChange}
                        autoComplete="new-password"
                        minLength="8"
                        disabled={submitting}
                        required
                    />
                </label>
                <button type="submit" disabled={submitting}>
                    {submitting ? 'Registering...' : 'Register'}
                </button>
                <p>
                    Already have an account? <Link to="/login">Login</Link>
                </p>
            </form>
        </main>
    );
}

export default RegisterPage;
