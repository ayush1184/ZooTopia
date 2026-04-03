import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Castle, MapPin } from 'lucide-react'
import { apiUrl } from '../apiBase'

export default function EnclosuresPage() {
  const [enclosures, setEnclosures] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function fetchEnclosures() {
      try {
        const res = await fetch(apiUrl('/api/enclosures'), { credentials: 'include' })
        if (cancelled) return
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          setError(data.error || 'Failed to load enclosures')
          setEnclosures([])
          return
        }
        const data = await res.json()
        setEnclosures(Array.isArray(data) ? data : [])
        setError(null)
      } catch {
        if (!cancelled) {
          setError('Unable to reach server.')
          setEnclosures([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchEnclosures()
    return () => { cancelled = true }
  }, [])

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 flex justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
        <span className="sr-only">Loading enclosures…</span>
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
      <h1 className="font-heading text-3xl font-bold text-foreground mb-2">Enclosures</h1>
      <p className="text-muted-foreground mb-8">
        Explore our habitats by type and location. Click an enclosure to learn more.
      </p>

      {enclosures.length === 0 ? (
        <div className="bg-card border border-border rounded-lg p-8 text-center text-muted-foreground">
          No enclosures are listed yet. Check back soon.
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {enclosures.map((e) => (
            <li key={e.enclosure_id}>
              <Link
                to={`/enclosures/${e.enclosure_id}`}
                className="block h-full bg-card border border-border rounded-lg p-5 hover:border-primary/50 hover:shadow-md transition-all group"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="w-12 h-12 rounded-full bg-primary/15 flex items-center justify-center shrink-0 group-hover:bg-primary/25 transition-colors"
                    aria-hidden
                  >
                    <Castle className="w-6 h-6 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-heading text-lg font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                      {e.name}
                    </h2>
                    <p className="text-sm text-muted-foreground">{e.enclosure_type}</p>
                    <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>{e.location_zone}</span>
                    </div>
                    <p className="mt-1.5 text-xs text-foreground/80">
                      Capacity: {e.current_occupancy ?? 0} / {e.capacity ?? '—'}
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
