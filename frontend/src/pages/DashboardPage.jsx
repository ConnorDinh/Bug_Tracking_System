import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingSpinner from '../components/LoadingSpinner';
import StatCard from '../components/StatCard';
import {
    getBugZeroStatus,
    getDashboardSummary,
    getModuleRisk,
    getPspMetrics,
} from '../services/dashboardService';
import { getDevelopers } from '../services/userService';
import { getApiErrorMessage } from '../utils/errorMessage';

function resolutionRate(psp) {
    if (!psp?.bugs_assigned) {
        return 0;
    }
    return Math.round((psp.bugs_resolved / psp.bugs_assigned) * 100);
}

async function loadSafely(loader, fallback) {
    try {
        return await loader();
    } catch {
        return fallback;
    }
}

function DashboardPage() {
    const { user } = useAuth();
    const [summary, setSummary] = useState(null);
    const [bugZero, setBugZero] = useState(null);
    const [moduleRisk, setModuleRisk] = useState([]);
    const [personalPsp, setPersonalPsp] = useState(null);
    const [developerPsp, setDeveloperPsp] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        async function loadDashboard() {
            setLoading(true);
            setError(null);

            try {
                const [summaryData, bugZeroData, riskData, developers] =
                    await Promise.all([
                        getDashboardSummary(),
                        loadSafely(getBugZeroStatus, null),
                        loadSafely(getModuleRisk, []),
                        loadSafely(getDevelopers, []),
                    ]);

                setSummary(summaryData);
                setBugZero(bugZeroData);
                setModuleRisk(Array.isArray(riskData) ? riskData.slice(0, 5) : []);

                const pspResults = await Promise.all(
                    (developers || []).map(async (developer) => {
                        try {
                            const metrics = await getPspMetrics(developer.id);
                            return {
                                ...metrics,
                                name: developer.name || developer.email,
                            };
                        } catch {
                            return null;
                        }
                    })
                );

                const rankedPsp = pspResults
                    .filter(Boolean)
                    .sort(
                        (a, b) =>
                            b.bugs_resolved - a.bugs_resolved ||
                            a.bugs_reopened - b.bugs_reopened
                    );

                setDeveloperPsp(rankedPsp);

                if (user?.id) {
                    const mine = rankedPsp.find(
                        (entry) => entry.user_id === user.id
                    );
                    if (mine) {
                        setPersonalPsp(mine);
                    } else {
                        setPersonalPsp(
                            await loadSafely(
                                () => getPspMetrics(user.id),
                                null
                            )
                        );
                    }
                }
            } catch (requestError) {
                setError(
                    getApiErrorMessage(
                        requestError,
                        'Failed to load dashboard.'
                    )
                );
            } finally {
                setLoading(false);
            }
        }

        loadDashboard();
    }, [user?.id]);

    if (loading) {
        return <LoadingSpinner message="Loading dashboard..." />;
    }

    if (error) {
        return <ErrorMessage message={error} />;
    }

    return (
        <section>
            <div className="page-header">
                <div>
                    <h1>Dashboard</h1>
                    <p>
                        Overview of bug health, Bug Zero status, PSP statistics,
                        and module risk.
                    </p>
                </div>
                <Link className="primary-button" to="/bugs/new">
                    Report a bug
                </Link>
            </div>

            <div className="stats-grid">
                <StatCard label="Total Bugs" value={summary?.total_bugs ?? 0} />
                <StatCard label="Open Bugs" value={summary?.open_bugs ?? 0} />
                <StatCard
                    label="Closed Bugs"
                    value={summary?.closed_bugs ?? 0}
                />
                <StatCard
                    label="Critical Bugs"
                    value={summary?.critical_bugs ?? 0}
                />
                <StatCard
                    label="Avg Resolution (days)"
                    value={summary?.average_resolution_time_days ?? '—'}
                />
            </div>

            <div className="panel">
                <h2>Bug Zero</h2>
                {bugZero ? (
                    <>
                        <p>
                            Status:{' '}
                            <span
                                className={`badge ${
                                    bugZero.achieved
                                        ? 'badge-Achieved'
                                        : 'bug-zero-miss'
                                }`}
                            >
                                {bugZero.status || 'Unknown'}
                            </span>
                        </p>
                        <p className="muted" style={{ marginTop: '8px' }}>
                            Open bugs: {bugZero.open_bugs ?? 0} · Critical open:{' '}
                            {bugZero.critical_open_bugs ?? 0}
                        </p>
                    </>
                ) : (
                    <EmptyState message="Bug Zero status is unavailable." />
                )}
            </div>

            <div className="panel">
                <h2>PSP Statistics</h2>
                <p className="muted" style={{ marginBottom: '16px' }}>
                    Personal Software Process metrics based on assigned bugs,
                    resolutions, and reopenings.
                </p>

                {personalPsp && (
                    <>
                        <h3 style={{ margin: '0 0 12px', fontSize: '1rem' }}>
                            Your metrics
                        </h3>
                        <div className="stats-grid">
                            <StatCard
                                label="Assigned"
                                value={personalPsp.bugs_assigned}
                            />
                            <StatCard
                                label="Resolved"
                                value={personalPsp.bugs_resolved}
                            />
                            <StatCard
                                label="Reopened"
                                value={personalPsp.bugs_reopened}
                            />
                            <StatCard
                                label="Resolution Rate"
                                value={`${resolutionRate(personalPsp)}%`}
                            />
                            <StatCard
                                label="Avg Resolution (days)"
                                value={
                                    personalPsp.average_resolution_time_days ??
                                    '—'
                                }
                            />
                        </div>
                        <p className="muted" style={{ marginBottom: '20px' }}>
                            {personalPsp.productivity_summary}
                        </p>
                    </>
                )}

                <h3 style={{ margin: '0 0 12px', fontSize: '1rem' }}>
                    Developer performance
                </h3>
                {developerPsp.length === 0 ? (
                    <EmptyState message="No developer PSP data available yet." />
                ) : (
                    <table>
                        <thead>
                            <tr>
                                <th>Developer</th>
                                <th>Assigned</th>
                                <th>Resolved</th>
                                <th>Reopened</th>
                                <th>Resolution Rate</th>
                                <th>Avg Days</th>
                                <th>Summary</th>
                            </tr>
                        </thead>
                        <tbody>
                            {developerPsp.map((entry) => (
                                <tr key={entry.user_id}>
                                    <td>
                                        {entry.name}
                                        {entry.user_id === user?.id
                                            ? ' (you)'
                                            : ''}
                                    </td>
                                    <td>{entry.bugs_assigned}</td>
                                    <td>{entry.bugs_resolved}</td>
                                    <td>{entry.bugs_reopened}</td>
                                    <td>{resolutionRate(entry)}%</td>
                                    <td>
                                        {entry.average_resolution_time_days ??
                                            '—'}
                                    </td>
                                    <td>{entry.productivity_summary}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            <div className="panel">
                <div className="page-header" style={{ marginBottom: '12px' }}>
                    <h2 style={{ margin: 0 }}>Highest Module Risk</h2>
                    <Link to="/modules">View all modules</Link>
                </div>

                {moduleRisk.length === 0 ? (
                    <EmptyState message="No module risk data yet." />
                ) : (
                    <table>
                        <thead>
                            <tr>
                                <th>Module</th>
                                <th>Total</th>
                                <th>Critical</th>
                                <th>Reopened</th>
                                <th>Risk</th>
                            </tr>
                        </thead>
                        <tbody>
                            {moduleRisk.map((entry) => (
                                <tr key={entry.module_id}>
                                    <td>{entry.module}</td>
                                    <td>{entry.total_bugs}</td>
                                    <td>{entry.critical_bugs}</td>
                                    <td>{entry.reopened_bugs}</td>
                                    <td>
                                        <span
                                            className={`badge badge-${entry.risk}`}
                                        >
                                            {entry.risk}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </section>
    );
}

export default DashboardPage;
