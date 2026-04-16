import { useState, useEffect, useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Ticket, ArrowLeft, Minus, Plus } from 'lucide-react'
import { apiUrl } from '../apiBase'
import MemberPriceDisplay from '../components/MemberPriceDisplay'
import { useMembershipDiscounts } from '../hooks/useMembershipDiscounts'
import { useStoredUser } from '../hooks/useStoredUser'
import { loadTicketCart, saveTicketCart } from '../ticketCart'

const MAX_QTY = 99

function Field({ label, value }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-4">
      <dt className="text-sm font-medium text-muted-foreground shrink-0 sm:w-40">{label}</dt>
      <dd className="text-foreground">{value ?? 'ΓÇö'}</dd>
    </div>
  )
}

function formatPriceUsd(value) {
  if (value == null || value === '') return null
  const n = Number(value)
  if (Number.isNaN(n)) return String(value)
  return n.toLocaleString(undefined, { style: 'currency', currency: 'USD' })
}

function todayYmdLocal() {
  const d = new Date()
  const y = d.getFullYear()
  const mo = String(d.getMonth() + 1).padStart(2, '0')
  const da = String(d.getDate()).padStart(2, '0')
  return `${y}-${mo}-${da}`
}

export default function TicketDetailPage() {
  const { id } = useParams()
  const [ticket, setTicket] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const user = useStoredUser()
  const [quantities, setQuantities] = useState({})
  const [checkoutBusy, setCheckoutBusy] = useState(false)
  const [checkoutError, setCheckoutError] = useState(null)
  const [toast, setToast] = useState(null)
  const [visitDate, setVisitDate] = useState(todayYmdLocal)

  const customerId = user?.customer_id != null ? user.customer_id : null
  const memberDiscounts = useMembershipDiscounts(customerId != null)

  useEffect(() => {
    if (customerId == null) {
      setQuantities({})
      return
    }
    setQuantities(loadTicketCart(customerId))
  }, [customerId])

  useEffect(() => {
    if (!id) return
    let cancelled = false
    async function fetchTicket() {
      try {
        const res = await fetch(apiUrl(`/api/tickets/${id}`), { credentials: 'include' })
        if (cancelled) return
        if (res.status === 404) {
          setError('Ticket not found')
          setTicket(null)
          return
        }
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          setError(data.error || 'Failed to load ticket')
          setTicket(null)
          return
        }
        const data = await res.json()
        setTicket(data)
        setError(null)
      } catch {
        if (!cancelled) {
          setError('Unable to reach server.')
          setTicket(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchTicket()
    return () => { cancelled = true }
  }, [id])

  const lineQty = ticket ? (quantities[ticket.ticket_id] ?? 0) : 0
  const canEdit = customerId != null

  const cartLineCount = useMemo(() => {
    let n = 0
    for (const q of Object.values(quantities)) {
      if (q > 0) n += q
    }
    return n
  }, [quantities])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 5500)
    return () => clearTimeout(t)
  }, [toast])

  /** Need prices for all cart lines ΓÇö fetch list for subtotal when cart has multiple types */
  const [priceList, setPriceList] = useState([])

  useEffect(() => {
    if (!ticket || cartLineCount === 0) return
    let cancelled = false
    async function loadPrices() {
      try {
        const res = await fetch(apiUrl('/api/tickets'), { credentials: 'include' })
        if (cancelled || !res.ok) return
        const data = await res.json()
        if (cancelled) return
        setPriceList(Array.isArray(data) ? data : [])
      } catch {
        /* ignore */
      }
    }
    loadPrices()
    return () => { cancelled = true }
  }, [ticket, cartLineCount])

  const priceByTicketId = useMemo(() => {
    const m = new Map()
    for (const t of priceList) {
      m.set(t.ticket_id, t.price != null ? Number(t.price) : 0)
    }
    if (ticket) {
      m.set(ticket.ticket_id, ticket.price != null ? Number(ticket.price) : 0)
    }
    return m
  }, [priceList, ticket])

  const subtotalPreDiscount = useMemo(() => {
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

  const subtotal = useMemo(() => {
    const f = memberDiscounts.tickets || 0
    let s = 0
    for (const [idStr, q] of Object.entries(quantities)) {
      const id = Number(idStr)
      const qty = Math.floor(Number(q))
      if (qty <= 0) continue
      const p = priceByTicketId.get(id) ?? 0
      const pm = f > 0 ? Math.round(p * (1 - f) * 100) / 100 : p
      s += pm * qty
    }
    return Math.round(s * 100) / 100
  }, [quantities, priceByTicketId, memberDiscounts.tickets])

  function setLineQty(ticketTypeId, next) {
    if (customerId == null) return
    const n = Math.max(0, Math.min(MAX_QTY, Math.floor(Number(next))))
    setQuantities((prev) => {
      const merged = { ...prev, [ticketTypeId]: n }
      saveTicketCart(customerId, merged)
      return merged
    })
  }

  async function handleCheckout() {
    if (customerId == null || cartLineCount === 0) return
    setCheckoutError(null)
    setToast(null)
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
      const vd = String(visitDate || '').trim()
      if (!/^\d{4}-\d{2}-\d{2}$/.test(vd) || vd < todayYmdLocal()) {
        setCheckoutError('Choose a valid visit date (today or later).')
        setCheckoutBusy(false)
        return
      }
      const res = await fetch(apiUrl('/api/purchase/tickets'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ items, visit_date: vd }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setCheckoutError(data.error || 'Checkout failed.')
        setCheckoutBusy(false)
        return
      }
      setQuantities({})
      saveTicketCart(customerId, {})
      setToast({ kind: 'success', message: 'Purchase successful. View your tickets in Account settings.' })
    } catch {
      setCheckoutError('Unable to reach server.')
    } finally {
      setCheckoutBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 flex justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
        <span className="sr-only">Loading ticketΓÇª</span>
      </div>
    )
  }

  if (error || !ticket) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-card border border-border rounded-lg p-6 text-center">
          <h2 className="font-heading text-xl font-bold text-foreground mb-2">
            {error || 'Ticket not found'}
          </h2>
          <Link
            to="/tickets"
            className="inline-flex items-center gap-2 mt-4 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to tickets
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <Link
        to="/tickets"
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to tickets
      </Link>

      {customerId == null && (
        <div className="mb-6 rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-foreground">
          <span className="text-muted-foreground">Sign in as a customer to </span>
          <span className="font-medium">add tickets to your cart</span>
          <span className="text-muted-foreground">. </span>
          <Link to="/signin" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </div>
      )}

      {customerId != null &&
        !memberDiscounts.loading &&
        memberDiscounts.tier &&
        memberDiscounts.tickets > 0 && (
          <div
            className="mb-6 rounded-lg border border-primary/25 bg-primary/5 px-4 py-3 text-sm text-foreground"
            role="status"
          >
            <span className="font-medium capitalize">{memberDiscounts.tier}</span> membership:{' '}
            <span className="text-muted-foreground">
              {Math.round(memberDiscounts.tickets * 100)}% off ticket prices at checkout.
            </span>
          </div>
        )}

      {checkoutError && (
        <p className="mb-4 px-3 py-2 rounded-sm bg-red-50 text-red-700 text-sm" role="alert">
          {checkoutError}
        </p>
      )}

      <div className="flex items-center gap-4 mb-6">
        <div
          className="w-16 h-16 rounded-full bg-primary/15 flex items-center justify-center shrink-0"
          aria-hidden
        >
          <Ticket className="w-8 h-8 text-primary" />
        </div>
        <div className="min-w-0">
          <h1 className="font-heading text-2xl font-bold text-foreground truncate">{ticket.age_group}</h1>
          <p className="text-muted-foreground">
            <MemberPriceDisplay
              amount={ticket.price}
              discountFraction={memberDiscounts.tickets}
              format={formatPriceUsd}
            />
          </p>
        </div>
      </div>

      <section className="bg-card border border-border rounded-lg p-6 mb-6">
        <h2 className="font-heading text-lg font-semibold text-foreground mb-4">About</h2>
        <dl className="flex flex-col gap-4">
          <Field label="Age group" value={ticket.age_group} />
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-4">
            <dt className="text-sm font-medium text-muted-foreground shrink-0 sm:w-40">Price</dt>
            <dd className="text-foreground">
              <MemberPriceDisplay
                amount={ticket.price}
                discountFraction={memberDiscounts.tickets}
                format={formatPriceUsd}
              />
            </dd>
          </div>
          <Field
            label="Valid days"
            value={
              ticket.valid_days != null
                ? `${ticket.valid_days} day${ticket.valid_days === 1 ? '' : 's'}`
                : null
            }
          />
          <Field
            label="Description"
            value={ticket.description?.trim() ? ticket.description : null}
          />
        </dl>
      </section>

      <section className="bg-card border border-border rounded-lg p-6 mb-6">
        <h2 className="font-heading text-lg font-semibold text-foreground mb-4">Quantity</h2>
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-muted-foreground">Tickets in cart for this option</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-border bg-background text-foreground hover:bg-muted disabled:opacity-40"
              onClick={() => setLineQty(ticket.ticket_id, lineQty - 1)}
              disabled={!canEdit || lineQty <= 0}
              aria-label="Decrease quantity"
            >
              <Minus className="w-4 h-4" />
            </button>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              className="h-9 w-12 rounded-sm border border-border bg-background text-center text-sm tabular-nums text-foreground disabled:opacity-50"
              value={lineQty}
              readOnly={!canEdit}
              onChange={(e) => {
                if (!canEdit) return
                const v = e.target.value.replace(/\D/g, '')
                if (v === '') {
                  setLineQty(ticket.ticket_id, 0)
                  return
                }
                setLineQty(ticket.ticket_id, Number(v))
              }}
              aria-label={`Quantity for ${ticket.age_group}`}
            />
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-border bg-background text-foreground hover:bg-muted disabled:opacity-40"
              onClick={() => setLineQty(ticket.ticket_id, lineQty + 1)}
              disabled={!canEdit || lineQty >= MAX_QTY}
              aria-label="Increase quantity"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {canEdit && cartLineCount > 0 && (
        <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Cart</p>
            <p className="font-heading text-lg font-semibold text-foreground tabular-nums">
              {cartLineCount} ticket{cartLineCount === 1 ? '' : 's'} ┬╖{' '}
              {memberDiscounts.tickets > 0 &&
              subtotalPreDiscount > subtotal &&
              cartLineCount > 0 ? (
                <>
                  <span className="line-through text-muted-foreground font-normal mr-2">
                    {formatPriceUsd(subtotalPreDiscount)}
                  </span>
                  <span className="text-primary">{formatPriceUsd(subtotal)}</span>
                </>
              ) : (
                formatPriceUsd(subtotal)
              )}
            </p>
            {cartLineCount > lineQty && (
              <p className="mt-1 text-xs text-muted-foreground">
                Includes other ticket types from{' '}
                <Link to="/tickets" className="text-primary font-medium hover:underline">
                  the tickets page
                </Link>
                .
              </p>
            )}
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
              <label htmlFor="ticket-detail-visit-date" className="text-sm font-medium text-foreground shrink-0">
                Visit date
              </label>
              <input
                id="ticket-detail-visit-date"
                type="date"
                min={todayYmdLocal()}
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                className="max-w-[12rem] rounded-sm border border-border bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-ring focus:border-transparent"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={handleCheckout}
            disabled={checkoutBusy}
            className="font-heading text-sm font-semibold tracking-wider px-6 py-3 rounded-sm bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50 self-start sm:self-center"
          >
            {checkoutBusy ? 'ProcessingΓÇª' : 'Check out'}
          </button>
        </div>
      )}

      {toast && toast.kind === 'success' && (
        <div
          className="fixed bottom-6 left-1/2 z-[100] w-[min(24rem,calc(100%-2rem))] -translate-x-1/2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-950 shadow-lg animate-fade-in"
          role="status"
          aria-live="polite"
        >
          <p>
            Purchase successful. View your tickets in{' '}
            <Link to="/settings" className="font-semibold underline text-emerald-900">
              Account settings
            </Link>
            .
          </p>
        </div>
      )}
    </div>
  )
}
