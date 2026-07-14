import { useEffect, useState } from 'react';
import { getDeveloperStats } from '../api.js';

// Personal Software Process dashboard (FR-22, FR-23).
export default function DeveloperStats() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getDeveloperStats().then(setRows).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error">Could not load developer stats: {error}</p>;
  if (!rows) return <p>Loading developer stats...</p>;

  return (
    <div>
      <h1>Developer Performance (PSP)</h1>
      <p className="muted">
        Each developer's personal metrics, computed automatically from the bug history.
      </p>
      <table className="table">
        <thead>
          <tr>
            <th>Developer</th><th>Assigned</th><th>Resolved</th><th>Reopened</th>
            <th>Avg. Fix Time (days)</th><th>Defect Removal Rate</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((d) => (
            <tr key={d.user_id}>
              <td>{d.name}</td>
              <td>{d.assigned_bugs}</td>
              <td>{d.resolved_bugs}</td>
              <td>{d.reopened_bugs}</td>
              <td>{d.avg_fix_days}</td>
              <td>{Math.round((d.defect_removal_rate ?? 0) * 100)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
