import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Ticket, CalendarDays, Minus, Plus } from 'lucide-react'

const MAX_QTY = 99

function isExcludedApiTicket(t) {
  const name = String(t?.age_group ?? '').toLowerCase()
  if (/standard\s+entry/.test(name)) return true
  if (/family\s+pass/.test(name)) return true
  if (/annual\s+member/.test(name)) return true
  return false
}

/** Shown on every visit; prepended before any API tickets. */
const FALLBACK_TICKETS = [
  {
    ticket_id: 'static-adult',
    age_group: 'Adult ticket',
    price: 29.99,
    valid_days: 1,
    description: 'General admission for ages 13–64.',
    isStatic: true,
  },
  {
    ticket_id: 'static-child',
    age_group: 'Child ticket',
    price: 19.99,
    valid_days: 1,
    description: 'General admission for ages 3–12.',
    isStatic: true,
  },
  {
    ticket_id: 'static-senior',
    age_group: 'Senior ticket',
    price: 24.99,
    valid_days: 1,
    description: 'General admission for ages 65+.',
    isStatic: true,
  },
]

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
  /** ticket_id -> quantity in cart */
  const [cart, setCart] = useState({})
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [visitDate, setVisitDate] = useState('')
  const [orderConfirmed, setOrderConfirmed] = useState(false)

  const displayTickets = useMemo(
    () => [...FALLBACK_TICKETS, ...tickets.filter((t) => !isExcludedApiTicket(t))],
    [tickets],
  )

  const cartQtyFor = (ticketId) => cart[ticketId] ?? 0

  function setCartQty(ticketId, next) {
    const n = Math.max(0, Math.min(MAX_QTY, Math.floor(Number(next))))
    setCart((prev) => {
      if (n <= 0) {
        const { [ticketId]: _, ...rest } = prev
        return rest
      }
      return { ...prev, [ticketId]: n }
    })
    setOrderConfirmed(false)
  }

  function addToCart(ticketId) {
    setCart((prev) => {
      const next = (prev[ticketId] ?? 0) + 1
      return { ...prev, [ticketId]: Math.min(MAX_QTY, next) }
    })
    setOrderConfirmed(false)
  }

  function removeLine(ticketId) {
    setCart((prev) => {
      const { [ticketId]: _, ...rest } = prev
      return rest
    })
    setOrderConfirmed(false)
  }

  const ticketById = useMemo(() => {
    const m = new Map()
    for (const t of displayTickets) m.set(t.ticket_id, t)
    return m
  }, [displayTickets])

  const cartLines = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([ticketId, quantity]) => {
        const t = ticketById.get(ticketId) ?? ticketById.get(Number(ticketId))
        const id = t?.ticket_id ?? ticketId
        const name = t?.age_group ?? `Ticket ${ticketId}`
        const priceNum = t != null && t.price != null && t.price !== '' ? Number(t.price) : NaN
        const unit = Number.isNaN(priceNum) ? null : priceNum
        const subtotal = unit != null ? unit * quantity : null
        return { ticketId: id, name, quantity, unitPrice: unit, subtotal }
      })
  }, [cart, ticketById])

  const cartTotal = useMemo(() => {
    let sum = 0
    let hasUnknown = false
    for (const line of cartLines) {
      if (line.subtotal == null) hasUnknown = true
      else sum += line.subtotal
    }
    if (cartLines.length === 0) return null
    if (hasUnknown) return null
    return sum
  }, [cartLines])

  const hasCartItems = cartLines.length > 0

  useEffect(() => {
    if (!hasCartItems) {
      setCheckoutOpen(false)
      setVisitDate('')
    }
  }, [hasCartItems])

  useEffect(() => {
    let cancelled = false
    async function fetchTickets() {
      try {
        const res = await fetch('/api/tickets', { credentials: 'include' })
        if (cancelled) return
        if (!res.ok) {
          await res.json().catch(() => ({}))
          setTickets([])
          setError(null)
          return
        }
        const data = await res.json()
        setTickets(Array.isArray(data) ? data : [])
        setError(null)
      } catch {
        if (!cancelled) {
          setTickets([])
          setError(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchTickets()
    return () => { cancelled = true }
  }, [])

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

  function handleCheckoutClick() {
    setCheckoutOpen(true)
    setOrderConfirmed(false)
  }

  function handleConfirmOrder() {
    setOrderConfirmed(true)
  }

  function formatVisitDateDisplay(iso) {
    if (!iso) return '—'
    const d = new Date(`${iso}T12:00:00`)
    if (Number.isNaN(d.getTime())) return iso
    return d.toLocaleDateString(undefined, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="font-heading text-3xl font-bold text-foreground mb-2">Tickets</h1>
      <p className="text-muted-foreground mb-8">
        Choose the admission option that fits your visit. Click a ticket to learn more.
      </p>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {displayTickets.map((t) => {
          const inCart = cartQtyFor(t.ticket_id)
          const CardTop = t.isStatic ? (
            <div className="block flex-1 p-5 pb-4 cursor-default">
              <div className="flex items-start gap-3">
                <div
                  className="w-12 h-12 rounded-full bg-primary/15 flex items-center justify-center shrink-0 group-hover:bg-primary/25 transition-colors"
                  aria-hidden
                >
                  <Ticket className="w-6 h-6 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-heading text-lg font-semibold text-foreground truncate">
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
            </div>
          ) : (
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
          )

          return (
            <li key={t.ticket_id}>
              <div className="flex h-full flex-col bg-card border border-border rounded-lg hover:border-primary/50 hover:shadow-md transition-all group relative">
                {inCart > 0 && (
                  <span
                    className="absolute right-3 top-3 z-10 inline-flex min-w-[1.5rem] h-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground tabular-nums shadow-sm"
                    aria-label={`${inCart} in cart`}
                  >
                    {inCart}
                  </span>
                )}
                {CardTop}
                <div className="flex flex-col gap-3 border-t border-border px-5 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-medium text-muted-foreground">Quantity</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-border bg-background text-foreground hover:bg-muted disabled:opacity-40"
                        onClick={() => setCartQty(t.ticket_id, inCart - 1)}
                        disabled={inCart <= 0}
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        className="h-8 w-10 rounded-sm border border-border bg-background text-center text-sm tabular-nums text-foreground"
                        value={inCart}
                        onChange={(e) => {
                          const v = e.target.value.replace(/\D/g, '')
                          if (v === '') {
                            setCartQty(t.ticket_id, 0)
                            return
                          }
                          setCartQty(t.ticket_id, Number(v))
                        }}
                        aria-label={`Quantity for ${t.age_group}`}
                      />
                      <button
                        type="button"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-border bg-background text-foreground hover:bg-muted disabled:opacity-40"
                        onClick={() => setCartQty(t.ticket_id, inCart + 1)}
                        disabled={inCart >= MAX_QTY}
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="w-full inline-flex h-9 items-center justify-center rounded-sm border border-border bg-background text-sm font-medium text-foreground hover:bg-muted disabled:opacity-40"
                    onClick={() => addToCart(t.ticket_id)}
                    disabled={inCart >= MAX_QTY}
                  >
                    Add to Cart
                  </button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>

      {hasCartItems && (
        <section className="mt-10 bg-card border border-border rounded-lg p-5 sm:p-6" aria-labelledby="cart-summary-heading">
          <h2 id="cart-summary-heading" className="font-heading text-lg font-semibold text-foreground mb-4">
            Cart
          </h2>
          <ul className="divide-y divide-border">
            {cartLines.map((line) => (
              <li key={String(line.ticketId)} className="flex flex-col gap-3 py-4 first:pt-0 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-medium text-foreground">{line.name}</p>
                  <p className="text-sm text-muted-foreground tabular-nums">
                    Qty {line.quantity} × {line.unitPrice != null ? formatPriceUsd(line.unitPrice) : formatPriceUsd(null)}
                    {line.subtotal != null && (
                      <span className="text-foreground"> · Subtotal {formatPriceUsd(line.subtotal)}</span>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  className="inline-flex h-9 shrink-0 items-center justify-center rounded-sm border border-border bg-background px-3 text-sm font-medium text-foreground hover:bg-muted self-start sm:self-center"
                  onClick={() => removeLine(line.ticketId)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-col gap-4 border-t border-border pt-4">
            <p className="text-base font-semibold text-foreground tabular-nums">
              Total: {cartTotal != null ? formatPriceUsd(cartTotal) : '—'}
            </p>
            <button
              type="button"
              className="inline-flex h-9 w-full sm:w-auto items-center justify-center rounded-sm border border-primary bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              onClick={handleCheckoutClick}
            >
              Checkout
            </button>
          </div>

          {checkoutOpen && (
            <div className="mt-6 border-t border-border pt-6">
              <label htmlFor="visit-date" className="block text-sm font-medium text-foreground mb-2">
                Visit date
              </label>
              <input
                id="visit-date"
                type="date"
                className="h-10 max-w-xs rounded-sm border border-border bg-background px-3 text-sm text-foreground"
                value={visitDate}
                onChange={(e) => {
                  setVisitDate(e.target.value)
                  setOrderConfirmed(false)
                }}
              />
              {visitDate && (
                <div className="mt-4">
                  <button
                    type="button"
                    className="inline-flex h-9 items-center justify-center rounded-sm border border-primary bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                    onClick={handleConfirmOrder}
                  >
                    Confirm Order
                  </button>
                </div>
              )}
            </div>
          )}

          {orderConfirmed && visitDate && (
            <div className="mt-6 rounded-lg border border-border bg-muted/30 p-4 sm:p-5" role="status">
              <p className="font-heading text-base font-semibold text-foreground mb-3">Order confirmed</p>
              <p className="text-sm text-muted-foreground mb-3">
                Visit date: <span className="text-foreground font-medium">{formatVisitDateDisplay(visitDate)}</span>
              </p>
              <ul className="text-sm text-foreground space-y-1 mb-3">
                {cartLines.map((line) => (
                  <li key={String(line.ticketId)}>
                    {line.name} — Qty {line.quantity}
                    {line.subtotal != null && ` · ${formatPriceUsd(line.subtotal)}`}
                  </li>
                ))}
              </ul>
              <p className="text-sm font-semibold text-foreground tabular-nums">
                Total: {cartTotal != null ? formatPriceUsd(cartTotal) : '—'}
              </p>
            </div>
          )}
        </section>
      )}

      <div className="mt-8">
        <Link to="/" className="text-sm font-medium text-primary hover:underline">
          Back to home
        </Link>
      </div>
    </div>
  )
}
