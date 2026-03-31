import { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ShoppingBag, ArrowLeft } from 'lucide-react'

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

function formatTime(value) {
  if (!value) return null
  const s = String(value)
  // Common MySQL TIME formats are `HH:MM:SS` or `HH:MM`.
  return s.length >= 5 ? s.slice(0, 5) : s
}

export default function GiftShopDetailPage() {
  const { id } = useParams()
  const [giftShop, setGiftShop] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!id) return
    let cancelled = false

    async function fetchGiftShop() {
      try {
        const res = await fetch(`/api/giftshops/${id}`, { credentials: 'include' })
        if (cancelled) return

        if (res.status === 404) {
          setError('Gift shop not found')
          setGiftShop(null)
          return
        }

        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          setError(data.error || 'Failed to load gift shop')
          setGiftShop(null)
          return
        }

        const data = await res.json()
        setGiftShop(data)
        setError(null)
      } catch {
        if (!cancelled) {
          setError('Unable to reach server.')
          setGiftShop(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchGiftShop()
    return () => {
      cancelled = true
    }
  }, [id])

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 flex justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
        <span className="sr-only">Loading gift shop…</span>
      </div>
    )
  }

  if (error || !giftShop) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-card border border-border rounded-lg p-6 text-center">
          <h2 className="font-heading text-xl font-bold text-foreground mb-2">
            {error || 'Gift shop not found'}
          </h2>
          <Link
            to="/giftshops"
            className="inline-flex items-center gap-2 mt-4 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to gift shops
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <Link
        to="/giftshops"
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to gift shops
      </Link>

      <div className="flex items-center gap-4 mb-6">
        <div
          className="w-16 h-16 rounded-full bg-primary/15 flex items-center justify-center shrink-0"
          aria-hidden
        >
          <ShoppingBag className="w-8 h-8 text-primary" />
        </div>
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground">{giftShop.name}</h1>
          <p className="text-muted-foreground">{giftShop.location}</p>
        </div>
      </div>

      <section className="bg-card border border-border rounded-lg p-6 mb-6">
        <h2 className="font-heading text-lg font-semibold text-foreground mb-4">
          About
        </h2>
        <dl className="flex flex-col gap-4">
          <Field label="Shop name" value={giftShop.name} />
          <Field label="Location" value={giftShop.location} />
          <Field label="Opening time" value={formatTime(giftShop.opening_time)} />
          <Field label="Closing time" value={formatTime(giftShop.closing_time)} />
        </dl>
      </section>
    </div>
  )
}

