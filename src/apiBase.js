/**
 * In dev, uses same-origin `/api` (Vite proxy → local server).
 * In production, defaults to https://api.ayushkrsingh.work unless VITE_API_BASE_URL is set.
 */
const envBase =
  typeof import.meta.env.VITE_API_BASE_URL === 'string'
    ? import.meta.env.VITE_API_BASE_URL.trim()
    : ''
const defaultProdBase = 'https://api.ayushkrsingh.work'
const base =
  envBase || (import.meta.env.PROD ? defaultProdBase : '')

export function apiUrl(path) {
  const p = path.startsWith('/') ? path : `/${path}`
  if (!base) return p
  return `${base.replace(/\/$/, '')}${p}`
}
