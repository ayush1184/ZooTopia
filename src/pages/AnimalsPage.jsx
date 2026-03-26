import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

export default function AnimalsPage() {
  const [animals, setAnimals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [selectedExhibit, setSelectedExhibit] = useState('all')

  useEffect(() => {
    let ignore = false

    async function loadAnimals() {
      setLoading(true)
      setError(null)

      try {
        const res = await fetch('/api/animals', {
          credentials: 'include',
        })

        const data = await res.json().catch(() => [])

        if (!res.ok) {
          throw new Error(data.error || 'Failed to load animals.')
        }

        if (!ignore) {
          setAnimals(Array.isArray(data) ? data : [])
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || 'Unable to load animals.')
          setAnimals([])
        }
      } finally {
        if (!ignore) setLoading(false)
      }
    }

    loadAnimals()
    return () => { ignore = true }
  }, [])

  // 🧠 Get unique exhibit options
  const exhibitOptions = useMemo(() => {
    const values = animals
      .map(
        (animal) =>
          animal.exhibit ||
          animal.exhibit_name ||
          animal.enclosure_name ||
          animal.enclosure ||
          ''
      )
      .filter(Boolean)

    return [...new Set(values)].sort((a, b) => a.localeCompare(b))
  }, [animals])

  // 🧠 Filter animals
  const filteredAnimals = useMemo(() => {
    return animals.filter((animal) => {
      const exhibit =
        animal.exhibit ||
        animal.exhibit_name ||
        animal.enclosure_name ||
        animal.enclosure ||
        ''

      return selectedExhibit === 'all' || exhibit === selectedExhibit
    })
  }, [animals, selectedExhibit])

  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="max-w-7xl mx-auto px-4 py-10">

        {/* Title */}
        <div className="mb-8">
          <h1 className="font-heading text-3xl md:text-4xl font-bold mb-2">
            Animals
          </h1>
          <p className="text-muted-foreground">
            Explore animals by exhibit.
          </p>
        </div>

        {/* Filter */}
        <div className="mb-8 max-w-sm">
          <label className="block text-sm font-medium mb-1.5">
            Filter by exhibit
          </label>

          <select
            value={selectedExhibit}
            onChange={(e) => setSelectedExhibit(e.target.value)}
            className="w-full px-3 py-2 rounded-sm border border-border bg-card text-foreground"
          >
            <option value="all">All exhibits</option>
            {exhibitOptions.map((exhibit) => (
              <option key={exhibit} value={exhibit}>
                {exhibit}
              </option>
            ))}
          </select>
        </div>

        {/* States */}
        {loading ? (
          <p>Loading animals...</p>
        ) : error ? (
          <p className="text-red-600">{error}</p>
        ) : filteredAnimals.length === 0 ? (
          <p>No animals found.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAnimals.map((animal) => {
              const exhibit =
                animal.exhibit ||
                animal.exhibit_name ||
                animal.enclosure_name ||
                animal.enclosure ||
                'Unknown exhibit'

              return (
                <div
                  key={animal.animal_id || animal.id}
                  className="border border-border rounded-lg p-5 bg-card shadow-sm"
                >
                  <h2 className="font-heading text-xl font-bold mb-2">
                    {animal.animal_name || animal.name}
                  </h2>

                  <p className="text-sm text-muted-foreground mb-2">
                    {animal.species || 'Unknown species'}
                  </p>

                  <p className="text-sm">
                    <span className="font-medium">Exhibit:</span> {exhibit}
                  </p>

                  {(animal.animal_id || animal.id) && (
                    <Link
                      to={`/animals/${animal.animal_id || animal.id}`}
                      className="text-primary hover:underline text-sm mt-3 inline-block"
                    >
                      View details
                    </Link>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>
    </main>
  )
}