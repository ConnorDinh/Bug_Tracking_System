function ErrorMessage({ message, children }) {
    if (!message && !children) {
        return null;
    }

    return (
        <p className="error-message" role="alert">
            {message || children}
        </p>
    );
}

export default ErrorMessage;
