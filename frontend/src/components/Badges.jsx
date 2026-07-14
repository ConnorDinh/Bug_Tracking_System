export function StatusBadge({ status }) {
  const cls = (status || '').toLowerCase().replace(/\s+/g, '-');
  return <span className={`badge status-${cls}`}>{status}</span>;
}

export function PriorityBadge({ priority }) {
  const cls = (priority || '').toLowerCase();
  return <span className={`badge priority-${cls}`}>{priority}</span>;
}

export function SeverityBadge({ severity }) {
  const cls = (severity || '').toLowerCase();
  return <span className={`badge severity-${cls}`}>{severity}</span>;
}

export function RiskBadge({ risk }) {
  const cls = (risk || '').toLowerCase();
  return <span className={`badge risk-${cls}`}>{risk} Risk</span>;
}
