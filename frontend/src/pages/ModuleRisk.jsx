import { useEffect, useState } from 'react';
import { getModuleRisk } from '../api.js';
import { RiskBadge } from '../components/Badges.jsx';

// Bug prediction dashboard (FR-24 to FR-27).
// The backend computes risk: 0-3 bugs = Low, 4-9 = Medium, 10+ = High
// (or an ML model with the same output labels).
export default function ModuleRisk() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getModuleRisk().then(setRows).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error">Could not load module risk: {error}</p>;
  if (!rows) return <p>Loading predictions...</p>;

  return (
    <div>
      <h1>Module Bug Risk Prediction</h1>
      <p className="muted">
        Modules are ranked by predicted bug risk based on their history. Focus testing
        effort on High risk modules first.
      </p>
      <table className="table">
        <thead>
          <tr>
            <th>Module</th><th>Total Bugs</th><th>Critical Bugs</th>
            <th>Reopened</th><th>Avg. Fix Time (days)</th><th>Predicted Risk</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((m) => (
            <tr key={m.module_id}>
              <td>{m.module_name}</td>
              <td>{m.total_bugs}</td>
              <td>{m.critical_bugs}</td>
              <td>{m.reopened_bugs}</td>
              <td>{m.avg_fix_days}</td>
              <td><RiskBadge risk={m.risk_level} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
