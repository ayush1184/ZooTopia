/**
 * Uses same-origin `/api` so the browser never calls the API host directly.
 *
 * - Dev: Vite proxy → local server (127.0.0.1:3001).
 * - Production (e.g. Vercel): `vercel.json` rewrites `/api/*` to your public API
 *   (e.g. Cloudflare). The edge fetches that URL; the browser only talks to the
 *   frontend origin, avoiding Chrome Private Network Access blocks when `api.*`
 *   would otherwise resolve to loopback/private IPs on some clients.
 *
 * Set `VITE_API_BASE_URL` only if you intentionally want direct cross-origin API
 * calls (public DNS must resolve to a non-local address).
 */
const envBase =
  typeof import.meta.env.VITE_API_BASE_URL === 'string'
    ? import.meta.env.VITE_API_BASE_URL.trim()
    : ''

const base = envBase

export function apiUrl(path) {
  const p = path.startsWith('/') ? path : `/${path}`
  if (!base) return p
  return `${base.replace(/\/$/, '')}${p}`
}
