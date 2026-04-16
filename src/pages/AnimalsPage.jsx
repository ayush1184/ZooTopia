import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { PawPrint, MapPin, Search, User } from 'lucide-react'
import { apiUrl } from '../apiBase'


export default function AnimalsPage() {
  const [animals, setAnimals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [user, setUser] = useState(() => {
    try {
      const s = localStorage.getItem('zootopia_user')
      return s ? JSON.parse(s) : null
    } catch {
      return null
    }
  })

  const filteredAnimals = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return animals
    return animals.filter((a) => {
      const name = (a.name ?? '').toLowerCase()
      const species = (a.species_name ?? '').toLowerCase()
      const enclosure = (a.enclosure_name ?? '').toLowerCase()
      return (
        name.includes(q) ||
        species.includes(q) ||
        enclosure.includes(q)
      )
    })
  }, [animals, search])

  useEffect(() => {
    let cancelled = false
    async function fetchAnimals() {
      try {
        const res = await fetch(apiUrl('/api/animals'), { credentials: 'include' })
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
        <span className="sr-only">Loading animals…</span>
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
      <h1 className="font-heading text-3xl font-bold text-foreground mb-2">Meet the Animals</h1>
      <p className="text-muted-foreground mb-8">
        Explore our residents by species and enclosure. Click an animal to learn more.
      </p>

      {animals.length === 0 ? (
        <div className="bg-card border border-border rounded-lg p-8 text-center text-muted-foreground">
          No animals are listed yet. Check back soon.
        </div>
      ) : (
        <>
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative w-full sm:max-w-md">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none"
                aria-hidden
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-sm border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground"
                placeholder="Search by name, species, or enclosure…"
                aria-label="Search animals"
              />
            </div>
            <span className="text-sm text-muted-foreground shrink-0">
              {filteredAnimals.length} animal{filteredAnimals.length !== 1 ? 's' : ''}
            </span>
          </div>

          {filteredAnimals.length === 0 ? (
            <p className="text-muted-foreground">No animals match your search.</p>
          ) : (
            <div className="space-y-8">
              {Object.entries(
                filteredAnimals.reduce((acc, a) => {
                  const key = a.enclosure_name || 'Unknown enclosure'
                  acc[key] = acc[key] || []
                  acc[key].push(a)
                  return acc
                }, {}),
              )
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([enclosureName, enclosureAnimals]) => (
                  <section key={enclosureName}>
                    <h2 className="font-heading text-xl font-bold text-foreground mb-4">
                      {enclosureName}
                    </h2>
                    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {enclosureAnimals.map((a) => (
                        <li key={a.animal_id}>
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
                                <h2 className="font-heading text-lg font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                                  {a.name}
                                </h2>
                                <p className="text-sm text-muted-foreground">{a.species_name}</p>
                                <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                                  <span>{a.enclosure_name}</span>
                                </div>
                                {a.health_status && user?.role !== 'customer' && user && (
                                  <p className="mt-1.5 text-xs text-foreground/80">
                                    Health: <span className="capitalize">{a.health_status}</span>
                                  </p>
                                )}
                              </div>
                            </div>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
            </div>
          )}
        </>
      )}

      <div className="mt-8">
        <Link to="/" className="text-sm font-medium text-primary hover:underline">
          Back to home
        </Link>
      </div>
    </div>
  )
}
