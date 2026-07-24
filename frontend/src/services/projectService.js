import api from '../api/api';

export async function getProjects() {
    const response = await api.get('/projects/');
    return response.data;
}

export async function getProjectById(projectId) {
    const response = await api.get(`/projects/${projectId}`);
    return response.data;
}
