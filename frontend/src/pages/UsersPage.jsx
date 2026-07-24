import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingSpinner from '../components/LoadingSpinner';
import {
    createUser,
    deleteUser,
    getUsers,
    updateUser,
} from '../services/userService';
import { getApiErrorMessage } from '../utils/errorMessage';

const ROLES = ['reporter', 'developer', 'manager', 'admin'];

const EMPTY_FORM = {
    name: '',
    email: '',
    password: '',
    role: 'reporter',
};

function UsersPage() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'admin';

    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [message, setMessage] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [form, setForm] = useState(EMPTY_FORM);
    const [roleEdits, setRoleEdits] = useState({});
    const [userToDelete, setUserToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);

    async function loadUsers() {
        setLoading(true);
        setError(null);

        try {
            const usersData = await getUsers();
            setUsers(usersData);

            const edits = {};
            usersData.forEach((entry) => {
                edits[entry.id] = entry.role;
            });
            setRoleEdits(edits);
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, 'Failed to load users.'));
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadUsers();
    }, []);

    function handleFormChange(event) {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    }

    async function handleCreate(event) {
        event.preventDefault();
        if (!isAdmin) {
            return;
        }

        setMessage(null);
        setError(null);
        setSubmitting(true);

        try {
            await createUser({
                name: form.name.trim(),
                email: form.email.trim(),
                password: form.password,
                role: form.role,
            });
            setForm(EMPTY_FORM);
            setMessage('User created.');
            await loadUsers();
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, 'Unable to create user.'));
        } finally {
            setSubmitting(false);
        }
    }

    async function handleRoleSave(userId) {
        if (!isAdmin) {
            return;
        }

        setMessage(null);
        setError(null);

        try {
            await updateUser(userId, { role: roleEdits[userId] });
            setMessage('User role updated.');
            await loadUsers();
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, 'Unable to update role.'));
        }
    }

    async function handleDeleteConfirm() {
        if (!userToDelete || !isAdmin) {
            return;
        }

        setDeleting(true);
        setMessage(null);
        setError(null);

        try {
            await deleteUser(userToDelete);
            setMessage('User deleted.');
            setUserToDelete(null);
            await loadUsers();
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, 'Unable to delete user.'));
            setUserToDelete(null);
        } finally {
            setDeleting(false);
        }
    }

    if (loading) {
        return <LoadingSpinner message="Loading users..." />;
    }

    return (
        <section>
            <div className="page-header">
                <div>
                    <h1>Users</h1>
                    <p>
                        {isAdmin
                            ? 'Manage accounts, roles, and access.'
                            : 'View team members and their roles.'}
                    </p>
                </div>
            </div>

            <ErrorMessage message={error} />
            {message && <p className="success-message">{message}</p>}

            {isAdmin && (
                <div className="panel">
                    <h2>Create User</h2>
                    <form className="inline-form" onSubmit={handleCreate}>
                        <label>
                            Name
                            <input
                                name="name"
                                value={form.name}
                                onChange={handleFormChange}
                                required
                                disabled={submitting}
                            />
                        </label>
                        <label>
                            Email
                            <input
                                name="email"
                                type="email"
                                value={form.email}
                                onChange={handleFormChange}
                                required
                                disabled={submitting}
                            />
                        </label>
                        <label>
                            Password
                            <input
                                name="password"
                                type="password"
                                value={form.password}
                                onChange={handleFormChange}
                                minLength={6}
                                required
                                disabled={submitting}
                            />
                        </label>
                        <label>
                            Role
                            <select
                                name="role"
                                value={form.role}
                                onChange={handleFormChange}
                                disabled={submitting}
                            >
                                {ROLES.map((role) => (
                                    <option key={role} value={role}>
                                        {role}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <button type="submit" disabled={submitting}>
                            {submitting ? 'Creating...' : 'Create'}
                        </button>
                    </form>
                </div>
            )}

            {users.length === 0 ? (
                <EmptyState message="No users found." />
            ) : (
                <table>
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Role</th>
                            <th>Created</th>
                            {isAdmin && <th>Actions</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((entry) => (
                            <tr key={entry.id}>
                                <td>{entry.id}</td>
                                <td>
                                    {entry.name}
                                    {entry.id === user?.id ? ' (you)' : ''}
                                </td>
                                <td>{entry.email}</td>
                                <td>
                                    {isAdmin ? (
                                        <select
                                            value={roleEdits[entry.id] || entry.role}
                                            onChange={(event) =>
                                                setRoleEdits((current) => ({
                                                    ...current,
                                                    [entry.id]: event.target.value,
                                                }))
                                            }
                                            disabled={entry.id === user?.id}
                                        >
                                            {ROLES.map((role) => (
                                                <option key={role} value={role}>
                                                    {role}
                                                </option>
                                            ))}
                                        </select>
                                    ) : (
                                        entry.role
                                    )}
                                </td>
                                <td>
                                    {entry.created_at
                                        ? new Date(entry.created_at).toLocaleDateString()
                                        : '—'}
                                </td>
                                {isAdmin && (
                                    <td>
                                        <div className="page-actions">
                                            <button
                                                type="button"
                                                className="secondary-button"
                                                onClick={() =>
                                                    handleRoleSave(entry.id)
                                                }
                                                disabled={
                                                    entry.id === user?.id ||
                                                    roleEdits[entry.id] ===
                                                        entry.role
                                                }
                                            >
                                                Save role
                                            </button>
                                            <button
                                                type="button"
                                                className="danger-button"
                                                onClick={() =>
                                                    setUserToDelete(entry.id)
                                                }
                                                disabled={entry.id === user?.id}
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </td>
                                )}
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            <ConfirmDialog
                open={userToDelete !== null}
                title="Delete user"
                message="Delete this user permanently? This cannot be undone."
                confirmLabel="Delete"
                danger
                busy={deleting}
                onConfirm={handleDeleteConfirm}
                onCancel={() => setUserToDelete(null)}
            />
        </section>
    );
}

export default UsersPage;
