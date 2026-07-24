function SeverityBadge({ severity }) {
    if (!severity) {
        return <span className="badge">—</span>;
    }

    return (
        <span className={`badge badge-${severity}`}>
            {severity}
        </span>
    );
}

export default SeverityBadge;
