import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BugForm from '../components/BugForm';
import ErrorMessage from '../components/ErrorMessage';
import LoadingSpinner from '../components/LoadingSpinner';
import { getBug, updateBug } from '../services/bugService';
import { getModules } from '../services/moduleService';
import { getProjects } from '../services/projectService';
import { getApiErrorMessage } from '../utils/errorMessage';

function EditBugPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [projects, setProjects] = useState([]);
    const [modules, setModules] = useState([]);
    const [initialValues, setInitialValues] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        async function loadBugForm() {
            try {
                const [bug, projectsData, modulesData] = await Promise.all([
                    getBug(id),
                    getProjects(),
                    getModules(),
                ]);

                const isManagerOrAdmin =
                    user?.role === 'manager' || user?.role === 'admin';
                const canEdit =
                    (user?.id === bug.created_by && bug.status === 'open') ||
                    isManagerOrAdmin;

                if (!canEdit) {
                    setError(
                        'Only the reporter (while Open) or a manager/admin may edit this bug.'
                    );
                    return;
                }

                setProjects(projectsData);
                setModules(modulesData);
                setInitialValues({
                    title: bug.title || '',
                    description: bug.description || '',
                    severity: bug.severity || 'medium',
                    project_id: String(bug.project_id || ''),
                    module_id: String(bug.module_id || ''),
                });
            } catch (requestError) {
                setError(
                    getApiErrorMessage(
                        requestError,
                        'Failed to load bug for editing.'
                    )
                );
            } finally {
                setLoading(false);
            }
        }

        loadBugForm();
    }, [id, user?.id, user?.role]);

    async function handleSubmit(values) {
        setError(null);
        setSubmitting(true);

        try {
            await updateBug(id, values);
            navigate(`/bugs/${id}`);
        } catch (requestError) {
            setError(
                getApiErrorMessage(
                    requestError,
                    'Unable to update bug. Please try again.'
                )
            );
        } finally {
            setSubmitting(false);
        }
    }

    if (loading) {
        return <LoadingSpinner message="Loading bug..." />;
    }

    if (error && !initialValues) {
        return (
            <section>
                <ErrorMessage message={error} />
                <Link to={`/bugs/${id}`}>Back to details</Link>
            </section>
        );
    }

    return (
        <section>
            <div className="page-header">
                <div>
                    <h1>Edit Bug #{id}</h1>
                    <p>
                        Update descriptive fields. Status, assignment, and
                        priority are managed from the bug details page.
                    </p>
                </div>
                <Link to={`/bugs/${id}`}>Back to details</Link>
            </div>

            <BugForm
                initialValues={initialValues}
                projects={projects}
                modules={modules}
                submitting={submitting}
                submitLabel="Save changes"
                cancelTo={`/bugs/${id}`}
                error={error}
                onSubmit={handleSubmit}
            />
        </section>
    );
}

export default EditBugPage;
