const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

/** Sends a JSON request to the backend and returns the parsed response. */
export async function request(path, { method = 'GET', body } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const checks = {
  create: (payload) => request('/api/checks', { method: 'POST', body: payload }),
  list: () => request('/api/checks'),
  get: (id) => request(`/api/checks/${id}`),
  remove: (id) => request(`/api/checks/${id}`, { method: 'DELETE' }),
};

export const stats = {
  get: () => request('/api/stats'),
};
