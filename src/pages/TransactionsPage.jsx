import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiUrl } from '../apiBase'
import { Receipt, ShoppingBag, UtensilsCrossed } from 'lucide-react'

function formatDateTime(dateStr) {
  if (!dateStr) return null
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleString()
}

function formatMoney(value) {
  if (value == null) return '—'
  const n = Number(value)
  if (Number.isNaN(n)) return String(value)
  return `$${n.toFixed(2)}`
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('all') // all | food_stand | gift_shop

  useEffect(() => {
    let cancelled = false

    async function fetchTransactions() {
      try {
        const res = await fetch(apiUrl('/api/transactions'), { credentials: 'include' })
        if (cancelled) return

        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          setError(data.error || 'Failed to load transactions')
          setTransactions([])
          return
        }

        const data = await res.json()
        setTransactions(Array.isArray(data) ? data : [])
        setError(null)
      } catch {
        if (!cancelled) {
          setError('Unable to reach server.')
          setTransactions([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchTransactions()
    return () => {
      cancelled = true
    }
  }, [])

  const filteredTransactions = transactions.filter((t) => {
    if (filter === 'all') return true
    if (filter === 'food_stand') return Boolean(t.food_stand_name)
    if (filter === 'gift_shop') return Boolean(t.gift_shop_name)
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
          <Link
            to="/settings"
            className="text-sm font-medium text-primary hover:underline"
          >
            Back to settings
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-heading text-3xl font-bold text-foreground mb-2">Transactions</h1>
          <p className="text-muted-foreground">Your purchases and checkout history.</p>
        </div>
        <Link
          to="/settings"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          Back to settings
        </Link>
      </div>

      {transactions.length === 0 ? (
        <div className="bg-card border border-border rounded-lg p-8 text-center text-muted-foreground">
          No transactions yet.
        </div>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <label className="text-sm font-medium text-foreground flex items-center gap-3">
              <span className="text-muted-foreground">Filter</span>
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="px-3 py-2 rounded-sm border border-border bg-background text-foreground focus:ring-2 focus:ring-ring focus:border-transparent"
                aria-label="Filter transactions"
              >
                <option value="all">All transactions</option>
                <option value="food_stand">Food stand</option>
                <option value="gift_shop">Gift shop</option>
              </select>
            </label>
            <div className="text-sm text-muted-foreground">{filteredTransactions.length} shown</div>
          </div>

          {filteredTransactions.length === 0 ? (
            <div className="bg-card border border-border rounded-lg p-8 text-center text-muted-foreground">
              No transactions found for this filter.
            </div>
          ) : (
            <ul className="grid gap-4 md:grid-cols-2">
              {filteredTransactions.map((t) => {
                const hasGiftShop = Boolean(t.gift_shop_name)
                const hasFoodStand = Boolean(t.food_stand_name)

                return (
                  <li key={t.transaction_id}>
                    <div className="h-full bg-card border border-border rounded-lg p-5">
                      <div className="flex items-start justify-between gap-4 mb-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Receipt className="w-4 h-4" />
                            <span>#{t.transaction_id}</span>
                            <span className="hidden sm:inline">•</span>
                            <span className="truncate">{formatDateTime(t.transaction_time)}</span>
                          </div>
                          <div className="mt-2 text-foreground font-semibold">
                            Total: {formatMoney(t.total_amount)}
                          </div>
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
                                <span className="shrink-0 text-muted-foreground">
                                  {formatMoney(it.product_price)}
                                </span>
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
              })}
            </ul>
          )}
        </>
      )}
    </div>
  )
}

