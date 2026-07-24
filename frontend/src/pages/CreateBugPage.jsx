import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import BugForm from '../components/BugForm';
import ErrorMessage from '../components/ErrorMessage';
import LoadingSpinner from '../components/LoadingSpinner';
import { createBug } from '../services/bugService';
import { getModules } from '../services/moduleService';
import { getProjects } from '../services/projectService';
import { getApiErrorMessage } from '../utils/errorMessage';

function CreateBugPage() {
    const navigate = useNavigate();
    const [projects, setProjects] = useState([]);
    const [modules, setModules] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        async function loadOptions() {
            try {
                const [projectsData, modulesData] = await Promise.all([
                    getProjects(),
                    getModules(),
                ]);
                setProjects(projectsData);
                setModules(modulesData);
            } catch (requestError) {
                setError(
                    getApiErrorMessage(
                        requestError,
                        'Failed to load projects and modules.'
                    )
                );
            } finally {
                setLoading(false);
            }
        }

        loadOptions();
    }, []);

    async function handleSubmit(values) {
        setError(null);
        setSubmitting(true);

        try {
            const created = await createBug(values);
            navigate(`/bugs/${created.id}`);
        } catch (requestError) {
            setError(
                getApiErrorMessage(
                    requestError,
                    'Unable to create bug. Please try again.'
                )
            );
        } finally {
            setSubmitting(false);
        }
    }

    if (loading) {
        return <LoadingSpinner message="Loading form..." />;
    }

    return (
        <section>
            <div className="page-header">
                <div>
                    <h1>Report a Bug</h1>
                    <p>Create a new defect report for a project module.</p>
                </div>
                <Link to="/bugs">Back to bugs</Link>
            </div>

            <ErrorMessage message={error} />

            <BugForm
                projects={projects}
                modules={modules}
                submitting={submitting}
                submitLabel="Create bug"
                cancelTo="/bugs"
                onSubmit={handleSubmit}
            />
        </section>
    );
}

export default CreateBugPage;
