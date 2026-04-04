import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Ticket, CalendarDays, Minus, Plus } from 'lucide-react'
import { apiUrl } from '../apiBase'
import {
  AUTH_CHANGED_EVENT,
  getStoredUser,
  loadTicketCart,
  saveTicketCart,
} from '../ticketCart'

const MAX_QTY = 99

function formatPriceUsd(value) {
  if (value == null || value === '') return '—'
  const n = Number(value)
  if (Number.isNaN(n)) return String(value)
  return n.toLocaleString(undefined, { style: 'currency', currency: 'USD' })
}

export default function TicketsPage() {
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [user, setUser] = useState(() => getStoredUser())
  /** ticket_type_id -> quantity (0–MAX_QTY), only persisted when logged in as customer */
  const [quantities, setQuantities] = useState({})
  const [checkoutBusy, setCheckoutBusy] = useState(false)
  const [checkoutError, setCheckoutError] = useState(null)
  const [checkoutSuccess, setCheckoutSuccess] = useState(false)

  const customerId = user?.customer_id != null ? user.customer_id : null

  useEffect(() => {
    function onAuth() {
      setUser(getStoredUser())
    }
    window.addEventListener(AUTH_CHANGED_EVENT, onAuth)
    return () => window.removeEventListener(AUTH_CHANGED_EVENT, onAuth)
  }, [])

  useEffect(() => {
    if (customerId == null) {
      setQuantities({})
      return
    }
    setQuantities(loadTicketCart(customerId))
  }, [customerId])

  useEffect(() => {
    let cancelled = false
    async function fetchTickets() {
      try {
        const res = await fetch(apiUrl('/api/tickets'), { credentials: 'include' })
        if (cancelled) return
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          setError(data.error || 'Failed to load tickets')
          setTickets([])
          return
        }
        const data = await res.json()
        setTickets(Array.isArray(data) ? data : [])
        setError(null)
      } catch {
        if (!cancelled) {
          setError('Unable to reach server.')
          setTickets([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchTickets()
    return () => { cancelled = true }
  }, [])

  const priceByTicketId = useMemo(() => {
    const m = new Map()
    for (const t of tickets) {
      m.set(t.ticket_id, t.price != null ? Number(t.price) : 0)
    }
    return m
  }, [tickets])

  const cartLineCount = useMemo(() => {
    let n = 0
    for (const q of Object.values(quantities)) {
      if (q > 0) n += q
    }
    return n
  }, [quantities])

  const subtotal = useMemo(() => {
    let s = 0
    for (const [idStr, q] of Object.entries(quantities)) {
      const id = Number(idStr)
      const qty = Math.floor(Number(q))
      if (qty <= 0) continue
      const p = priceByTicketId.get(id) ?? 0
      s += p * qty
    }
    return Math.round(s * 100) / 100
  }, [quantities, priceByTicketId])

  const qtyFor = (ticketId) => quantities[ticketId] ?? 0

  function setQty(ticketId, next) {
    if (customerId == null) return
    const n = Math.max(0, Math.min(MAX_QTY, Math.floor(Number(next))))
    setQuantities((prev) => {
      const merged = { ...prev, [ticketId]: n }
      saveTicketCart(customerId, merged)
      return merged
    })
  }

  async function handleCheckout() {
    if (customerId == null || cartLineCount === 0) return
    setCheckoutError(null)
    setCheckoutSuccess(false)
    setCheckoutBusy(true)
    try {
      const items = Object.entries(quantities)
        .map(([ticket_type_id, quantity]) => ({
          ticket_type_id: Number(ticket_type_id),
          quantity: Math.floor(Number(quantity)),
        }))
        .filter((x) => x.quantity > 0)
      if (items.length === 0) {
        setCheckoutBusy(false)
        return
      }
      const res = await fetch(apiUrl('/api/purchase/tickets'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ items }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setCheckoutError(data.error || 'Checkout failed.')
        setCheckoutBusy(false)
        return
      }
      setQuantities({})
      saveTicketCart(customerId, {})
      setCheckoutSuccess(true)
    } catch {
      setCheckoutError('Unable to reach server.')
    } finally {
      setCheckoutBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 flex justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
        <span className="sr-only">Loading tickets…</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="bg-card border border-border rounded-lg p-6 text-center">
          <p className="text-muted-foreground mb-4">{error}</p>
          <Link to="/" className="text-sm font-medium text-primary hover:underline">Back to home</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="font-heading text-3xl font-bold text-foreground mb-2">Tickets</h1>
      <p className="text-muted-foreground mb-4">
        Choose the admission option that fits your visit. Click a ticket to learn more.
      </p>

      {customerId == null && (
        <div className="mb-6 rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-foreground">
          <span className="text-muted-foreground">Sign in as a customer to </span>
          <span className="font-medium">hold tickets in your cart</span>
          <span className="text-muted-foreground"> and check out. </span>
          <Link to="/signin" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </div>
      )}

      {checkoutSuccess && (
        <div
          className="mb-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          role="status"
        >
          Purchase complete. View your tickets in{' '}
          <Link to="/settings" className="font-semibold underline">
            Account settings
          </Link>
          .
        </div>
      )}

      {checkoutError && (
        <p className="mb-4 px-3 py-2 rounded-sm bg-red-50 text-red-700 text-sm" role="alert">
          {checkoutError}
        </p>
      )}

      {tickets.length === 0 ? (
        <div className="bg-card border border-border rounded-lg p-8 text-center text-muted-foreground">
          No tickets are listed yet. Check back soon.
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tickets.map((t) => {
            const q = qtyFor(t.ticket_id)
            const canEdit = customerId != null
            return (
              <li key={t.ticket_id}>
                <div className="flex h-full flex-col bg-card border border-border rounded-lg hover:border-primary/50 hover:shadow-md transition-all group">
                  <Link
                    to={`/tickets/${t.ticket_id}`}
                    className="block flex-1 p-5 pb-4"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className="w-12 h-12 rounded-full bg-primary/15 flex items-center justify-center shrink-0 group-hover:bg-primary/25 transition-colors"
                        aria-hidden
                      >
                        <Ticket className="w-6 h-6 text-primary" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h2 className="font-heading text-lg font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                          {t.age_group}
                        </h2>
                        <p className="text-sm text-muted-foreground">{formatPriceUsd(t.price)}</p>
                        <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {t.valid_days != null ? `${t.valid_days} day${t.valid_days === 1 ? '' : 's'}` : '—'}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-foreground/80 line-clamp-3">
                          {t.description?.trim() ? t.description : '—'}
                        </p>
                      </div>
                    </div>
                  </Link>
                  <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-3">
                    <span className="text-xs font-medium text-muted-foreground">Quantity</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-border bg-background text-foreground hover:bg-muted disabled:opacity-40"
                        onClick={() => setQty(t.ticket_id, q - 1)}
                        disabled={!canEdit || q <= 0}
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        className="h-8 w-10 rounded-sm border border-border bg-background text-center text-sm tabular-nums text-foreground disabled:opacity-50"
                        value={q}
                        readOnly={!canEdit}
                        onChange={(e) => {
                          if (!canEdit) return
                          const v = e.target.value.replace(/\D/g, '')
                          if (v === '') {
                            setQty(t.ticket_id, 0)
                            return
                          }
                          setQty(t.ticket_id, Number(v))
                        }}
                        aria-label={`Quantity for ${t.age_group}`}
                      />
                      <button
                        type="button"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-border bg-background text-foreground hover:bg-muted disabled:opacity-40"
                        onClick={() => setQty(t.ticket_id, q + 1)}
                        disabled={!canEdit || q >= MAX_QTY}
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {customerId != null && cartLineCount > 0 && (
        <div className="mt-8 flex flex-col gap-4 rounded-lg border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Cart</p>
            <p className="font-heading text-lg font-semibold text-foreground">
              {cartLineCount} ticket{cartLineCount === 1 ? '' : 's'} · {formatPriceUsd(subtotal)}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCheckout}
            disabled={checkoutBusy}
            className="font-heading text-sm font-semibold tracking-wider px-6 py-3 rounded-sm bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            {checkoutBusy ? 'Processing…' : 'Check out'}
          </button>
        </div>
      )}

      <div className="mt-8">
        <Link to="/" className="text-sm font-medium text-primary hover:underline">
          Back to home
        </Link>
      </div>
    </div>
  )
}
