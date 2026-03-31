import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { PawPrint, MapPin, Sparkles } from 'lucide-react'

/** One representative animal per distinct species (alphabetical by common name). */
function pickFeaturedBySpecies(animals) {
  const bySpecies = new Map()
  for (const a of animals) {
    const key = a.species_name || 'Unknown species'
    if (!bySpecies.has(key)) bySpecies.set(key, a)
  }
  return Array.from(bySpecies.values()).sort((x, y) =>
    (x.species_name || '').localeCompare(y.species_name || '', undefined, { sensitivity: 'base' }),
  )
}

export default function FeaturedSpeciesPage() {
  const [animals, setAnimals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const featured = useMemo(() => pickFeaturedBySpecies(animals), [animals])

  useEffect(() => {
    let cancelled = false
    async function fetchAnimals() {
      try {
        const res = await fetch('/api/animals', { credentials: 'include' })
        if (cancelled) return
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          setError(data.error || 'Failed to load animals')
          setAnimals([])
          return
        }
        const data = await res.json()
        setAnimals(Array.isArray(data) ? data : [])
        setError(null)
      } catch {
        if (!cancelled) {
          setError('Unable to reach server.')
          setAnimals([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchAnimals()
    return () => { cancelled = true }
  }, [])

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 flex justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
        <span className="sr-only">Loading featured species…</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="bg-card border border-border rounded-lg p-6 text-center">
          <p className="text-muted-foreground mb-4">{error}</p>
          <Link to="/animals" className="text-sm font-medium text-primary hover:underline">All animals</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-start gap-3 mb-2">
        <div className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center shrink-0" aria-hidden>
          <Sparkles className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="font-heading text-3xl font-bold text-foreground">Featured Species</h1>
          <p className="text-muted-foreground mt-1">
            A spotlight on the diversity at H-Town Zootopia—one ambassador per species. Tap through to meet individuals.
          </p>
        </div>
      </div>

      {featured.length === 0 ? (
        <div className="bg-card border border-border rounded-lg p-8 text-center text-muted-foreground mt-8">
          No species to highlight yet.
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mt-8">
          {featured.map((a) => (
            <li key={`${a.species_name}-${a.animal_id}`}>
              <Link
                to={`/animals/${a.animal_id}`}
                className="block h-full bg-card border border-border rounded-lg p-5 hover:border-primary/50 hover:shadow-md transition-all group"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="w-12 h-12 rounded-full bg-primary/15 flex items-center justify-center shrink-0 group-hover:bg-primary/25 transition-colors"
                    aria-hidden
                  >
                    <PawPrint className="w-6 h-6 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-heading text-lg font-semibold text-foreground group-hover:text-primary transition-colors">
                      {a.species_name}
                    </h2>
                    {a.scientific_name ? (
                      <p className="text-xs italic text-muted-foreground mt-0.5">{a.scientific_name}</p>
                    ) : null}
                    <p className="text-sm text-muted-foreground mt-2">
                      Meet <span className="text-foreground font-medium">{a.name}</span>
                    </p>
                    <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>{a.enclosure_name}</span>
                    </div>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-10 flex flex-wrap gap-4 text-sm">
        <Link to="/animals" className="font-medium text-primary hover:underline">
          All animals
        </Link>
        <Link to="/animals/encounters" className="font-medium text-primary hover:underline">
          Animal encounters
        </Link>
        <Link to="/" className="text-muted-foreground hover:text-primary hover:underline">
          Back to home
        </Link>
      </div>
    </div>
  )
}
