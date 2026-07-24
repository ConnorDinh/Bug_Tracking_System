import api from '../api/api';

export async function getBugs(filter = {}) {
    const response = await api.get('/bugs', { params: filter });
    return response.data;
}

export async function getBug(id) {
    const response = await api.get(`/bugs/${id}`);
    return response.data;
}

export async function createBug(bugData) {
    const response = await api.post('/bugs', bugData);
    return response.data;
}

export async function updateBug(id, bugData) {
    const response = await api.put(`/bugs/${id}`, bugData);
    return response.data;
}

export async function deleteBug(id) {
    await api.delete(`/bugs/${id}`);
}