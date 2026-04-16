import { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CalendarDays, ArrowLeft } from 'lucide-react'
import { apiUrl } from '../apiBase'

function Field({ label, value }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-4">
      <dt className="text-sm font-medium text-muted-foreground shrink-0 sm:w-40">{label}</dt>
      <dd className="text-foreground">{value ?? '—'}</dd>
    </div>
  )
}

function formatDateTime(dateStr) {
  if (!dateStr) return null
  try {
    const d = new Date(dateStr)
    return Number.isNaN(d.getTime()) ? dateStr : d.toLocaleString()
  } catch {
    return dateStr
  }
}

function formatAdditionalCost(value) {
  if (value == null || value === '') return null
  const n = Number(value)
  if (Number.isNaN(n)) return String(value)
  return n.toLocaleString(undefined, { style: 'currency', currency: 'USD' })
}

export default function EventDetailPage() {
  const { id: eventId } = useParams()
  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!eventId) return
    let cancelled = false
    async function fetchEvent() {
      try {
        const res = await fetch(apiUrl(`/api/events/${eventId}`), { credentials: 'include' })
        if (cancelled) return
        if (res.status === 404) {
          setError('Event not found')
          setEvent(null)
          return
        }
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          setError(data.error || 'Failed to load event')
          setEvent(null)
          return
        }
        const data = await res.json()
        setEvent(data)
        setError(null)
      } catch {
        if (!cancelled) {
          setError('Unable to reach server.')
          setEvent(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchEvent()
    return () => { cancelled = true }
  }, [eventId])

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 flex justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
        <span className="sr-only">Loading event…</span>
      </div>
    )
  }

  if (error || !event) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-card border border-border rounded-lg p-6 text-center">
          <h2 className="font-heading text-xl font-bold text-foreground mb-2">
            {error || 'Event not found'}
          </h2>
          <Link
            to="/events"
            className="inline-flex items-center gap-2 mt-4 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to events
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <Link
        to="/events"
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to events
      </Link>

      <div className="flex items-center gap-4 mb-6">
        <div
          className="w-16 h-16 rounded-full bg-primary/15 flex items-center justify-center shrink-0"
          aria-hidden
        >
          <CalendarDays className="w-8 h-8 text-primary" />
        </div>
        <div className="min-w-0">
          <h1 className="font-heading text-2xl font-bold text-foreground truncate">{event.name}</h1>
          {event.enclosure_name ? (
            <p className="text-muted-foreground">{event.enclosure_name}</p>
          ) : null}
          <p className="text-muted-foreground">{formatDateTime(event.event_datetime) ?? '—'}</p>
        </div>
      </div>

      {event.description ? (
        <p className="text-muted-foreground mb-6">{event.description}</p>
      ) : null}

      <section className="bg-card border border-border rounded-lg p-6 mb-6">
        <h2 className="font-heading text-lg font-semibold text-foreground mb-4">Event details</h2>
        <dl className="flex flex-col gap-4">
          <Field label="Date & time" value={formatDateTime(event.event_datetime)} />
          <Field
            label="Duration"
            value={event.duration_minutes != null ? `${event.duration_minutes} min` : null}
          />
          <Field label="Enclosure" value={event.enclosure_name} />
          <Field label="Max capacity" value={event.max_capacity != null ? String(event.max_capacity) : null} />
          <Field label="Additional cost" value={formatAdditionalCost(event.additional_cost)} />
        </dl>
      </section>
    </div>
  )
}
