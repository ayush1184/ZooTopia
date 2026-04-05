import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { PawPrint, MapPin } from 'lucide-react'

function getAnimalImage(speciesName = '') {
  const normalized = speciesName.toLowerCase().replace(/\s+/g, '')
  const imageMap = {
    elephant:  '/zoo-animal-pics/elephant1.jpg',
    giraffe:   '/zoo-animal-pics/giraffe1.webp',
    leopard:   '/zoo-animal-pics/leopard1.jpg',
    polarbear: '/zoo-animal-pics/polarbear1.jpg',
    redfox:    '/zoo-animal-pics/redfox1.jpg',
    redpanda:  '/zoo-animal-pics/redpanda1.jpg',
    tiger:     '/zoo-animal-pics/tiger1.avif',
    panda:     '/zoo-animal-pics/panda1.jpg',
    poisondartfrog: '/zoo-animal-pics/poisondartfrog1.jpg',
    koala:     '/zoo-animal-pics/koala1.webp',
    peacock:   '/zoo-animal-pics/peacock1.webp',
    hippopotamus: '/zoo-animal-pics/hippo1.jpg',
    gorilla:   '/zoo-animal-pics/gorilla1.jpg',
    lion:      '/zoo-animal-pics/lion1.jpg',
    penguin:  '/zoo-animal-pics/penguin1.jpg',
  }
  const match = Object.keys(imageMap).find(key => normalized.includes(key))
  return match ? imageMap[match] : null
}

function groupByEnclosure(animals) {
  return animals.reduce((groups, animal) => {
    const key = animal.enclosure_name ?? 'Unknown Enclosure'
    if (!groups[key]) groups[key] = []
    groups[key].push(animal)
    return groups
  }, {})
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

  const grouped = groupByEnclosure(animals)
  const enclosureNames = Object.keys(grouped).sort()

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
        <div className="space-y-10">
          {enclosureNames.map((enclosure) => (
            <section key={enclosure}>
              <div className="flex items-center gap-2 mb-4">
                <MapPin className="w-4 h-4 text-primary shrink-0" />
                <h2 className="font-heading text-xl font-semibold text-foreground">{enclosure}</h2>
                <span className="text-sm text-muted-foreground">
                  ({grouped[enclosure].length} {grouped[enclosure].length === 1 ? 'animal' : 'animals'})
                </span>
              </div>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {grouped[enclosure].map((a) => (
                  <li key={a.animal_id}>
                    <Link
                      to={`/animals/${a.animal_id}`}
                      className="block h-full bg-card border border-border rounded-lg p-5 hover:border-primary/50 hover:shadow-md transition-all group"
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className="w-18 h-18 rounded-full bg-primary/15 flex items-center justify-center shrink-0 group-hover:bg-primary/25 transition-colors overflow-hidden"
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
                          <h3 className="font-heading text-lg font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                            {a.name}
                          </h3>
                          <p className="text-sm text-muted-foreground">{a.species_name}</p>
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

      <div className="mt-8">
        <Link to="/" className="text-sm font-medium text-primary hover:underline">
          Back to home
        </Link>
      </div>
    </div>
  )
}