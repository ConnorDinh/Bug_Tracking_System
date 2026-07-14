// Central API helper. All requests go through /api and are proxied to the
// Flask/FastAPI backend (see vite.config.js). Adjust endpoint paths here if
// the backend routes differ.

let authToken = null;
export function setToken(token) { authToken = token; }

async function request(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      message = data.detail || data.error || data.message || message;
    } catch { /* non-JSON error body */ }
    throw new Error(message);
  }
  if (res.status === 204) return null;
  return res.json();
}

// ---- Auth ----
export const login = (email, password) =>
  request('/auth/login', { method: 'POST', body: { email, password } });
export const register = (name, email, password, role) =>
  request('/auth/register', { method: 'POST', body: { name, email, password, role } });

// ---- Bugs ----
export const getBugs = (filters = {}) => {
  const qs = new URLSearchParams(
    Object.entries(filters).filter(([, v]) => v !== '' && v != null)
  ).toString();
  return request(`/bugs${qs ? `?${qs}` : ''}`);
};
export const getBug = (id) => request(`/bugs/${id}`);
export const createBug = (bug) => request('/bugs', { method: 'POST', body: bug });
export const updateBug = (id, changes) => request(`/bugs/${id}`, { method: 'PUT', body: changes });
export const deleteBug = (id) => request(`/bugs/${id}`, { method: 'DELETE' });
export const addComment = (bugId, comment_text) =>
  request(`/bugs/${bugId}/comments`, { method: 'POST', body: { comment_text } });
export const getBugHistory = (id) => request(`/bugs/${id}/history`);

// ---- Reference data ----
export const getProjects = () => request('/projects');
export const getModules = () => request('/modules');
export const getUsers = () => request('/users');

// ---- Dashboards ----
export const getDashboardSummary = () => request('/dashboard/summary');
export const getModuleRisk = () => request('/modules/risk');
export const getDeveloperStats = () => request('/developers/stats');
