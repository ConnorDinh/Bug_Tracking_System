import { useEffect, useState } from 'react';
import { getDashboardSummary } from '../api.js';

// Summary dashboard with the Bug Zero indicator (FR-19 to FR-21).
export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getDashboardSummary().then(setSummary).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error">Could not load dashboard: {error}</p>;
  if (!summary) return <p>Loading dashboard...</p>;

  const bugZero = summary.open_critical_bugs === 0;

  return (
    <div>
      <h1>Dashboard</h1>

      <div className={`bug-zero-banner ${bugZero ? 'achieved' : 'not-achieved'}`}>
        {bugZero
          ? 'Bug Zero Achieved! No critical bugs are currently open.'
          : `Bug Zero NOT achieved — ${summary.open_critical_bugs} critical bug(s) still open.`}
      </div>

      <div className="stat-grid">
        <div className="card stat"><h3>{summary.open_bugs}</h3><p>Open bugs</p></div>
        <div className="card stat"><h3>{summary.open_critical_bugs}</h3><p>Critical open bugs</p></div>
        <div className="card stat"><h3>{summary.high_priority_open_bugs}</h3><p>High priority open</p></div>
        <div className="card stat"><h3>{summary.resolved_this_week}</h3><p>Resolved this week</p></div>
        <div className="card stat"><h3>{summary.avg_resolution_days} d</h3><p>Avg. time to resolve</p></div>
        <div className="card stat"><h3>{summary.overdue_bugs ?? 0}</h3><p>Overdue bugs</p></div>
      </div>
    </div>
  );
}
