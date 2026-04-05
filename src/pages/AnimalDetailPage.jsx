import { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PawPrint, ArrowLeft } from 'lucide-react'

function Field({ label, value }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-4">
      <dt className="text-sm font-medium text-muted-foreground shrink-0 sm:w-40">{label}</dt>
      <dd className="text-foreground">{value ?? '—'}</dd>
    </div>
  )
}

function formatDate(dateStr) {
  if (!dateStr) return null
  try {
    const d = new Date(dateStr)
    return Number.isNaN(d.getTime()) ? dateStr : d.toLocaleDateString()
  } catch {
    return dateStr
  }
}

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

export default function AnimalDetailPage() {
  const { id } = useParams()
  const [animal, setAnimal] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!id) return
    let cancelled = false
    async function fetchAnimal() {
      try {
        const res = await fetch(`/api/animals/${id}`, { credentials: 'include' })
        if (cancelled) return
        if (res.status === 404) {
          setError('Animal not found')
          setAnimal(null)
          return
        }
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          setError(data.error || 'Failed to load animal')
          setAnimal(null)
          return
        }
        const data = await res.json()
        setAnimal(data)
        setError(null)
      } catch {
        if (!cancelled) {
          setError('Unable to reach server.')
          setAnimal(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchAnimal()
    return () => { cancelled = true }
  }, [id])

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 flex justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
        <span className="sr-only">Loading animal…</span>
      </div>
    )
  }

  if (error || !animal) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-card border border-border rounded-lg p-6 text-center">
          <h2 className="font-heading text-xl font-bold text-foreground mb-2">
            {error || 'Animal not found'}
          </h2>
          <Link
            to="/animals"
            className="inline-flex items-center gap-2 mt-4 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to animals
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <Link
        to="/animals"
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to animals
      </Link>

      <div className="flex items-center gap-4 mb-6">
        <div
          className="w-16 h-16 rounded-full bg-primary/15 flex items-center justify-center shrink-0 overflow-hidden"
          aria-hidden
        >
          {getAnimalImage(animal.species_name) ? (
            <img
              src={getAnimalImage(animal.species_name)}
              alt={animal.species_name}
              className="w-full h-full object-cover"
            />
          ) : (
            <PawPrint className="w-8 h-8 text-primary" />
          )}
        </div>
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground">{animal.name}</h1>
          <p className="text-muted-foreground">
            {animal.species_name}
            {animal.scientific_name && (
              <span className="italic text-sm ml-1">({animal.scientific_name})</span>
            )}
          </p>
        </div>
      </div>

      <section className="bg-card border border-border rounded-lg p-6 mb-6">
        <h2 className="font-heading text-lg font-semibold text-foreground mb-4">About</h2>
        <dl className="flex flex-col gap-4">
          <Field label="Birth date" value={formatDate(animal.birth_date)} />
          <Field label="Sex" value={animal.sex} />
          <Field label="Health status" value={animal.health_status} />
          <Field label="Weight" value={animal.weight != null ? `${animal.weight} kg` : null} />
        </dl>
      </section>

      <section className="bg-card border border-border rounded-lg p-6 mb-6">
        <h2 className="font-heading text-lg font-semibold text-foreground mb-4">Species</h2>
        <dl className="flex flex-col gap-4">
          <Field label="Common name" value={animal.species_name} />
          <Field label="Scientific name" value={animal.scientific_name} />
          <Field label="Conservation status" value={animal.conservation_status} />
          <Field label="Diet type" value={animal.diet_type} />
        </dl>
      </section>

      <section className="bg-card border border-border rounded-lg p-6">
        <h2 className="font-heading text-lg font-semibold text-foreground mb-4">Home</h2>
        <dl className="flex flex-col gap-4">
          <Field label="Enclosure" value={animal.enclosure_name} />
          <Field label="Enclosure type" value={animal.enclosure_type} />
          <Field label="Zone" value={animal.location_zone} />
          <Field label="Capacity" value={animal.capacity != null ? String(animal.capacity) : null} />
        </dl>
      </section>
    </div>
  )
}
