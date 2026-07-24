import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getBugs } from '../api/bugService';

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
                    requestError.response?.data?.detail || 'Failed to load bugs.'
                );
            } finally {
                setLoading(false);
            }
        }

        loadBugs();
    }, []);

    if (loading) {
        return <p> Loading bugs...</p>;
    }

    if (error) {
        return <p className="error-message">{error}</p>;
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
            {bugs.length === 0 ?(
                <p>No bugs found. Report a new bug to get started.</p>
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
                        </tr>
                    </thead>

                    <tbody>
                        {bugs.map((bug) => (
                            <tr key={bug.id}>
                                <td>{bug.id}</td>
                                <td>
                                    <Link to={`/bugs/${bug.id}`}>{bug.title}</Link>

                                </td>
                                <td>{bug.status}</td>
                                <td>{bug.severity}</td>
                                <td>{bug.priority}</td>
                                <td>{bug.module?.name || bug.module_id}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </section>
    );
}

export default BugsPage;