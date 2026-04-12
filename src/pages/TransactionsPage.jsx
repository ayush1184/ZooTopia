import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiUrl } from '../apiBase'
import { useStoredUser } from '../hooks/useStoredUser'
import { Crown, Receipt, ShoppingBag, Ticket, UtensilsCrossed } from 'lucide-react'

function formatDateTime(dateStr) {
  if (!dateStr) return null
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleString()
}

/** Prefer YYYY-MM-DD match to avoid timezone shift (matches Settings membership display). */
function formatDateDisplay(dateStr) {
  if (!dateStr) return '—'
  const match = String(dateStr).match(/(\d{4})-(\d{2})-(\d{2})/)
  if (match) {
    const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  }
  const d = new Date(dateStr)
  if (!isNaN(d.getTime())) {
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  }
  return String(dateStr)
}

function formatMoney(value) {
  if (value == null) return '—'
  const n = Number(value)
  if (Number.isNaN(n)) return String(value)
  return `$${n.toFixed(2)}`
}

function TransactionCard({ t }) {
  const hasGiftShop = Boolean(t.gift_shop_name)
  const hasFoodStand = Boolean(t.food_stand_name)

  return (
    <li>
      <div className="h-full bg-card border border-border rounded-lg p-5">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Receipt className="w-4 h-4" />
              <span>#{t.transaction_id}</span>
              <span className="hidden sm:inline">•</span>
              <span className="truncate">{formatDateTime(t.transaction_time)}</span>
            </div>
            <div className="mt-2 text-foreground font-semibold">Total: {formatMoney(t.total_amount)}</div>
          </div>
          <div className="shrink-0">
            {hasGiftShop ? (
              <ShoppingBag className="w-5 h-5 text-primary" />
            ) : hasFoodStand ? (
              <UtensilsCrossed className="w-5 h-5 text-primary" />
            ) : null}
          </div>
        </div>

        {(hasGiftShop || hasFoodStand) && (
          <div className="text-xs text-muted-foreground mb-3">
            {hasGiftShop && <div>Gift Shop: {t.gift_shop_name}</div>}
            {hasFoodStand && <div>Food Stand: {t.food_stand_name}</div>}
          </div>
        )}

        <div>
          <p className="text-xs font-semibold text-muted-foreground mb-2">Items</p>
          {t.items && t.items.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {t.items.map((it, idx) => (
                <li key={`${t.transaction_id}-${idx}`} className="text-sm flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate">
                    {it.quantity}x {it.product_name}
                  </span>
                  <span className="shrink-0 text-muted-foreground">{formatMoney(it.product_price)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No items found.</p>
          )}
        </div>
      </div>
    </li>
  )
}

export default function TransactionsPage() {
  const storedUser = useStoredUser()
  const [membership, setMembership] = useState([])
  const [tickets, setTickets] = useState([])
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [membershipError, setMembershipError] = useState(null)
  const [ticketsError, setTicketsError] = useState(null)
  const [retailFilter, setRetailFilter] = useState('all') // all | food_stand | gift_shop

  useEffect(() => {
    let cancelled = false

    async function fetchAll() {
      setLoading(true)
      setError(null)
      setMembershipError(null)
      setTicketsError(null)
      try {
        const [mRes, tRes, txRes] = await Promise.all([
          fetch(apiUrl('/api/membership'), { credentials: 'include' }),
          fetch(apiUrl('/api/my-tickets'), { credentials: 'include' }),
          fetch(apiUrl('/api/transactions'), { credentials: 'include' }),
        ])
        if (cancelled) return

        if (!txRes.ok) {
          const data = await txRes.json().catch(() => ({}))
          setError(data.error || 'Failed to load transactions')
          setMembership([])
          setTickets([])
          setTransactions([])
          return
        }

        const txData = await txRes.json()
        setTransactions(Array.isArray(txData) ? txData : [])

        if (mRes.ok) {
          const mData = await mRes.json()
          setMembership(Array.isArray(mData) ? mData : [])
        } else {
          const data = await mRes.json().catch(() => ({}))
          setMembershipError(data.error || 'Failed to load membership')
          setMembership([])
        }

        if (tRes.ok) {
          const tData = await tRes.json()
          setTickets(Array.isArray(tData) ? tData : [])
        } else {
          const data = await tRes.json().catch(() => ({}))
          setTicketsError(data.error || 'Failed to load tickets')
          setTickets([])
        }
      } catch {
        if (!cancelled) {
          setError('Unable to reach server.')
          setMembership([])
          setTickets([])
          setTransactions([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchAll()
    return () => {
      cancelled = true
    }
  }, [storedUser])

  const filteredRetail = transactions.filter((t) => {
    if (retailFilter === 'all') return true
    if (retailFilter === 'food_stand') return Boolean(t.food_stand_name)
    if (retailFilter === 'gift_shop') return Boolean(t.gift_shop_name)
    return true
  })

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 flex justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
        <span className="sr-only">Loading transactions…</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="bg-card border border-border rounded-lg p-6 text-center">
          <p className="text-muted-foreground mb-4">{error}</p>
          <Link to="/settings" className="text-sm font-medium text-primary hover:underline">
            Back to settings
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-heading text-3xl font-bold text-foreground mb-2">Transactions</h1>
          <p className="text-muted-foreground">Memberships, tickets, and gift shop & food stand purchases.</p>
        </div>
        <Link to="/settings" className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">
          Back to settings
        </Link>
      </div>

      {/* Memberships */}
      <section className="mb-10" aria-labelledby="tx-memberships-heading">
        <div className="flex items-center gap-2 mb-3">
          <Crown className="w-5 h-5 text-primary shrink-0" aria-hidden />
          <h2 id="tx-memberships-heading" className="font-heading text-xl font-semibold text-foreground">
            Memberships
          </h2>
        </div>
        <p className="text-sm text-muted-foreground mb-4">Membership purchases linked to your account.</p>
        {membershipError ? (
          <p className="text-sm text-muted-foreground">{membershipError}</p>
        ) : membership.length === 0 ? (
          <div className="bg-card border border-border rounded-lg p-6 text-sm text-muted-foreground">
            No memberships yet.{' '}
            <Link to="/membership" className="font-medium text-primary hover:underline">
              View membership options
            </Link>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {membership.map((m) => (
              <li key={m.membership_id}>
                <div className="h-full p-5 rounded-lg border border-border bg-card">
                  <p className="font-heading font-semibold text-foreground">{m.membership_tier}</p>
                  <p className="text-sm text-muted-foreground mt-1">Start date: {formatDateDisplay(m.start_date)}</p>
                  <p className="text-sm text-muted-foreground mt-1">Price: {formatMoney(m.price)}</p>
                  {m.benefits?.trim() ? (
                    <p className="text-sm text-foreground/90 mt-2 whitespace-pre-wrap">{m.benefits}</p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Tickets */}
      <section className="mb-10" aria-labelledby="tx-tickets-heading">
        <div className="flex items-center gap-2 mb-3">
          <Ticket className="w-5 h-5 text-primary shrink-0" aria-hidden />
          <h2 id="tx-tickets-heading" className="font-heading text-xl font-semibold text-foreground">
            Tickets
          </h2>
        </div>
        <p className="text-sm text-muted-foreground mb-4">Admission tickets issued to your account.</p>
        {ticketsError ? (
          <p className="text-sm text-muted-foreground">{ticketsError}</p>
        ) : tickets.length === 0 ? (
          <div className="bg-card border border-border rounded-lg p-6 text-sm text-muted-foreground">
            No tickets yet.{' '}
            <Link to="/tickets" className="font-medium text-primary hover:underline">
              Browse tickets
            </Link>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {tickets.map((t) => (
              <li key={t.ticket_id}>
                <div className="h-full p-5 rounded-lg border border-border bg-card">
                  <p className="font-heading font-semibold text-foreground">{t.age}</p>
                  <p className="text-sm text-muted-foreground mt-1">Price: {formatMoney(t.price)}</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Valid:{' '}
                    {t.valid_days != null
                      ? `${t.valid_days} day${Number(t.valid_days) === 1 ? '' : 's'}`
                      : '—'}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Visit date: {formatDateDisplay(t.visit_date)}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Purchased: {formatDateDisplay(t.date_bought)}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Valid through: {formatDateDisplay(t.date_expired)}
                  </p>
                  {t.description?.trim() ? (
                    <p className="text-sm text-foreground/90 mt-2 whitespace-pre-wrap">{t.description}</p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Gift shops & food stands */}
      <section aria-labelledby="tx-retail-heading">
        <div className="flex items-center gap-2 mb-3">
          <ShoppingBag className="w-5 h-5 text-primary shrink-0" aria-hidden />
          <UtensilsCrossed className="w-5 h-5 text-primary shrink-0 -ml-1" aria-hidden />
          <h2 id="tx-retail-heading" className="font-heading text-xl font-semibold text-foreground">
            Gift shops &amp; food stands
          </h2>
        </div>
        <p className="text-sm text-muted-foreground mb-4">Receipts from in-park retail and dining checkout.</p>

        {transactions.length === 0 ? (
          <div className="bg-card border border-border rounded-lg p-6 text-sm text-muted-foreground">
            No gift shop or food stand purchases yet. Visit the{' '}
            <Link to="/giftshops" className="font-medium text-primary hover:underline">
              gift shop
            </Link>{' '}
            or{' '}
            <Link to="/foodstands" className="font-medium text-primary hover:underline">
              food stands
            </Link>
            .
          </div>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <label className="text-sm font-medium text-foreground flex items-center gap-3">
                <span className="text-muted-foreground">Filter</span>
                <select
                  value={retailFilter}
                  onChange={(e) => setRetailFilter(e.target.value)}
                  className="px-3 py-2 rounded-sm border border-border bg-background text-foreground focus:ring-2 focus:ring-ring focus:border-transparent"
                  aria-label="Filter gift shop and food stand transactions"
                >
                  <option value="all">All</option>
                  <option value="gift_shop">Gift shop only</option>
                  <option value="food_stand">Food stand only</option>
                </select>
              </label>
              <div className="text-sm text-muted-foreground">{filteredRetail.length} shown</div>
            </div>

            {filteredRetail.length === 0 ? (
              <div className="bg-card border border-border rounded-lg p-8 text-center text-muted-foreground">
                No transactions found for this filter.
              </div>
            ) : (
              <ul className="grid gap-4 md:grid-cols-2">
                {filteredRetail.map((t) => (
                  <TransactionCard key={t.transaction_id} t={t} />
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </div>
  )
}
