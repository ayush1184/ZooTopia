import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Ticket, CalendarDays, Minus, Plus } from 'lucide-react'
import { apiUrl } from '../apiBase'
import MemberPriceDisplay from '../components/MemberPriceDisplay'
import { useMembershipDiscounts } from '../hooks/useMembershipDiscounts'
import { useStoredUser } from '../hooks/useStoredUser'
import { loadTicketCart, saveTicketCart } from '../ticketCart'

const MAX_QTY = 99

/**
 * Shown only when /api/tickets fails (network or 5xx). Successful responses use the database list as-is.
 * IDs here align with default rows in mysql-init after a fresh DB init.
 */
const FALLBACK_TICKETS = [
  {
    ticket_id: 1,
    age_group: 'Adult ticket',
    price: 29.99,
    valid_days: 1,
    description: 'General admission for ages 13ΓÇô64.',
  },
  {
    ticket_id: 2,
    age_group: 'Child ticket',
    price: 19.99,
    valid_days: 1,
    description: 'General admission for ages 3ΓÇô12.',
  },
  {
    ticket_id: 3,
    age_group: 'Senior ticket',
    price: 24.99,
    valid_days: 1,
    description: 'General admission for ages 65+.',
  },
]

function formatPriceUsd(value) {
  if (value == null || value === '') return 'ΓÇö'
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

function buildCartLines(cart, ticketById, ticketDiscountFraction = 0) {
  const disc = Number(ticketDiscountFraction) || 0
  return Object.entries(cart)
    .filter(([, qty]) => qty > 0)
    .map(([ticketId, quantity]) => {
      const t = ticketById.get(ticketId) ?? ticketById.get(Number(ticketId))
      const id = t?.ticket_id ?? ticketId
      const name = t?.age_group ?? `Ticket ${ticketId}`
      const priceNum = t != null && t.price != null && t.price !== '' ? Number(t.price) : NaN
      const unit = Number.isNaN(priceNum) ? null : priceNum
      const unitMember =
        unit != null && disc > 0 ? Math.round(unit * (1 - disc) * 100) / 100 : unit
      const subtotal = unitMember != null ? unitMember * quantity : null
      return { ticketId: id, name, quantity, unitPrice: unit, unitMemberPrice: unitMember, subtotal }
    })
}

function cartTotalFromLines(lines) {
  let sum = 0
  let hasUnknown = false
  for (const line of lines) {
    if (line.subtotal == null) hasUnknown = true
    else sum += line.subtotal
  }
  if (lines.length === 0) return null
  if (hasUnknown) return null
  return sum
}

function purchaseItemsFromQuantities(quantities) {
  const items = []
  for (const [k, q] of Object.entries(quantities)) {
    const qty = Math.floor(Number(q))
    if (qty <= 0) continue
    if (String(k).startsWith('static-')) continue
    const id = Number(k)
    if (Number.isFinite(id) && id > 0) items.push({ ticket_type_id: id, quantity: qty })
  }
  return items
}

function stripNumericQuantities(prev) {
  const next = { ...prev }
  for (const k of Object.keys(next)) {
    if (String(k).startsWith('static-')) continue
    const id = Number(k)
    if (Number.isFinite(id) && id > 0) delete next[k]
  }
  return next
}

export default function TicketsPage() {
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState(null)
  const user = useStoredUser()
  /** Cart: ticket_id -> quantity in checkout (persisted for customers) */
  const [quantities, setQuantities] = useState({})
  /** Draft counter only (+/ΓêÆ); committed to cart via ΓÇ£Add to CartΓÇ¥ */
  const [draftQuantities, setDraftQuantities] = useState({})
  const [checkoutBusy, setCheckoutBusy] = useState(false)
  /** After ΓÇ£Add to CartΓÇ¥, scroll cart into view */
  const [cartPanelOpen, setCartPanelOpen] = useState(false)
  const cartSectionRef = useRef(null)
  /** Bottom toast after checkout: success | error */
  const [toast, setToast] = useState(null)
  /** First day of visit for tickets issued at checkout (YYYY-MM-DD) */
  const [visitDate, setVisitDate] = useState(todayYmdLocal)

  const customerId = user?.customer_id != null ? user.customer_id : null
  const canCart = customerId != null
  const memberDiscounts = useMembershipDiscounts(canCart)

  useEffect(() => {
    if (customerId == null) {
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
          setFetchError(data.error || 'Failed to load tickets')
          setTickets([])
          return
        }
        const data = await res.json()
        setTickets(Array.isArray(data) ? data : [])
        setFetchError(null)
      } catch {
        if (!cancelled) {
          setFetchError('Unable to reach server.')
          setTickets([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchTickets()
    return () => { cancelled = true }
  }, [])

  const displayTickets = useMemo(() => {
    if (fetchError) return FALLBACK_TICKETS
    return tickets
  }, [fetchError, tickets])

  const ticketById = useMemo(() => {
    const m = new Map()
    for (const t of displayTickets) m.set(String(t.ticket_id), t)
    return m
  }, [displayTickets])

  const cartLines = useMemo(
    () => buildCartLines(quantities, ticketById, memberDiscounts.tickets),
    [quantities, ticketById, memberDiscounts.tickets],
  )

  const cartTotal = useMemo(() => cartTotalFromLines(cartLines), [cartLines])

  const cartPreDiscountTotal = useMemo(() => {
    let sum = 0
    let hasUnknown = false
    for (const line of cartLines) {
      if (line.unitPrice == null) hasUnknown = true
      else sum += line.unitPrice * line.quantity
    }
    if (cartLines.length === 0) return null
    if (hasUnknown) return null
    return Math.round(sum * 100) / 100
  }, [cartLines])

  const hasCartItems = cartLines.length > 0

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

  useEffect(() => {
    if (!hasCartItems) setCartPanelOpen(false)
  }, [hasCartItems])

  useEffect(() => {
    if (cartPanelOpen && hasCartItems && cartSectionRef.current) {
      cartSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }, [cartPanelOpen, hasCartItems])

  const cartQtyFor = (ticketId) => {
    const k = String(ticketId)
    return quantities[k] ?? quantities[ticketId] ?? 0
  }

  const draftQtyFor = (ticketId) => {
    const k = String(ticketId)
    return draftQuantities[k] ?? draftQuantities[ticketId] ?? 0
  }

  const persistCart = useCallback(
    (next) => {
      if (customerId != null) saveTicketCart(customerId, next)
    },
    [customerId],
  )

  function setDraftQty(ticketId, next) {
    if (customerId == null) return
    const key = String(ticketId)
    const n = Math.max(0, Math.min(MAX_QTY, Math.floor(Number(next))))
    setDraftQuantities((prev) => {
      const merged = { ...prev }
      if (n <= 0) delete merged[key]
      else merged[key] = n
      return merged
    })
  }

  function commitDraftToCart(ticketId) {
    if (customerId == null) return
    const key = String(ticketId)
    const draft = draftQtyFor(ticketId)
    if (draft <= 0) return
    setQuantities((prev) => {
      const cur = prev[key] ?? prev[ticketId] ?? 0
      const nextQty = Math.min(MAX_QTY, cur + draft)
      const merged = { ...prev, [key]: nextQty }
      persistCart(merged)
      return merged
    })
    setDraftQuantities((prev) => {
      const merged = { ...prev }
      delete merged[key]
      return merged
    })
    setCartPanelOpen(true)
  }

  function removeLine(ticketId) {
    if (customerId == null) return
    const key = String(ticketId)
    setQuantities((prev) => {
      const merged = { ...prev }
      delete merged[key]
      persistCart(merged)
      return merged
    })
  }

  async function handleCheckout() {
    const lines = buildCartLines(quantities, ticketById)
    const total = cartTotalFromLines(lines)
    const items = purchaseItemsFromQuantities(quantities)

    if (items.length > 0) {
      if (customerId == null) {
        setToast({ kind: 'error', message: 'Sign in as a customer to purchase these tickets online.' })
        return
      }
      const vd = String(visitDate || '').trim()
      if (!/^\d{4}-\d{2}-\d{2}$/.test(vd) || vd < todayYmdLocal()) {
        setToast({ kind: 'error', message: 'Choose a valid visit date (today or later).' })
        return
      }
      setCheckoutBusy(true)
      try {
        const res = await fetch(apiUrl('/api/purchase/tickets'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ items, visit_date: vd }),
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) {
          setToast({ kind: 'error', message: data.error || 'Checkout failed.' })
          return
        }
        setQuantities((prev) => {
          const next = stripNumericQuantities(prev)
          persistCart(next)
          return next
        })
        setToast({
          kind: 'success',
          message: 'Purchase complete. View your tickets!',
          linkSettings: true,
        })
      } catch {
        setToast({ kind: 'error', message: 'Unable to reach server.' })
      } finally {
        setCheckoutBusy(false)
      }
      return
    }

    // Static-only cart: planning confirmation (no API tickets)
    setQuantities((prev) => {
      persistCart({})
      return {}
    })
    setToast({
      kind: 'success',
      message:
        total != null
          ? `Order recorded (${lines.length} line${lines.length === 1 ? '' : 's'}, ${formatPriceUsd(total)}). Default admission options can be completed at the gate.`
          : 'Order recorded. Default admission options can be completed at the gate.',
    })
  }

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 flex justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
        <span className="sr-only">Loading ticketsΓÇª</span>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="font-heading text-3xl font-bold text-foreground mb-2">Tickets</h1>
      <p className="text-muted-foreground mb-8">
        Choose the admission option that fits your visit. Click a ticket to learn more.
      </p>

      {fetchError && (
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950" role="alert">
          {fetchError}
          <span className="text-muted-foreground"> ΓÇö Showing default admission options below.</span>
        </div>
      )}

      {customerId == null && (
        <div className="mb-6 rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-foreground">
          <span className="text-muted-foreground">Sign in as a customer to </span>
          <span className="font-medium">save your cart</span>
          <span className="text-muted-foreground"> and purchase database-listed tickets online. </span>
          <Link to="/signin" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </div>
      )}

      {canCart && !memberDiscounts.loading && memberDiscounts.tier && memberDiscounts.tickets > 0 && (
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

      {displayTickets.length === 0 ? (
        <div className="bg-card border border-border rounded-lg p-8 text-center text-muted-foreground">
          No tickets are listed yet. Check back soon.
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {displayTickets.map((t) => {
            const inCart = cartQtyFor(t.ticket_id)
            const draft = draftQtyFor(t.ticket_id)

            return (
              <li key={String(t.ticket_id)}>
                <div className="flex h-full flex-col bg-card border border-border rounded-lg hover:border-primary/50 hover:shadow-md transition-all group relative">
                  {inCart > 0 && (
                    <span
                      className="absolute right-3 top-3 z-10 inline-flex min-w-[1.5rem] h-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground tabular-nums shadow-sm"
                      aria-label={`${inCart} in cart`}
                    >
                      {inCart}
                    </span>
                  )}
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
                        <p className="text-sm text-muted-foreground">
                          <MemberPriceDisplay
                            amount={t.price}
                            discountFraction={memberDiscounts.tickets}
                            format={formatPriceUsd}
                          />
                        </p>
                        <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {t.valid_days != null ? `${t.valid_days} day${t.valid_days === 1 ? '' : 's'}` : 'ΓÇö'}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-foreground/80 line-clamp-3">
                          {t.description?.trim() ? t.description : 'ΓÇö'}
                        </p>
                      </div>
                    </div>
                  </Link>
                  <div className="flex flex-col gap-3 border-t border-border px-5 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-medium text-muted-foreground">Quantity</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-border bg-background text-foreground hover:bg-muted disabled:opacity-40"
                          onClick={() => setDraftQty(t.ticket_id, draft - 1)}
                          disabled={!canCart || draft <= 0}
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          className="h-8 w-10 rounded-sm border border-border bg-background text-center text-sm tabular-nums text-foreground disabled:opacity-50"
                          value={draft}
                          readOnly={!canCart}
                          onChange={(e) => {
                            if (!canCart) return
                            const v = e.target.value.replace(/\D/g, '')
                            if (v === '') {
                              setDraftQty(t.ticket_id, 0)
                              return
                            }
                            setDraftQty(t.ticket_id, Number(v))
                          }}
                          aria-label={`Quantity to add for ${t.age_group}`}
                        />
                        <button
                          type="button"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-border bg-background text-foreground hover:bg-muted disabled:opacity-40"
                          onClick={() => setDraftQty(t.ticket_id, draft + 1)}
                          disabled={!canCart || draft >= MAX_QTY}
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="w-full inline-flex h-9 items-center justify-center rounded-sm border border-border bg-background text-sm font-medium text-foreground hover:bg-muted disabled:opacity-40"
                      onClick={() => commitDraftToCart(t.ticket_id)}
                      disabled={!canCart || draft <= 0}
                    >
                      Add to Cart
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {hasCartItems && (
        <section
          ref={cartSectionRef}
          id="ticket-cart"
          className="mt-10 bg-card border border-border rounded-lg p-5 sm:p-6 scroll-mt-6"
          aria-labelledby="cart-summary-heading"
        >
          <h2 id="cart-summary-heading" className="font-heading text-lg font-semibold text-foreground mb-4">
            Cart
          </h2>

          {hasCartItems && (
            <>
              <ul className="divide-y divide-border">
                {cartLines.map((line) => (
                  <li key={String(line.ticketId)} className="flex flex-col gap-3 py-4 first:pt-0 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="font-medium text-foreground">{line.name}</p>
                      <p className="text-sm text-muted-foreground tabular-nums">
                        Qty {line.quantity} ├ù{' '}
                        {line.unitPrice != null ? (
                          <MemberPriceDisplay
                            amount={line.unitPrice}
                            discountFraction={memberDiscounts.tickets}
                            format={formatPriceUsd}
                          />
                        ) : (
                          formatPriceUsd(null)
                        )}
                        {line.subtotal != null && (
                          <span className="text-foreground"> ┬╖ Subtotal {formatPriceUsd(line.subtotal)}</span>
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
                  Total:{' '}
                  {memberDiscounts.tickets > 0 &&
                  cartPreDiscountTotal != null &&
                  cartTotal != null &&
                  cartPreDiscountTotal > cartTotal ? (
                    <>
                      <span className="line-through text-muted-foreground font-normal mr-2">
                        {formatPriceUsd(cartPreDiscountTotal)}
                      </span>
                      <span className="text-primary">{formatPriceUsd(cartTotal)}</span>
                    </>
                  ) : cartTotal != null ? (
                    formatPriceUsd(cartTotal)
                  ) : (
                    'ΓÇö'
                  )}
                </p>
                <p className="text-sm text-muted-foreground">
                  {cartLineCount} ticket{cartLineCount === 1 ? '' : 's'} in cart
                  {customerId != null && purchaseItemsFromQuantities(quantities).length > 0 && (
                    <span> ΓÇö database tickets are issued when you check out.</span>
                  )}
                </p>
                {customerId != null && purchaseItemsFromQuantities(quantities).length > 0 && (
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                    <label htmlFor="ticket-visit-date" className="text-sm font-medium text-foreground shrink-0">
                      Visit date
                    </label>
                    <input
                      id="ticket-visit-date"
                      type="date"
                      min={todayYmdLocal()}
                      value={visitDate}
                      onChange={(e) => setVisitDate(e.target.value)}
                      className="max-w-[12rem] rounded-sm border border-border bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-ring focus:border-transparent"
                    />
                  </div>
                )}
                <button
                  type="button"
                  className="inline-flex h-9 w-full sm:w-auto items-center justify-center rounded-sm border border-primary bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                  onClick={handleCheckout}
                  disabled={checkoutBusy}
                >
                  {checkoutBusy ? 'ProcessingΓÇª' : 'Checkout'}
                </button>
              </div>
            </>
          )}
        </section>
      )}

      <div className="mt-8">
        <Link to="/" className="text-sm font-medium text-primary hover:underline">
          Back to home
        </Link>
      </div>

      {toast && (
        <div
          className={`fixed bottom-6 left-1/2 z-[100] w-[min(24rem,calc(100%-2rem))] -translate-x-1/2 rounded-lg border px-4 py-3 text-sm shadow-lg animate-fade-in ${
            toast.kind === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
              : 'border-red-200 bg-red-50 text-red-950'
          }`}
          role="status"
          aria-live="polite"
        >
          {toast.kind === 'success' && toast.linkSettings ? (
            <p>
              Purchase complete. View {' '}
              <Link to="/settings-tickets" className="font-semibold underline text-emerald-900">
                your tickets!
              </Link>
              .
            </p>
          ) : (
            <p>{toast.message}</p>
          )}
        </div>
      )}
    </div>
  )
}
