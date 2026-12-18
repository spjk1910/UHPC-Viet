// Keep in sync with server.servlet.session.timeout.
export const ADMIN_SESSION_TIMEOUT_MS = 15 * 60 * 1000

async function csrfToken() {
  const response = await fetch('/api/admin/auth/csrf', {
    credentials: 'same-origin',
  })

  if (!response.ok) {
    throw new Error('Unable to start a secure admin session')
  }

  const result = await response.json()
  return result.token
}

async function request(path, options = {}) {
  const method = options.method?.toUpperCase() ?? 'GET'
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...options,
  })

  if (response.status === 204) {
    dispatchAdminSessionEvent(path, method)
    return null
  }

  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    if (response.status === 401 && requiresAdminSession(path, method)) {
      window.dispatchEvent(new Event('admin-session-expired'))
    }

    throw Object.assign(
      new Error(result.message || `Request failed (${response.status})`),
      { status: response.status },
    )
  }

  dispatchAdminSessionEvent(path, method)
  return result
}

function dispatchAdminSessionEvent(path, method) {
  if (!requiresAdminSession(path, method)) return

  const eventName = path === '/api/admin/auth/logout'
    ? 'admin-session-ended'
    : 'admin-session-active'
  window.dispatchEvent(new Event(eventName))
}

function requiresAdminSession(path, method) {
  if (path.startsWith('/api/admin/')) {
    return path !== '/api/admin/auth/login' && path !== '/api/admin/auth/csrf'
  }
  return method !== 'GET' && /^\/api\/(products|projects)(\/|$)/.test(path)
}

async function secureRequest(path, method, body) {
  const token = await csrfToken()
  return request(path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-XSRF-TOKEN': token,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

export function signInAdmin(credentials) {
  return secureRequest('/api/admin/auth/login', 'POST', credentials)
}

export function getAdminSession() {
  return request('/api/admin/auth/me')
}

export async function signOutAdmin() {
  return secureRequest('/api/admin/auth/logout', 'POST')
}

export function getAdminProducts() {
  return request('/api/admin/products')
}

export function createProduct(product) {
  return secureRequest('/api/products', 'POST', product)
}

export async function uploadProductImage(slug, file) {
  const token = await csrfToken()
  const formData = new FormData()
  formData.append('file', file)

  return request(`/api/products/${encodeURIComponent(slug)}/image`, {
    method: 'POST',
    headers: {
      'X-XSRF-TOKEN': token,
    },
    body: formData,
  })
}

export function updateProduct(slug, product) {
  return secureRequest(`/api/products/${encodeURIComponent(slug)}`, 'PUT', product)
}

export function deleteProduct(slug) {
  return secureRequest(`/api/products/${encodeURIComponent(slug)}`, 'DELETE')
}

export function getAdminProjects() {
  return request('/api/admin/projects')
}

export function createProject(project) {
  return secureRequest('/api/projects', 'POST', project)
}

export function updateProject(projectId, project) {
  return secureRequest(`/api/projects/${encodeURIComponent(projectId)}`, 'PUT', project)
}

export function deleteProject(projectId) {
  return secureRequest(`/api/projects/${encodeURIComponent(projectId)}`, 'DELETE')
}

export async function uploadProjectImage(projectId, file) {
  const token = await csrfToken()
  const formData = new FormData()
  formData.append('file', file)

  return request(`/api/projects/${encodeURIComponent(projectId)}/image`, {
    method: 'POST',
    headers: {
      'X-XSRF-TOKEN': token,
    },
    body: formData,
  })
}

export function getAdminContentImages() {
  return request('/api/admin/content-images')
}

export function getAdminContactInquiries() {
  return request('/api/admin/contact-inquiries')
}

export function updateContactInquiryReadStatus(id, read) {
  return secureRequest(`/api/admin/contact-inquiries/${id}/read`, 'PATCH', { read })
}

export function deleteContactInquiry(id) {
  return secureRequest(`/api/admin/contact-inquiries/${id}`, 'DELETE')
}

export async function uploadContentImage(imageKey, file) {
  const token = await csrfToken()
  const formData = new FormData()
  formData.append('file', file)

  return request(`/api/admin/content-images/${encodeURIComponent(imageKey)}/image`, {
    method: 'POST',
    headers: {
      'X-XSRF-TOKEN': token,
    },
    body: formData,
  })
}

export function deleteContentImage(imageKey) {
  return secureRequest(
    `/api/admin/content-images/${encodeURIComponent(imageKey)}/image`,
    'DELETE',
  )
}
