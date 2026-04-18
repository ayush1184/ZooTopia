import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { apiUrl } from '../apiBase'
import { USER_STORAGE_KEY } from '../ticketCart'
import { Castle, MapPin, PawPrint, CalendarDays, ArrowLeft } from 'lucide-react'

function formatDateTime(dateStr) {
  if (!dateStr) return null
  try {
    const d = new Date(dateStr)
    return Number.isNaN(d.getTime()) ? dateStr : d.toLocaleString()
  } catch {
    return dateStr
  }
}

function Field({ label, value }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-4">
      <dt className="text-sm font-medium text-muted-foreground shrink-0 sm:w-40">
        {label}
      </dt>
      <dd className="text-foreground">{value ?? '—'}</dd>
    </div>
  )
}

export default function EnclosureDetailPage() {
  const { id } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [user, setUser] = useState(() => {
    try {
      const s = localStorage.getItem(USER_STORAGE_KEY)
      return s ? JSON.parse(s) : null
    } catch {
      return null
    }
  })

  useEffect(() => {
    if (!id) return
    let cancelled = false

    async function fetchEnclosure() {
      try {
        const res = await fetch(apiUrl(`/api/enclosures/${id}`), { credentials: 'include' })
        if (cancelled) return

        if (res.status === 404) {
          setError('Enclosure not found')
          setData(null)
          return
        }

        if (!res.ok) {
          const body = await res.json().catch(() => ({}))
          console.log('Enclosure error:', body)
          setError(body.error || 'Failed to load enclosure')
          setData(null)
          return
        }

        const body = await res.json()
        setData(body)
        setError(null)
      } catch {
        if (!cancelled) {
          setError('Unable to reach server.')
          setData(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchEnclosure()
    return () => {
      cancelled = true
    }
  }, [id])

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 flex justify-center">
        <div
          className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"
          aria-hidden
        />
        <span className="sr-only">Loading enclosure…</span>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-card border border-border rounded-lg p-6 text-center">
          <h2 className="font-heading text-xl font-bold text-foreground mb-2">
            {error || 'Enclosure not found'}
          </h2>
          <Link
            to="/enclosures"
            className="inline-flex items-center gap-2 mt-4 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to enclosures
          </Link>
        </div>
      </div>
    )
  }

  const { enclosure, animals, events } = data

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <Link
        to="/enclosures"
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to enclosures
      </Link>

      <div className="flex items-center gap-4 mb-6">
        <div className="w-16 h-16 rounded-full bg-primary/15 flex items-center justify-center shrink-0">
          <Castle className="w-8 h-8 text-primary" />
        </div>
        <div className="min-w-0">
          <h1 className="font-heading text-2xl font-bold text-foreground truncate">
            {enclosure.name}
          </h1>
          <p className="text-muted-foreground flex items-center gap-2 mt-1">
            <MapPin className="w-4 h-4 shrink-0" />
            {enclosure.location_zone}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            {enclosure.enclosure_type}
          </p>
        </div>
      </div>

      <section className="bg-card border border-border rounded-lg p-6 mb-6">
        <h2 className="font-heading text-lg font-semibold text-foreground mb-4">
          Overview
        </h2>
        <dl className="flex flex-col gap-4">
          <Field label="Capacity" value={`${enclosure.current_occupancy ?? 0} / ${enclosure.capacity ?? '—'}`} />
          <Field label="Current occupancy" value={enclosure.current_occupancy ?? 0} />
          <Field label="Zone" value={enclosure.location_zone} />
          {user && user.role !== 'customer' && (
            <Field label="Maintenance cost" value={enclosure.maintenance_cost != null ? `$${enclosure.maintenance_cost}` : null} />
          )}
        </dl>
      </section>

      <section className="bg-card border border-border rounded-lg p-6 mb-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="font-heading text-lg font-semibold text-foreground">
            Animals
          </h2>
          <p className="text-sm text-muted-foreground">
            {animals?.length ?? 0} total
          </p>
        </div>

        {animals?.length ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {animals.map((a) => (
              <li key={a.animal_id} className="border border-border rounded-lg p-4 hover:border-primary/50">
                <Link to={`/animals/${a.animal_id}`}>
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-full bg-primary/15 flex items-center justify-center shrink-0">
                      <PawPrint className="w-5 h-5 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-heading font-semibold text-foreground truncate">
                        {a.name}
                      </div>
                      <div className="text-sm text-muted-foreground truncate">
                        {a.species_name}
                        {a.scientific_name ? (
                          <span className="italic ml-1">
                            ({a.scientific_name})
                          </span>
                        ) : null}
                      </div>
                      {user && user.role !== 'customer' && (
                      <div className="mt-2 text-xs text-foreground/80">
                        {a.health_status ?? '—'}
                      </div>
                      )}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">No animals in this enclosure yet.</p>
        )}
      </section>

      <section className="bg-card border border-border rounded-lg p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="font-heading text-lg font-semibold text-foreground">
            Events
          </h2>
          <p className="text-sm text-muted-foreground">
            {events?.length ?? 0} scheduled
          </p>
        </div>

        {events?.length ? (
          <ul className="space-y-3">
            {events.map((ev) => (
              <li
                key={ev.event_id}
                className="border border-border rounded-lg p-4 hover:border-primary/50"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="font-heading font-semibold text-foreground truncate">
                      {ev.name}
                    </div>
                    {ev.description ? (
                      <p className="text-sm text-muted-foreground mt-1">
                        {ev.description}
                      </p>
                    ) : null}
                  </div>
                  <div className="text-right text-xs text-muted-foreground shrink-0">
                    <div className="inline-flex items-center gap-1">
                      <CalendarDays className="w-4 h-4" />
                      {formatDateTime(ev.event_datetime)}
                    </div>
                    {ev.duration_minutes != null ? (
                      <div className="mt-1">Duration: {ev.duration_minutes} min</div>
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">
            No events scheduled for this enclosure.
          </p>
        )}
      </section>
    </div>
  )
}

