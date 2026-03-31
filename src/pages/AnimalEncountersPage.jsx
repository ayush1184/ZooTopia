import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, HeartHandshake, Camera, UtensilsCrossed } from 'lucide-react'

function formatDateTime(dateStr) {
  if (!dateStr) return null
  try {
    const d = new Date(dateStr)
    return Number.isNaN(d.getTime()) ? dateStr : d.toLocaleString()
  } catch {
    return dateStr
  }
}

const encounterTypes = [
  {
    icon: UtensilsCrossed,
    title: 'Feeding experiences',
    body:
      'Join scheduled feedings and see how we care for each species. Times vary by day—check our events calendar for the latest.',
  },
  {
    icon: HeartHandshake,
    title: 'Keeper chats',
    body:
      'Informal Q&A sessions with staff near select habitats. Learn about behavior, enrichment, and conservation in the wild.',
  },
  {
    icon: Camera,
    title: 'Photo opportunities',
    body:
      'Designated viewing areas and seasonal programs for memorable photos. Please follow posted guidelines for animal wellbeing.',
  },
]

export default function AnimalEncountersPage() {
  const [events, setEvents] = useState([])
  const [loadingEvents, setLoadingEvents] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function fetchEvents() {
      try {
        const res = await fetch('/api/events', { credentials: 'include' })
        if (cancelled) return
        if (!res.ok) {
          setEvents([])
          return
        }
        const data = await res.json()
        const list = Array.isArray(data) ? data : []
        const now = Date.now()
        const upcoming = list
          .filter((e) => {
            if (!e.event_datetime) return true
            const t = new Date(e.event_datetime).getTime()
            return !Number.isNaN(t) && t >= now - 86400000
          })
          .slice(0, 6)
        setEvents(upcoming)
      } catch {
        if (!cancelled) setEvents([])
      } finally {
        if (!cancelled) setLoadingEvents(false)
      }
    }
    fetchEvents()
    return () => { cancelled = true }
  }, [])

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="font-heading text-3xl font-bold text-foreground mb-2">Animal Encounters</h1>
      <p className="text-muted-foreground mb-8 max-w-2xl">
        Go beyond the path—feeding demos, keeper conversations, and special viewing moments that bring you closer to wildlife,
        always with respect for our animals' space and routines.
      </p>

      <section className="mb-12">
        <h2 className="font-heading text-xl font-bold text-foreground mb-4">Ways to connect</h2>
        <ul className="grid gap-4 md:grid-cols-3">
          {encounterTypes.map(({ icon: Icon, title, body }) => (
            <li
              key={title}
              className="bg-card border border-border rounded-lg p-5 flex flex-col gap-3"
            >
              <div className="w-11 h-11 rounded-full bg-primary/15 flex items-center justify-center" aria-hidden>
                <Icon className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-heading text-lg font-semibold text-foreground">{title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mb-12 bg-muted/40 border border-border rounded-lg p-6">
        <h2 className="font-heading text-lg font-semibold text-foreground mb-2">Visitor reminders</h2>
        <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1.5">
          <li>Encounters may require general admission; add-ons vary by program.</li>
          <li>Children must stay with an adult; follow staff instructions at all times.</li>
          <li>For animal comfort, flash photography may be limited in some areas.</li>
        </ul>
      </section>

      <section className="mb-10">
        <div className="flex items-center justify-between gap-4 flex-wrap mb-4">
          <h2 className="font-heading text-xl font-bold text-foreground">Upcoming programs</h2>
          <Link to="/events" className="text-sm font-medium text-primary hover:underline">
            View all events
          </Link>
        </div>
        {loadingEvents ? (
          <div className="flex justify-center py-8">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
          </div>
        ) : events.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No upcoming events listed right now. Check the{' '}
            <Link to="/events" className="text-primary font-medium hover:underline">events page</Link>{' '}
            for new programs.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {events.map((ev) => (
              <li key={ev.event_id}>
                <Link
                  to={`/events/${ev.event_id}`}
                  className="block bg-card border border-border rounded-lg p-4 hover:border-primary/50 hover:shadow-sm transition-all"
                >
                  <div className="flex items-start gap-3">
                    <CalendarDays className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden />
                    <div className="min-w-0">
                      <p className="font-medium text-foreground">{ev.name}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatDateTime(ev.event_datetime) ?? '—'}
                      </p>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex flex-wrap gap-4 text-sm border-t border-border pt-8">
        <Link to="/tickets" className="font-medium text-primary hover:underline">
          Get tickets
        </Link>
        <Link to="/animals" className="font-medium text-primary hover:underline">
          All animals
        </Link>
        <Link to="/animals/featured" className="font-medium text-primary hover:underline">
          Featured species
        </Link>
        <Link to="/" className="text-muted-foreground hover:text-primary hover:underline">
          Back to home
        </Link>
      </div>
    </div>
  )
}
