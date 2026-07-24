function ConfirmDialog({
    open,
    title = 'Confirm',
    message,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    danger = false,
    busy = false,
    onConfirm,
    onCancel,
}) {
    if (!open) {
        return null;
    }

    return (
        <div className="confirm-dialog-backdrop" role="presentation" onClick={onCancel}>
            <div
                className="confirm-dialog"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="confirm-dialog-title"
                aria-describedby="confirm-dialog-message"
                onClick={(event) => event.stopPropagation()}
            >
                <h2 id="confirm-dialog-title">{title}</h2>
                <p id="confirm-dialog-message">{message}</p>
                <div className="form-actions">
                    <button
                        type="button"
                        className={danger ? 'danger-button' : 'primary-button'}
                        onClick={onConfirm}
                        disabled={busy}
                    >
                        {busy ? 'Working...' : confirmLabel}
                    </button>
                    <button
                        type="button"
                        className="secondary-button"
                        onClick={onCancel}
                        disabled={busy}
                    >
                        {cancelLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default ConfirmDialog;
