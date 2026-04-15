/**
 * Uses same-origin `/api` so the browser never calls the API host directly.
 *
 * - Dev: Vite proxy → local server (127.0.0.1:3001).
 * - Production (e.g. Vercel): `vercel.json` rewrites `/api/*` to your public API
 *   so the browser only talks to the frontend origin.
 *
 * Set `VITE_API_BASE_URL` only if you intentionally want direct cross-origin API calls.
 */
const envBase =
  typeof import.meta.env.VITE_API_BASE_URL === 'string'
    ? import.meta.env.VITE_API_BASE_URL.trim()
    : ''


const relativeApiForced =
  typeof __ZTP_RELATIVE_API__ !== 'undefined' ? __ZTP_RELATIVE_API__ : false

/**
 * Opt out on Vercel: set VITE_FORCE_DIRECT_API=true if you truly need browser → API host. 
 */
const forceDirect =
  typeof import.meta.env.VITE_FORCE_DIRECT_API === 'string' &&
  import.meta.env.VITE_FORCE_DIRECT_API.trim().toLowerCase() === 'true'


const base = relativeApiForced && !forceDirect ? '' : envBase

export function apiUrl(path) {
  const p = path.startsWith('/') ? path : `/${path}`
  if (!base) return p
  return `${base.replace(/\/$/, '')}${p}`
}