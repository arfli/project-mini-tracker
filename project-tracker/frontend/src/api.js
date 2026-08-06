const BASE_URL = 'http://127.0.0.1:8000/api'

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    ...options,
  })

  if (!res.ok) {
    let message = `Request failed (${res.status})`
    try {
      const body = await res.json()
      if (body?.message) message = body.message
      else if (body?.errors) message = Object.values(body.errors).flat().join(' ')
    } catch {
      // no JSON body, keep default message
    }
    throw new Error(message)
  }

  if (res.status === 204) return null
  return res.json()
}

export const api = {
  listProjects: () => request('/projects'),
  createProject: (data) => request('/projects', { method: 'POST', body: JSON.stringify(data) }),
  updateProject: (id, data) => request(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProject: (id) => request(`/projects/${id}`, { method: 'DELETE' }),

  getTask: (id) => request(`/tasks/${id}`),
  createTask: (data) => request('/tasks', { method: 'POST', body: JSON.stringify(data) }),
  updateTask: (id, data) => request(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTask: (id) => request(`/tasks/${id}`, { method: 'DELETE' }),

  // Hierarchical, filter-aware task tree for a project (status + search,
  // matching subtasks keep their parent chain visible).
  taskTree: (projectId, { status, q } = {}) => {
    const params = new URLSearchParams({ project_id: projectId })
    if (status) params.set('status', status)
    if (q) params.set('q', q)
    return request(`/tasks/tree?${params.toString()}`)
  },
}
