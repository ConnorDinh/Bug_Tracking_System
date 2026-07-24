import { Link } from 'react-router-dom';

function NotFoundPage() {
    return (
        <main className="auth-page">
            <div className="auth-form" style={{ textAlign: 'center' }}>
                <div className="auth-heading">
                    <h1>404</h1>
                    <p>The page you are looking for does not exist.</p>
                </div>
                <Link className="primary-button" to="/dashboard">
                    Go to dashboard
                </Link>
                <p className="auth-switch">
                    Or <Link to="/bugs">browse bugs</Link>
                </p>
            </div>
        </main>
    );
}

export default NotFoundPage;
