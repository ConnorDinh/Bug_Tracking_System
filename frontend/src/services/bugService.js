import api from '../api/api';

export async function getBugs(filters = {}) {
    const response = await api.get('/bugs/', { params: filters });
    return response.data;
}

export async function getBug(id) {
    const response = await api.get(`/bugs/${id}`);
    return response.data;
}

export async function createBug(bugData) {
    const response = await api.post('/bugs/', bugData);
    return response.data;
}

export async function updateBug(id, bugData) {
    const response = await api.put(`/bugs/${id}`, bugData);
    return response.data;
}

export async function deleteBug(id) {
    await api.delete(`/bugs/${id}`);
}

export async function transitionBug(id, toStatus) {
    const response = await api.post(`/bugs/${id}/transitions`, {
        to_status: toStatus,
    });
    return response.data;
}

export async function assignBug(id, assignedTo) {
    const response = await api.patch(`/bugs/${id}/assignment`, {
        assigned_to: assignedTo,
    });
    return response.data;
}

export async function changeBugPriority(id, priority) {
    const response = await api.patch(`/bugs/${id}/priority`, { priority });
    return response.data;
}

export async function getBugActivityLogs(bugId) {
    const response = await api.get(`/bugs/${bugId}/activity-logs`);
    return response.data;
}
