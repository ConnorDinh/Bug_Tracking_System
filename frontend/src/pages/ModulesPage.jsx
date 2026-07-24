import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingSpinner from '../components/LoadingSpinner';
import {
    createModule,
    deleteModule,
    getModules,
} from '../services/moduleService';
import { getProjects } from '../services/projectService';
import { getModuleRisk } from '../services/dashboardService';
import { getApiErrorMessage } from '../utils/errorMessage';

function ModulesPage() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'admin';

    const [modules, setModules] = useState([]);
    const [projects, setProjects] = useState([]);
    const [riskByModuleId, setRiskByModuleId] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [message, setMessage] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [moduleToDelete, setModuleToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [form, setForm] = useState({
        name: '',
        project_id: '',
    });

    const projectNameById = useMemo(() => {
        const map = {};
        projects.forEach((project) => {
            map[project.id] = project.name;
        });
        return map;
    }, [projects]);

    async function loadModules() {
        setLoading(true);
        setError(null);

        try {
            const [modulesData, projectsData, riskData] = await Promise.all([
                getModules(),
                getProjects(),
                getModuleRisk().catch(() => []),
            ]);

            setModules(modulesData);
            setProjects(projectsData);

            const riskMap = {};
            riskData.forEach((entry) => {
                riskMap[entry.module_id] = entry;
            });
            setRiskByModuleId(riskMap);
        } catch (requestError) {
            setError(
                getApiErrorMessage(requestError, 'Failed to load modules.')
            );
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadModules();
    }, []);

    function handleChange(event) {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    }

    async function handleCreate(event) {
        event.preventDefault();
        setMessage(null);
        setError(null);
        setSubmitting(true);

        try {
            await createModule({
                name: form.name.trim(),
                project_id: Number(form.project_id),
            });
            setForm({ name: '', project_id: form.project_id });
            setMessage('Module created.');
            await loadModules();
        } catch (requestError) {
            setError(
                getApiErrorMessage(requestError, 'Unable to create module.')
            );
        } finally {
            setSubmitting(false);
        }
    }

    async function handleDeleteConfirm() {
        if (!moduleToDelete) {
            return;
        }

        setDeleting(true);
        setMessage(null);
        setError(null);

        try {
            await deleteModule(moduleToDelete);
            setMessage('Module deleted.');
            setModuleToDelete(null);
            await loadModules();
        } catch (requestError) {
            setError(
                getApiErrorMessage(requestError, 'Unable to delete module.')
            );
            setModuleToDelete(null);
        } finally {
            setDeleting(false);
        }
    }

    if (loading) {
        return <LoadingSpinner message="Loading modules..." />;
    }

    return (
        <section>
            <div className="page-header">
                <div>
                    <h1>Modules</h1>
                    <p>Browse project modules and their risk levels.</p>
                </div>
            </div>

            <ErrorMessage message={error} />
            {message && <p className="success-message">{message}</p>}

            {isAdmin && (
                <div className="panel">
                    <h2>Create Module</h2>
                    {projects.length === 0 ? (
                        <EmptyState message="Create a project before adding modules." />
                    ) : (
                        <form className="inline-form" onSubmit={handleCreate}>
                            <label>
                                Name
                                <input
                                    name="name"
                                    value={form.name}
                                    onChange={handleChange}
                                    required
                                    disabled={submitting}
                                />
                            </label>
                            <label>
                                Project
                                <select
                                    name="project_id"
                                    value={form.project_id}
                                    onChange={handleChange}
                                    required
                                    disabled={submitting}
                                >
                                    <option value="">Select project</option>
                                    {projects.map((project) => (
                                        <option
                                            key={project.id}
                                            value={project.id}
                                        >
                                            {project.name}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <button type="submit" disabled={submitting}>
                                {submitting ? 'Creating...' : 'Create'}
                            </button>
                        </form>
                    )}
                </div>
            )}

            {modules.length === 0 ? (
                <EmptyState message="No modules found." />
            ) : (
                <table>
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Name</th>
                            <th>Project</th>
                            <th>Total Bugs</th>
                            <th>Critical</th>
                            <th>Reopened</th>
                            <th>Risk</th>
                            {isAdmin && <th>Actions</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {modules.map((module) => {
                            const risk = riskByModuleId[module.id];
                            return (
                                <tr key={module.id}>
                                    <td>{module.id}</td>
                                    <td>{module.name}</td>
                                    <td>
                                        {projectNameById[module.project_id] ||
                                            module.project_id}
                                    </td>
                                    <td>{risk?.total_bugs ?? '—'}</td>
                                    <td>{risk?.critical_bugs ?? '—'}</td>
                                    <td>{risk?.reopened_bugs ?? '—'}</td>
                                    <td>
                                        {risk?.risk ? (
                                            <span
                                                className={`badge badge-${risk.risk}`}
                                            >
                                                {risk.risk}
                                            </span>
                                        ) : (
                                            '—'
                                        )}
                                    </td>
                                    {isAdmin && (
                                        <td>
                                            <button
                                                type="button"
                                                className="danger-button"
                                                onClick={() =>
                                                    setModuleToDelete(module.id)
                                                }
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            )}

            <ConfirmDialog
                open={moduleToDelete !== null}
                title="Delete module"
                message="Delete this module? This cannot be undone."
                confirmLabel="Delete"
                danger
                busy={deleting}
                onConfirm={handleDeleteConfirm}
                onCancel={() => setModuleToDelete(null)}
            />
        </section>
    );
}

export default ModulesPage;
