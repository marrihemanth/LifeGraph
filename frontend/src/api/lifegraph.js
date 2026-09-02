import axios from 'axios'

/**
 * Axios instance — all requests routed through Vite's `/api` proxy
 * (configured in vite.config.js → proxy: { '/api': 'http://localhost:8080' }).
 *
 * Interceptors:
 *   REQUEST  → attach JWT Bearer token from localStorage if present
 *   RESPONSE → on 401 Unauthorized, clear session and redirect to /login
 */
const api = axios.create({ baseURL: '/api' })

// ── Request interceptor: inject JWT ─────────────────────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('lifegraph_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// ── Response interceptor: handle 401 → force re-login ────────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear all session data and redirect to login
      localStorage.removeItem('lifegraph_token')
      localStorage.removeItem('lifeGraphUser')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// ── Hospitals ─────────────────────────────────────────────────────────────────
export const getHospitals = () => api.get('/hospitals').then(r => r.data)

// ── Donors ────────────────────────────────────────────────────────────────────
export const createDonor = (donor) => api.post('/donors', donor).then(r => r.data)

// ── Organs ────────────────────────────────────────────────────────────────────
export const getOrgans          = () => api.get('/organs').then(r => r.data)
export const getAvailableOrgans = () => api.get('/organs/available').then(r => r.data)
export const getOrgan           = (id) => api.get(`/organs/${id}`).then(r => r.data)
export const registerOrgan      = (organ) => api.post('/organs', organ).then(r => r.data)
export const updateOrganStatus  = (id, status) =>
  api.patch(`/organs/${id}/status`, null, { params: { status } }).then(r => r.data)

// ── Matches ───────────────────────────────────────────────────────────────────
export const getMatches   = (organId) => api.get(`/organs/${organId}/matches`).then(r => r.data)
export const confirmMatch = (organId, patientId) =>
  api.post('/match/confirm', { organId, patientId }).then(r => r.data)

// ── Routing ───────────────────────────────────────────────────────────────────
export const getRoute = (from, to, window = 240) =>
  api.get('/route', { params: { from, to, window } }).then(r => r.data)

// ── Patients ──────────────────────────────────────────────────────────────────
export const getPatients = () => api.get('/patients').then(r => r.data)

// ── Dashboard ─────────────────────────────────────────────────────────────────
export const getDashboard = () => api.get('/dashboard').then(r => r.data)

// ── Transit ───────────────────────────────────────────────────────────────────
export const dispatchTransit  = (payload) => api.post('/transit/dispatch', payload).then(r => r.data)
export const getActiveTransit = () => api.get('/transit/active').then(r => r.data).catch(() => null)
export const completeTransit  = () => api.post('/transit/complete').then(r => r.data)
export const injectChokepoint = () => api.post('/transit/chokepoint').then(r => r.data)

// ── Transit telemetry (also used by IoT simulator proxy in tests) ─────────────
export const postTelemetry = (payload) => api.post('/transit/telemetry', payload).then(r => r.data)
