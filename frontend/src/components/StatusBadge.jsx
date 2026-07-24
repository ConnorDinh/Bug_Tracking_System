function formatLabel(value) {
    if (!value) {
        return '—';
    }
    return String(value).replaceAll('_', ' ');
}

function StatusBadge({ status }) {
    if (!status) {
        return <span className="badge">—</span>;
    }

    return (
        <span className={`badge badge-${status}`}>
            {formatLabel(status)}
        </span>
    );
}

export default StatusBadge;
