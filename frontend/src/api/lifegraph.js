import axios from 'axios'

// When running through Vite's proxy, /api → http://localhost:8080
const api = axios.create({ baseURL: '/api' })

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
export const getMatches    = (organId) => api.get(`/organs/${organId}/matches`).then(r => r.data)
export const confirmMatch  = (organId, patientId) =>
  api.post('/match/confirm', { organId, patientId }).then(r => r.data)

// ── Routing ───────────────────────────────────────────────────────────────────
export const getRoute = (from, to, window = 240) =>
  api.get('/route', { params: { from, to, window } }).then(r => r.data)

// ── Patients ──────────────────────────────────────────────────────────────────
export const getPatients = () => api.get('/patients').then(r => r.data)

// ── Dashboard ─────────────────────────────────────────────────────────────────
export const getDashboard = () => api.get('/dashboard').then(r => r.data)

// ── Transit ───────────────────────────────────────────────────────────────────
export const dispatchTransit    = (payload) => api.post('/transit/dispatch', payload).then(r => r.data)
export const getActiveTransit   = () => api.get('/transit/active').then(r => r.data).catch(() => null)
export const completeTransit    = () => api.post('/transit/complete').then(r => r.data)
export const injectChokepoint   = () => api.post('/transit/chokepoint').then(r => r.data)
