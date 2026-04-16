import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays } from 'lucide-react'
import { apiUrl } from '../apiBase'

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

export default function EventsPage() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function fetchEvents() {
      try {
        const res = await fetch(apiUrl('/api/events'), { credentials: 'include' })
        if (cancelled) return
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          setError(data.error || 'Failed to load events')
          setEvents([])
          return
        }
        const data = await res.json()
        setEvents(Array.isArray(data) ? data : [])
        setError(null)
      } catch {
        if (!cancelled) {
          setError('Unable to reach server.')
          setEvents([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchEvents()
    return () => { cancelled = true }
  }, [])

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 flex justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
        <span className="sr-only">Loading events…</span>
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
      <h1 className="font-heading text-3xl font-bold text-foreground mb-2">Zoo Events</h1>
      <p className="text-muted-foreground mb-8">
        Special programs, feedings, and seasonal happenings. Click an event for details.
      </p>

      {events.length === 0 ? (
        <div className="bg-card border border-border rounded-lg p-8 text-center text-muted-foreground">
          No events are listed yet. Check back soon.
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => (
            <li key={ev.event_id}>
              <Link
                to={`/events/${ev.event_id}`}
                className="block h-full bg-card border border-border rounded-lg p-5 hover:border-primary/50 hover:shadow-md transition-all group"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="w-12 h-12 rounded-full bg-primary/15 flex items-center justify-center shrink-0 group-hover:bg-primary/25 transition-colors"
                    aria-hidden
                  >
                    <CalendarDays className="w-6 h-6 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-heading text-lg font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                      {ev.name}
                    </h2>
                    {ev.description ? (
                      <p className="text-sm text-muted-foreground mt-1 line-clamp-3">{ev.description}</p>
                    ) : null}
                    <p className="text-sm text-muted-foreground mt-2">
                      {formatDateTime(ev.event_datetime) ?? '—'}
                    </p>
                    <p className="mt-1.5 text-xs text-foreground/80">
                      Duration:{' '}
                      <span>{ev.duration_minutes != null ? `${ev.duration_minutes} min` : '—'}</span>
                    </p>
                    <p className="mt-1.5 text-xs text-foreground/80">
                      Max capacity: <span>{ev.max_capacity != null ? ev.max_capacity : '—'}</span>
                    </p>
                    <p className="mt-1.5 text-xs text-foreground/80">
                      Additional cost:{' '}
                      <span>{formatAdditionalCost(ev.additional_cost) ?? '—'}</span>
                    </p>
                  </div>
                </div>
              </Link>
            </li>
          ))}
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
