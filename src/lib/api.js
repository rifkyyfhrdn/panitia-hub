async function request(url, options = {}) {
  const res = await fetch(url, options);
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;
  if (!res.ok) {
    throw new Error(data?.error || `Permintaan gagal (${res.status})`);
  }
  return data;
}

export const api = {
  getBootstrap: () => request('/api/bootstrap'),

  updateEvent: (payload) =>
    request('/api/event', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  // Divisions
  createDivision: (payload) =>
    request('/api/divisions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  updateDivision: (id, payload) =>
    request(`/api/divisions/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteDivision: (id, actor) =>
    request(`/api/divisions/${id}?actor=${encodeURIComponent(actor || '')}`, {
      method: 'DELETE',
    }),

  // Members
  createMember: (payload) =>
    request('/api/members', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  updateMember: (id, payload) =>
    request(`/api/members/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteMember: (id, actor) =>
    request(`/api/members/${id}?actor=${encodeURIComponent(actor || '')}`, {
      method: 'DELETE',
    }),

  // Tasks (FormData supports optional file attachment)
  createTask: (formData) =>
    request('/api/tasks', {
      method: 'POST',
      body: formData,
    }),
  updateTask: (id, formData) =>
    request(`/api/tasks/${id}`, {
      method: 'PUT',
      body: formData,
    }),
  patchTaskStatus: (id, status, actor) => {
    const fd = new FormData();
    fd.append('status', status);
    if (actor) fd.append('actor', actor);
    return request(`/api/tasks/${id}`, {
      method: 'PUT',
      body: fd,
    });
  },
  deleteTask: (id, actor) =>
    request(`/api/tasks/${id}?actor=${encodeURIComponent(actor || '')}`, {
      method: 'DELETE',
    }),

  // Documents
  uploadDocument: (formData) =>
    request('/api/documents', {
      method: 'POST',
      body: formData,
    }),
  deleteDocument: (id, actor) =>
    request(`/api/documents/${id}?actor=${encodeURIComponent(actor || '')}`, {
      method: 'DELETE',
    }),
};
