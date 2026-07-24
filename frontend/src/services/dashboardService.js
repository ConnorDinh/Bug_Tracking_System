import api from '../api/api';

export async function getDashboardSummary() {
    const response = await api.get('/dashboard/summary');
    return response.data;
}

export async function getBugZeroStatus() {
    const response = await api.get('/dashboard/bug-zero');
    return response.data;
}

export async function getModuleRisk() {
    const response = await api.get('/dashboard/module-risk');
    return response.data;
}

export async function getPspMetrics(userId) {
    const response = await api.get(`/dashboard/psp/${userId}`);
    return response.data;
}
