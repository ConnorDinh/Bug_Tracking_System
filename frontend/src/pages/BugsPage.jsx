import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingSpinner from '../components/LoadingSpinner';
import SeverityBadge from '../components/SeverityBadge';
import StatusBadge from '../components/StatusBadge';
import { getBugs } from '../services/bugService';
import { getApiErrorMessage } from '../utils/errorMessage';

function BugsPage() {
    const [bugs, setBugs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        async function loadBugs() {
            try {
                const bugsData = await getBugs();
                setBugs(bugsData);
            } catch (requestError) {
                setError(
                    getApiErrorMessage(requestError, 'Failed to load bugs.')
                );
            } finally {
                setLoading(false);
            }
        }

        loadBugs();
    }, []);

    if (loading) {
        return <LoadingSpinner message="Loading bugs..." />;
    }

    if (error) {
        return <ErrorMessage message={error} />;
    }

    return (
        <section>
            <div className="page-header">
                <div>
                    <h1>Bugs</h1>
                    <p>View and manage reported defects.</p>
                </div>
                <Link to="/bugs/new">Report a new bug</Link>
            </div>

            {bugs.length === 0 ? (
                <EmptyState
                    message="No bugs found. Report a new bug to get started."
                    action={
                        <Link className="primary-button" to="/bugs/new">
                            Report a bug
                        </Link>
                    }
                />
            ) : (
                <table>
                    <thead>
                            <tr>
                            <th>ID</th>
                            <th>Title</th>
                            <th>Status</th>
                            <th>Severity</th>
                            <th>Priority</th>
                            <th>Module</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {bugs.map((bug) => (
                            <tr key={bug.id}>
                                <td>{bug.id}</td>
                                <td>
                                    <Link to={`/bugs/${bug.id}`}>
                                        {bug.title}
                                    </Link>
                                </td>
                                <td>
                                    <StatusBadge status={bug.status} />
                                </td>
                                <td>
                                    <SeverityBadge severity={bug.severity} />
                                </td>
                                <td>{bug.priority}</td>
                                <td>{bug.module?.name || bug.module_id}</td>
                                <td>
                                    <div className="page-actions">
                                        <Link to={`/bugs/${bug.id}`}>View</Link>
                                        <Link to={`/bugs/${bug.id}/edit`}>
                                            Edit
                                        </Link>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </section>
    );
}

export default BugsPage;
