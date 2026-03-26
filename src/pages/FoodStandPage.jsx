import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { UtensilsCrossed, MapPin } from 'lucide-react'

function formatTime(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return null
  // server stores TIME as `HH:MM:SS`
  return timeStr.slice(0, 5)
}

export default function FoodStandPage() {
  const [foodStands, setFoodStands] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function fetchFoodStands() {
      try {
        const res = await fetch('/api/food-stands', { credentials: 'include' })
        if (cancelled) return

        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          setError(data.error || 'Failed to load food stands')
          setFoodStands([])
          return
        }

        const data = await res.json()
        setFoodStands(Array.isArray(data) ? data : [])
        setError(null)
      } catch {
        if (!cancelled) {
          setError('Unable to reach server.')
          setFoodStands([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchFoodStands()
    return () => {
      cancelled = true
    }
  }, [])

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 flex justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
        <span className="sr-only">Loading food stands…</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="bg-card border border-border rounded-lg p-6 text-center">
          <p className="text-muted-foreground mb-4">{error}</p>
          <Link to="/" className="text-sm font-medium text-primary hover:underline">
            Back to home
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="font-heading text-3xl font-bold text-foreground mb-2">Food Stands</h1>
      <p className="text-muted-foreground mb-8">
        Grab a snack or try something new at our food stands around the park.
      </p>

      {foodStands.length === 0 ? (
        <div className="bg-card border border-border rounded-lg p-8 text-center text-muted-foreground">
          No food stands are listed yet. Check back soon.
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {foodStands.map((s) => (
            <li key={s.food_stand_id}>
              <div className="h-full bg-card border border-border rounded-lg p-5 hover:border-primary/50 hover:shadow-md transition-all">
                <div className="flex items-start gap-3">
                  <div
                    className="w-12 h-12 rounded-full bg-primary/15 flex items-center justify-center shrink-0"
                    aria-hidden
                  >
                    <UtensilsCrossed className="w-6 h-6 text-primary" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h2 className="font-heading text-lg font-semibold text-foreground truncate">{s.name}</h2>
                    <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>{s.location}</span>
                    </div>
                    <p className="mt-2 text-xs text-foreground/80">
                      Hours:{' '}
                      <span className="font-medium text-foreground">
                        {formatTime(s.opening_time) ?? '—'} - {formatTime(s.closing_time) ?? '—'}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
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

