import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Ticket, CalendarDays, Minus, Plus } from 'lucide-react'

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
  /** ticket_id -> quantity (0–MAX_QTY) */
  const [quantities, setQuantities] = useState({})

  const qtyFor = (ticketId) => quantities[ticketId] ?? 0

  function setQty(ticketId, next) {
    const n = Math.max(0, Math.min(MAX_QTY, Math.floor(Number(next))))
    setQuantities((prev) => ({ ...prev, [ticketId]: n }))
  }

  useEffect(() => {
    let cancelled = false
    async function fetchTickets() {
      try {
        const res = await fetch('/api/tickets', { credentials: 'include' })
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
      <p className="text-muted-foreground mb-8">
        Choose the admission option that fits your visit. Click a ticket to learn more.
      </p>

      {tickets.length === 0 ? (
        <div className="bg-card border border-border rounded-lg p-8 text-center text-muted-foreground">
          No tickets are listed yet. Check back soon.
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tickets.map((t) => {
            const q = qtyFor(t.ticket_id)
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
      )}

      <div className="mt-8">
        <Link to="/" className="text-sm font-medium text-primary hover:underline">
          Back to home
        </Link>
      </div>
    </div>
  )
}
