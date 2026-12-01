const DEFAULT_API =
  typeof window !== 'undefined' &&
  window.location.hostname !== 'localhost' &&
  window.location.hostname !== '127.0.0.1'
    ? '/api'
    : 'http://127.0.0.1:8000';

const API_BASE = (import.meta.env.VITE_API_URL || DEFAULT_API).replace(/\/+$/, '');

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, options);
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      detail = err.detail || detail;
    } catch {
      // ignore
    }
    throw new Error(detail);
  }
  return res.json();
}

export const api = {
  baseUrl: API_BASE,
  getMeta: () => request('/meta'),
  getAnalytics: () => request('/analytics'),
  getComplaints: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.append(k, v);
    });
    const q = qs.toString();
    return request(`/complaints${q ? `?${q}` : ''}`);
  },
  getComplaintDetail: (id, threshold = 0.30) =>
    request(`/complaints/${encodeURIComponent(id)}?threshold=${threshold}`),
  createComplaint: (formData) =>
    request('/complaints', {
      method: 'POST',
      body: formData,
    }),
  analyzePreview: (payload) =>
    request('/analyze-preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  updateComplaintStatus: (id, payload) =>
    request(`/complaints/${encodeURIComponent(id)}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  updateComplaintClassification: (id, payload) =>
    request(`/complaints/${encodeURIComponent(id)}/classification`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  getRepeatDetection: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.append(k, v);
    });
    const q = qs.toString();
    return request(`/repeat-detection${q ? `?${q}` : ''}`);
  },
  getRootCauseAnalysis: () => request('/root-cause-analysis'),
  verifyRootCause: (id, payload) =>
    request(`/root-cause-analysis/${encodeURIComponent(id)}/verify`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  getRecommendations: () => request('/recommendations'),
  updateRecommendation: (id, payload) =>
    request(`/recommendations/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  getImpactMonitoring: () => request('/impact-monitoring'),
  createImpactAssessment: (payload) =>
    request('/impact-monitoring/assessment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  resetDemo: () => request('/demo/reset', { method: 'POST' }),
};
