import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { PawPrint, MapPin } from 'lucide-react'

function getAnimalImage(speciesName = '') {
  const normalized = speciesName.toLowerCase().replace(/\s+/g, '')
  // Map species names to their image filenames
  const imageMap = {
    elephant:  '/zoo-animal-pics/elephant1.jpg',
    giraffe:   '/zoo-animal-pics/giraffe1.webp',
    leopard:   '/zoo-animal-pics/leopard1.jpg',
    polarbear: '/zoo-animal-pics/polarbear1.jpg',
    redfox:    '/zoo-animal-pics/redfox1.jpg',
    redpanda:  '/zoo-animal-pics/redpanda1.jpg',
    tiger:     '/zoo-animal-pics/tiger1.avif',
  }
  // Try to find a match by checking if any key is contained in the normalized species name
  const match = Object.keys(imageMap).find(key => normalized.includes(key))
  return match ? imageMap[match] : null
}

export default function AnimalsPage() {
  const [animals, setAnimals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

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
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {animals.map((a) => (
            <li key={a.animal_id}>
              <Link
                to={`/animals/${a.animal_id}`}
                className="block h-full bg-card border border-border rounded-lg p-5 hover:border-primary/50 hover:shadow-md transition-all group"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="w-12 h-12 rounded-full bg-primary/15 flex items-center justify-center shrink-0 group-hover:bg-primary/25 transition-colors overflow-hidden"
                    aria-hidden
                  >
                    {getAnimalImage(a.species_name) ? (
                      <img
                        src={getAnimalImage(a.species_name)}
                        alt={a.species_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <PawPrint className="w-6 h-6 text-primary" />
                    )}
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
