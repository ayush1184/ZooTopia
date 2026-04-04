import { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Ticket, ArrowLeft } from 'lucide-react'

function Field({ label, value }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-4">
      <dt className="text-sm font-medium text-muted-foreground shrink-0 sm:w-40">{label}</dt>
      <dd className="text-foreground">{value ?? '—'}</dd>
    </div>
  )
}

function formatPriceUsd(value) {
  if (value == null || value === '') return null
  const n = Number(value)
  if (Number.isNaN(n)) return String(value)
  return n.toLocaleString(undefined, { style: 'currency', currency: 'USD' })
}

export default function TicketDetailPage() {
  const { id } = useParams()
  const [ticket, setTicket] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!id) return
    let cancelled = false
    async function fetchTicket() {
      try {
        const res = await fetch(`/api/tickets/${id}`, { credentials: 'include' })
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

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 flex justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
        <span className="sr-only">Loading ticket…</span>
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

      <div className="flex items-center gap-4 mb-6">
        <div
          className="w-16 h-16 rounded-full bg-primary/15 flex items-center justify-center shrink-0"
          aria-hidden
        >
          <Ticket className="w-8 h-8 text-primary" />
        </div>
        <div className="min-w-0">
          <h1 className="font-heading text-2xl font-bold text-foreground truncate">{ticket.age_group}</h1>
          <p className="text-muted-foreground">{formatPriceUsd(ticket.price)}</p>
        </div>
      </div>

      <section className="bg-card border border-border rounded-lg p-6 mb-6">
        <h2 className="font-heading text-lg font-semibold text-foreground mb-4">About</h2>
        <dl className="flex flex-col gap-4">
          <Field label="Age group" value={ticket.age_group} />
          <Field label="Price" value={formatPriceUsd(ticket.price)} />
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
    </div>
  )
}
