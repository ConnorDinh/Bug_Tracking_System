import api from '../api/api';

export async function getModules() {
    const response = await api.get('/modules/');
    return response.data;
}

export async function getModuleById(moduleId) {
    const response = await api.get(`/modules/${moduleId}`);
    return response.data;
}

export async function createModule(moduleData) {
    const response = await api.post('/modules/', moduleData);
    return response.data;
}

export async function updateModule(moduleId, moduleData) {
    const response = await api.put(`/modules/${moduleId}`, moduleData);
    return response.data;
}

export async function deleteModule(moduleId) {
    await api.delete(`/modules/${moduleId}`);
}
