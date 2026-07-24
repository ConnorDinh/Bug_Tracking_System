import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from './EmptyState';
import ErrorMessage from './ErrorMessage';

const SEVERITIES = ['low', 'medium', 'high', 'critical'];

const DEFAULT_VALUES = {
    title: '',
    description: '',
    severity: 'medium',
    project_id: '',
    module_id: '',
};

function BugForm({
    initialValues = DEFAULT_VALUES,
    projects = [],
    modules = [],
    submitting = false,
    submitLabel = 'Save',
    cancelTo,
    onSubmit,
    error,
}) {
    const [form, setForm] = useState({ ...DEFAULT_VALUES, ...initialValues });

    useEffect(() => {
        setForm({ ...DEFAULT_VALUES, ...initialValues });
    }, [
        initialValues.title,
        initialValues.description,
        initialValues.severity,
        initialValues.project_id,
        initialValues.module_id,
    ]);

    const filteredModules = useMemo(() => {
        if (!form.project_id) {
            return [];
        }
        return modules.filter(
            (module) => String(module.project_id) === String(form.project_id)
        );
    }, [modules, form.project_id]);

    function handleChange(event) {
        const { name, value } = event.target;
        setForm((current) => {
            const next = { ...current, [name]: value };
            if (name === 'project_id') {
                next.module_id = '';
            }
            return next;
        });
    }

    async function handleSubmit(event) {
        event.preventDefault();
        await onSubmit({
            title: form.title.trim(),
            description: form.description.trim(),
            severity: form.severity,
            project_id: Number(form.project_id),
            module_id: Number(form.module_id),
        });
    }

    if (projects.length === 0) {
        return (
            <EmptyState message="No projects available. Ask an admin to create a project first." />
        );
    }

    return (
        <>
            <ErrorMessage message={error} />
            <form className="stacked-form" onSubmit={handleSubmit}>
                <label>
                    Title
                    <input
                        name="title"
                        value={form.title}
                        onChange={handleChange}
                        maxLength={200}
                        required
                        disabled={submitting}
                    />
                </label>

                <label>
                    Description
                    <textarea
                        name="description"
                        rows={6}
                        value={form.description}
                        onChange={handleChange}
                        required
                        disabled={submitting}
                    />
                </label>

                <label>
                    Severity
                    <select
                        name="severity"
                        value={form.severity}
                        onChange={handleChange}
                        disabled={submitting}
                    >
                        {SEVERITIES.map((severity) => (
                            <option key={severity} value={severity}>
                                {severity}
                            </option>
                        ))}
                    </select>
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
                        <option value="">Select a project</option>
                        {projects.map((project) => (
                            <option key={project.id} value={project.id}>
                                {project.name}
                            </option>
                        ))}
                    </select>
                </label>

                <label>
                    Module
                    <select
                        name="module_id"
                        value={form.module_id}
                        onChange={handleChange}
                        required
                        disabled={submitting || !form.project_id}
                    >
                        <option value="">Select a module</option>
                        {filteredModules.map((module) => (
                            <option key={module.id} value={module.id}>
                                {module.name}
                            </option>
                        ))}
                    </select>
                </label>

                {form.project_id && filteredModules.length === 0 ? (
                    <p className="muted">No modules exist for this project yet.</p>
                ) : null}

                <div className="form-actions">
                    <button type="submit" disabled={submitting}>
                        {submitting ? 'Saving...' : submitLabel}
                    </button>
                    {cancelTo && (
                        <Link className="secondary-button" to={cancelTo}>
                            Cancel
                        </Link>
                    )}
                </div>
            </form>
        </>
    );
}

export default BugForm;
