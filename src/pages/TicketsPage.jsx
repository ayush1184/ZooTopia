import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Ticket, CalendarDays, Minus, Plus } from 'lucide-react'

const MAX_QTY = 99
const TAX_RATE = 0.0825

/** Only ticket types shown on this page (not loaded from API). */
const DISPLAY_TICKETS = [
  {
    ticket_id: 'static-adult',
    age_group: 'Adult ticket',
    price: 29.99,
    valid_days: 1,
    description: 'General admission for ages 13–64.',
  },
  {
    ticket_id: 'static-child',
    age_group: 'Child ticket',
    price: 19.99,
    valid_days: 1,
    description: 'General admission for ages 3–12.',
  },
  {
    ticket_id: 'static-senior',
    age_group: 'Senior ticket',
    price: 24.99,
    valid_days: 1,
    description: 'General admission for ages 65+.',
  },
]

function formatPriceUsd(value) {
  if (value == null || value === '') return '—'
  const n = Number(value)
  if (Number.isNaN(n)) return String(value)
  return `$${n.toFixed(2)}`
}

export default function TicketsPage() {
  const [loading, setLoading] = useState(true)
  const [cart, setCart] = useState({})
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [visitDate, setVisitDate] = useState('')
  const [orderConfirmed, setOrderConfirmed] = useState(false)

  const qtyFor = (ticketId) => cart[ticketId] ?? 0

  function setQty(ticketId, next) {
    const n = Math.max(0, Math.min(MAX_QTY, Math.floor(Number(next))))
    setCart((prev) => {
      if (n <= 0) {
        const { [ticketId]: _, ...rest } = prev
        return rest
      }
      return { ...prev, [ticketId]: n }
    })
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

  const ticketById = useMemo(() => {
    const m = new Map()
    for (const t of DISPLAY_TICKETS) m.set(t.ticket_id, t)
    return m
  }, [])

  const cartLines = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([ticketId, quantity]) => {
        const t = ticketById.get(ticketId)
        const name = t?.age_group ?? `Ticket ${ticketId}`
        const priceNum = t != null && t.price != null && t.price !== '' ? Number(t.price) : NaN
        const unitPrice = Number.isNaN(priceNum) ? null : priceNum
        const subtotal = unitPrice != null ? unitPrice * quantity : null
        return { ticketId, name, quantity, unitPrice, subtotal }
      })
  }, [cart, ticketById])

  const cartSubtotal = useMemo(() => {
    return cartLines.reduce((sum, line) => sum + (line.subtotal ?? 0), 0)
  }, [cartLines])

  const taxAmount = useMemo(
    () => Number((cartSubtotal * TAX_RATE).toFixed(2)),
    [cartSubtotal],
  )

  const totalWithTax = useMemo(
    () => Number((cartSubtotal + taxAmount).toFixed(2)),
    [cartSubtotal, taxAmount],
  )

  const hasCartItems = cartLines.length > 0

  useEffect(() => {
    if (!hasCartItems) {
      setCheckoutOpen(false)
      setVisitDate('')
    }
  }, [hasCartItems])

  /** Warm API; display never depends on result — avoids blocking static tickets. */
  useEffect(() => {
    let cancelled = false
    async function pingTickets() {
      try {
        await fetch('/api/tickets', { credentials: 'include' })
      } catch {
        /* ignore — page works offline with static options */
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    pingTickets()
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

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="font-heading text-3xl font-bold text-foreground mb-2">Tickets</h1>
      <p className="text-muted-foreground mb-8">
        Choose the admission option that fits your visit.
      </p>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {DISPLAY_TICKETS.map((t) => {
          const q = qtyFor(t.ticket_id)
          return (
            <li key={t.ticket_id} className="relative">
              <div className="flex h-full flex-col bg-card border border-border rounded-lg hover:border-primary/50 hover:shadow-md transition-all group">
                {q > 0 && (
                  <span
                    className="absolute right-3 top-3 z-10 inline-flex min-w-[1.5rem] h-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground tabular-nums shadow-sm"
                    aria-label={`${q} in cart`}
                  >
                    {q}
                  </span>
                )}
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
                <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-3">
                  <span className="text-xs font-medium text-muted-foreground">Quantity</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-border bg-background text-foreground hover:bg-muted disabled:opacity-40"
                      onClick={() => setQty(t.ticket_id, q - 1)}
                      disabled={q <= 0}
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      className="h-8 w-10 rounded-sm border border-border bg-background text-center text-sm tabular-nums text-foreground"
                      value={q}
                      onChange={(e) => {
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
                      disabled={q >= MAX_QTY}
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

      {hasCartItems && (
        <>
          <div className="mt-10 space-y-2">
            {cartLines.map((line) => (
              <div key={line.ticketId} className="flex justify-between text-sm">
                <span>
                  {line.name} x {line.quantity}
                </span>
                <span className="tabular-nums">
                  {line.subtotal != null ? `$${line.subtotal.toFixed(2)}` : '—'}
                </span>
              </div>
            ))}
          </div>
          <div className="border-t border-border mt-2 pt-2 flex flex-col gap-2 text-sm">
            <div className="flex justify-between tabular-nums">
              <span className="text-muted-foreground">Subtotal</span>
              <span>${cartSubtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between tabular-nums">
              <span className="text-muted-foreground">Tax (8.25%)</span>
              <span>${taxAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-semibold tabular-nums pt-1 border-t border-border">
              <span>Total (with tax)</span>
              <span>${totalWithTax.toFixed(2)}</span>
            </div>
          </div>
          <button
            type="button"
            className="mt-3 inline-flex h-9 items-center justify-center rounded-sm border border-primary bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            onClick={handleCheckoutClick}
          >
            Checkout
          </button>
          {checkoutOpen && (
            <div className="mt-6 border-t border-border pt-6">
              <label htmlFor="visit-date" className="block text-sm font-medium text-foreground mb-2">
                Visit Date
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
              {orderConfirmed && visitDate && (
                <div className="mt-6 rounded-lg border border-border bg-muted/30 p-4 sm:p-5" role="status">
                  <p className="font-heading text-base font-semibold text-foreground mb-3">Order confirmed</p>
                  <p className="text-sm text-muted-foreground mb-3">
                    Visit date: <span className="text-foreground font-medium">{formatVisitDateDisplay(visitDate)}</span>
                  </p>
                  <ul className="text-sm text-foreground space-y-1 mb-3">
                    {cartLines.map((line) => (
                      <li key={String(line.ticketId)}>
                        {line.name} - Qty {line.quantity}
                        {line.subtotal != null && ` • $${line.subtotal.toFixed(2)}`}
                      </li>
                    ))}
                  </ul>
                  <div className="text-sm text-foreground space-y-1 tabular-nums border-t border-border pt-3">
                    <p className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span>${cartSubtotal.toFixed(2)}</span>
                    </p>
                    <p className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Tax (8.25%)</span>
                      <span>${taxAmount.toFixed(2)}</span>
                    </p>
                    <p className="flex justify-between gap-4 font-semibold pt-1">
                      <span>Total (with tax)</span>
                      <span>${totalWithTax.toFixed(2)}</span>
                    </p>
                  </div>
                </div>
              )}

              {visitDate && !orderConfirmed && (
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
        </>
      )}

      <div className="mt-8">
        <Link to="/" className="text-sm font-medium text-primary hover:underline">
          Back to home
        </Link>
      </div>
    </div>
  )
}
