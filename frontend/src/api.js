const KEY = 'token';
export const getToken = () => localStorage.getItem(KEY);
export const setToken = (t) => (t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY));
export const clearToken = () => localStorage.removeItem(KEY);
let unauthorizedHandler = null;
export const setUnauthorizedHandler = (fn) => { unauthorizedHandler = fn; };
const BASE = import.meta.env.VITE_API_URL || '/api';

async function req(path, { method = 'GET', body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && unauthorizedHandler) unauthorizedHandler();
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

export const api = {
  signup: data => req('/auth/signup', { method: 'POST', body: data }),
  signin: (email, password) => req('/auth/signin', { method: 'POST', body: { email, password } }),
  me: () => req('/auth/me'),
  rooms: () => req('/rooms'),
  setHousekeeping: (no, hk) => req(`/rooms/${no}`, { method: 'PATCH', body: { hk } }),
  reservations: () => req('/reservations'),
  available: (checkIn, checkOut, checkInTime, checkOutTime) => req(`/available?checkIn=${checkIn}&checkOut=${checkOut}&checkInTime=${checkInTime}&checkOutTime=${checkOutTime}`),
  pricing: () => req('/pricing'),
  book: data => req('/reservations', { method: 'POST', body: data }),
  setStatus: (id, status) => req(`/reservations/${id}/status`, { method: 'PATCH', body: { status } }),
  bill: id => req(`/reservations/${id}/bill`),
  editGuest: (id, data) => req(`/reservations/${id}`, { method: 'PATCH', body: data }),
  updateServices: (id, body) => req(`/reservations/${id}/services`, { method: 'PATCH', body }),
  stats: () => req('/stats'),
  updateGuest: (id, data) => req(`/reservations/${id}`, { method: 'PATCH', body: data }),

  // --- new: folio, night audit, tariff, incidents ---
  folio: id => req(`/folio/${id}`),
  addCharge: (id, data) => req(`/folio/${id}/charges`, { method: 'POST', body: data }),
  sampleFolio: id => req(`/folio/${id}/sample`, { method: 'POST' }),
  nightAudit: date => req(`/night-audit?date=${date}`),
  tariff: date => req(`/tariff?date=${date}`),
  incidents: () => req('/incidents'),
  addIncident: data => req('/incidents', { method: 'POST', body: data }),
  updateIncident: (id, data) => req(`/incidents/${id}`, { method: 'PATCH', body: data })
};