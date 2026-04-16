/** @typedef {Record<string, number>} TicketCartMap ticket_type_id or static-* id -> quantity */

export const USER_STORAGE_KEY = 'zootopia_user'
export const AUTH_CHANGED_EVENT = 'zootopia-auth-changed'
/** Fired after a successful membership purchase so discount tier can refresh. */
export const MEMBERSHIP_CHANGED_EVENT = 'zootopia-membership-changed'

const CART_PREFIX = 'zootopia_ticket_cart_'

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function ticketCartStorageKey(customerId) {
  return `${CART_PREFIX}${customerId}`
}

/**
 * @param {number | null | undefined} customerId
 * @returns {TicketCartMap}
 */
export function loadTicketCart(customerId) {
  if (customerId == null) return {}
  try {
    const raw = localStorage.getItem(ticketCartStorageKey(customerId))
    if (!raw) return {}
    const o = JSON.parse(raw)
    if (!o || typeof o !== 'object') return {}
    /** @type {TicketCartMap} */
    const out = {}
    for (const [k, v] of Object.entries(o)) {
      const q = Math.floor(Number(v))
      if (q < 1 || q > 99) continue
      if (typeof k === 'string' && k.startsWith('static-')) {
        out[k] = q
        continue
      }
      const id = Number(k)
      if (Number.isFinite(id) && id > 0) out[id] = q
    }
    return out
  } catch {
    return {}
  }
}

/**
 * @param {number | null | undefined} customerId
 * @param {TicketCartMap} quantities
 */
export function saveTicketCart(customerId, quantities) {
  if (customerId == null) return
  try {
    const trimmed = {}
    for (const [k, v] of Object.entries(quantities)) {
      const q = Math.floor(Number(v))
      if (q > 0) trimmed[k] = q
    }
    const key = ticketCartStorageKey(customerId)
    if (Object.keys(trimmed).length === 0) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(trimmed))
  } catch {
    // ignore quota / private mode
  }
}
