function EmptyState({ message, action }) {
    return (
        <div className="empty-state">
            <p className="muted">{message}</p>
            {action}
        </div>
    );
}

export default EmptyState;
