import api from '../api/api';

export async function getUsers() {
    const response = await api.get('/users/');
    return response.data;
}

export async function getUserById(userId) {
    const response = await api.get(`/users/${userId}`);
    return response.data;
}

export async function getDevelopers() {
    const users = await getUsers();
    return users.filter((user) => user.role === 'developer');
}

export async function createUser(userData) {
    const response = await api.post('/users/', userData);
    return response.data;
}

export async function updateUser(userId, userData) {
    const response = await api.put(`/users/${userId}`, userData);
    return response.data;
}

export async function deleteUser(userId) {
    await api.delete(`/users/${userId}`);
}
