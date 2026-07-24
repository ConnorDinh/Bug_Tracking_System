import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingSpinner from '../components/LoadingSpinner';
import SeverityBadge from '../components/SeverityBadge';
import StatusBadge from '../components/StatusBadge';
import {
    assignBug,
    changeBugPriority,
    deleteBug,
    getBug,
    getBugActivityLogs,
    transitionBug,
} from '../services/bugService';
import { createComment, getCommentsByBugId } from '../services/commentService';
import { getModules } from '../services/moduleService';
import { getUsers } from '../services/userService';
import { getApiErrorMessage } from '../utils/errorMessage';

const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

const TRANSITIONS = {
    assigned: ['in_progress'],
    in_progress: ['resolved'],
    resolved: ['testing'],
    testing: ['closed', 'reopened'],
};

function formatDate(value) {
    if (!value) {
        return '—';
    }
    return new Date(value).toLocaleString();
}

function formatLabel(value) {
    if (!value) {
        return '—';
    }
    return String(value).replaceAll('_', ' ');
}

function BugDetailsPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();

    const [bug, setBug] = useState(null);
    const [comments, setComments] = useState([]);
    const [activity, setActivity] = useState([]);
    const [modules, setModules] = useState([]);
    const [users, setUsers] = useState([]);
    const [developers, setDevelopers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [actionError, setActionError] = useState(null);
    const [actionMessage, setActionMessage] = useState(null);
    const [busy, setBusy] = useState(false);
    const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

    const [commentText, setCommentText] = useState('');
    const [assigneeId, setAssigneeId] = useState('');
    const [priority, setPriority] = useState('medium');

    const isManagerOrAdmin =
        user?.role === 'manager' || user?.role === 'admin';
    const isAdmin = user?.role === 'admin';
    const isCreator = user?.id === bug?.created_by;
    const isAssignee = user?.id === bug?.assigned_to;
    const canEdit =
        (isCreator && bug?.status === 'open') || isManagerOrAdmin;

    const userNameById = useMemo(() => {
        const map = {};
        users.forEach((entry) => {
            map[entry.id] = entry.name || entry.email;
        });
        return map;
    }, [users]);

    const moduleName = useMemo(() => {
        const match = modules.find((module) => module.id === bug?.module_id);
        return match?.name || bug?.module_id || '—';
    }, [modules, bug]);

    const availableTransitions = TRANSITIONS[bug?.status] || [];

    async function loadPage({ showLoading = true } = {}) {
        if (showLoading) {
            setLoading(true);
        }
        setError(null);

        try {
            const bugData = await getBug(id);
            setBug(bugData);
            setPriority(bugData.priority || 'medium');
            setAssigneeId(
                bugData.assigned_to ? String(bugData.assigned_to) : ''
            );

            const [commentsResult, activityResult, modulesResult, usersResult] =
                await Promise.allSettled([
                    getCommentsByBugId(id),
                    getBugActivityLogs(id),
                    getModules(),
                    getUsers(),
                ]);

            if (commentsResult.status === 'fulfilled') {
                setComments(commentsResult.value);
            }
            if (activityResult.status === 'fulfilled') {
                setActivity(activityResult.value);
            }
            if (modulesResult.status === 'fulfilled') {
                setModules(modulesResult.value);
            }
            if (usersResult.status === 'fulfilled') {
                const usersData = usersResult.value;
                setUsers(usersData);
                setDevelopers(
                    usersData.filter((entry) => entry.role === 'developer')
                );
            } else {
                setDevelopers([]);
            }
        } catch (requestError) {
            setError(
                getApiErrorMessage(
                    requestError,
                    'Failed to load bug details.'
                )
            );
        } finally {
            if (showLoading) {
                setLoading(false);
            }
        }
    }

    useEffect(() => {
        loadPage();
    }, [id]);

    async function runAction(action) {
        setBusy(true);
        setActionError(null);
        setActionMessage(null);

        try {
            await action();
            await loadPage({ showLoading: false });
        } catch (requestError) {
            setActionError(
                getApiErrorMessage(
                    requestError,
                    'Action failed. Please try again.'
                )
            );
        } finally {
            setBusy(false);
        }
    }

    function canShowTransition(toStatus) {
        if (['in_progress', 'resolved'].includes(toStatus)) {
            return isAssignee && user?.role === 'developer';
        }
        if (['testing', 'closed', 'reopened'].includes(toStatus)) {
            return isCreator || isManagerOrAdmin;
        }
        return false;
    }

    async function handleTransition(toStatus) {
        await runAction(async () => {
            await transitionBug(id, toStatus);
            setActionMessage(`Status updated to ${formatLabel(toStatus)}.`);
        });
    }

    async function handleAssign(event) {
        event.preventDefault();
        if (!assigneeId) {
            setActionError('Select a developer to assign.');
            return;
        }

        await runAction(async () => {
            await assignBug(id, Number(assigneeId));
            setActionMessage('Bug assigned successfully.');
        });
    }

    async function handlePriority(event) {
        event.preventDefault();
        await runAction(async () => {
            await changeBugPriority(id, priority);
            setActionMessage('Priority updated.');
        });
    }

    async function handleComment(event) {
        event.preventDefault();
        if (!commentText.trim()) {
            setActionError('Comment cannot be empty.');
            return;
        }

        await runAction(async () => {
            await createComment({
                bug_id: Number(id),
                comment_text: commentText.trim(),
            });
            setCommentText('');
            setActionMessage('Comment added.');
        });
    }

    async function handleDeleteConfirm() {
        setBusy(true);
        setActionError(null);

        try {
            await deleteBug(id);
            navigate('/bugs');
        } catch (requestError) {
            setActionError(
                getApiErrorMessage(
                    requestError,
                    'Unable to delete this bug.'
                )
            );
            setBusy(false);
            setConfirmDeleteOpen(false);
        }
    }

    if (loading) {
        return <LoadingSpinner message="Loading bug details..." />;
    }

    if (error || !bug) {
        return (
            <section>
                <ErrorMessage message={error || 'Bug not found.'} />
                <Link to="/bugs">Back to bugs</Link>
            </section>
        );
    }

    return (
        <section>
            <div className="page-header">
                <div>
                    <h1>
                        Bug #{bug.id}: {bug.title}
                    </h1>
                    <p>{bug.description}</p>
                </div>
                <div className="page-actions">
                    <Link to="/bugs">Back to bugs</Link>
                    {canEdit && (
                        <Link
                            className="secondary-button"
                            to={`/bugs/${id}/edit`}
                        >
                            Edit
                        </Link>
                    )}
                    {isAdmin && (
                        <button
                            type="button"
                            className="danger-button"
                            onClick={() => setConfirmDeleteOpen(true)}
                            disabled={busy}
                        >
                            Delete
                        </button>
                    )}
                </div>
            </div>

            <ErrorMessage message={actionError} />
            {actionMessage && (
                <p className="success-message">{actionMessage}</p>
            )}

            <div className="panel">
                <div className="detail-grid">
                    <div className="detail-item">
                        <span>Status</span>
                        <StatusBadge status={bug.status} />
                    </div>
                    <div className="detail-item">
                        <span>Severity</span>
                        <SeverityBadge severity={bug.severity} />
                    </div>
                    <div className="detail-item">
                        <span>Priority</span>
                        <strong className={`badge badge-${bug.priority}`}>
                            {bug.priority}
                        </strong>
                    </div>
                    <div className="detail-item">
                        <span>Module</span>
                        <strong>{moduleName}</strong>
                    </div>
                    <div className="detail-item">
                        <span>Reporter</span>
                        <strong>
                            {userNameById[bug.created_by] || bug.created_by}
                        </strong>
                    </div>
                    <div className="detail-item">
                        <span>Assignee</span>
                        <strong>
                            {bug.assigned_to
                                ? userNameById[bug.assigned_to] ||
                                  bug.assigned_to
                                : 'Unassigned'}
                        </strong>
                    </div>
                    <div className="detail-item">
                        <span>Created</span>
                        <strong>{formatDate(bug.created_at)}</strong>
                    </div>
                    <div className="detail-item">
                        <span>Resolved</span>
                        <strong>{formatDate(bug.resolved_at)}</strong>
                    </div>
                </div>

                {availableTransitions.length > 0 && (
                    <div className="page-actions">
                        {availableTransitions
                            .filter(canShowTransition)
                            .map((toStatus) => (
                                <button
                                    key={toStatus}
                                    type="button"
                                    className="primary-button"
                                    disabled={busy}
                                    onClick={() => handleTransition(toStatus)}
                                >
                                    Move to {formatLabel(toStatus)}
                                </button>
                            ))}
                    </div>
                )}
            </div>

            {isManagerOrAdmin &&
                (bug.status === 'open' || bug.status === 'reopened') && (
                    <div className="panel">
                        <h2>Assign Developer</h2>
                        <form className="inline-form" onSubmit={handleAssign}>
                            <label>
                                Developer
                                <select
                                    value={assigneeId}
                                    onChange={(event) =>
                                        setAssigneeId(event.target.value)
                                    }
                                    disabled={busy}
                                >
                                    <option value="">Select developer</option>
                                    {developers.map((developer) => (
                                        <option
                                            key={developer.id}
                                            value={developer.id}
                                        >
                                            {developer.name || developer.email}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <button type="submit" disabled={busy}>
                                Assign
                            </button>
                        </form>
                    </div>
                )}

            {isManagerOrAdmin && (
                <div className="panel">
                    <h2>Change Priority</h2>
                    <form className="inline-form" onSubmit={handlePriority}>
                        <label>
                            Priority
                            <select
                                value={priority}
                                onChange={(event) =>
                                    setPriority(event.target.value)
                                }
                                disabled={busy}
                            >
                                {PRIORITIES.map((value) => (
                                    <option key={value} value={value}>
                                        {value}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <button type="submit" disabled={busy}>
                            Update priority
                        </button>
                    </form>
                </div>
            )}

            <div className="panel">
                <h2>Comments</h2>
                {comments.length === 0 ? (
                    <EmptyState message="No comments yet." />
                ) : (
                    <ul className="comment-list">
                        {comments.map((comment) => (
                            <li key={comment.id}>
                                <strong>
                                    {userNameById[comment.user_id] ||
                                        `User #${comment.user_id}`}
                                </strong>
                                <p className="muted">
                                    {formatDate(comment.created_at)}
                                </p>
                                <p>{comment.comment_text}</p>
                            </li>
                        ))}
                    </ul>
                )}

                <form className="inline-form" onSubmit={handleComment}>
                    <label style={{ flex: 1, minWidth: '240px' }}>
                        Add a comment
                        <textarea
                            rows={3}
                            value={commentText}
                            onChange={(event) =>
                                setCommentText(event.target.value)
                            }
                            disabled={busy}
                            maxLength={1000}
                            required
                        />
                    </label>
                    <button type="submit" disabled={busy}>
                        Post comment
                    </button>
                </form>
            </div>

            <div className="panel">
                <h2>Activity History</h2>
                {activity.length === 0 ? (
                    <EmptyState message="No activity recorded yet." />
                ) : (
                    <ul className="activity-list">
                        {activity.map((entry) => (
                            <li key={entry.id}>
                                <strong>{formatLabel(entry.action)}</strong>
                                <p className="muted">
                                    {userNameById[entry.user_id] ||
                                        `User #${entry.user_id}`}{' '}
                                    · {formatDate(entry.created_at)}
                                </p>
                                {(entry.old_value || entry.new_value) && (
                                    <p>
                                        {entry.old_value || '—'} →{' '}
                                        {entry.new_value || '—'}
                                    </p>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <ConfirmDialog
                open={confirmDeleteOpen}
                title="Delete bug"
                message="Delete this bug permanently? This cannot be undone."
                confirmLabel="Delete"
                danger
                busy={busy}
                onConfirm={handleDeleteConfirm}
                onCancel={() => setConfirmDeleteOpen(false)}
            />
        </section>
    );
}

export default BugDetailsPage;
