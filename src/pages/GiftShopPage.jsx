<<<<<<< HEAD
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ShoppingBag, MapPin } from 'lucide-react'

function formatTime(value) {
  if (!value) return '—'
  const s = String(value)
  // Common MySQL TIME formats are `HH:MM:SS` or `HH:MM`.
  return s.length >= 5 ? s.slice(0, 5) : s
=======
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Gift, MapPin } from 'lucide-react'

function formatTime(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return null
  // server stores TIME as `HH:MM:SS`
  return timeStr.slice(0, 5)
>>>>>>> master
}

export default function GiftShopPage() {
  const [giftShops, setGiftShops] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
<<<<<<< HEAD
    async function fetchGiftShops() {
      try {
        const res = await fetch('/api/giftshops', { credentials: 'include' })
        if (cancelled) return
=======

    async function fetchGiftShops() {
      try {
        const res = await fetch('/api/gift-shops', { credentials: 'include' })
        if (cancelled) return

>>>>>>> master
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          setError(data.error || 'Failed to load gift shops')
          setGiftShops([])
          return
        }
<<<<<<< HEAD
=======

>>>>>>> master
        const data = await res.json()
        setGiftShops(Array.isArray(data) ? data : [])
        setError(null)
      } catch {
        if (!cancelled) {
          setError('Unable to reach server.')
          setGiftShops([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
<<<<<<< HEAD
    fetchGiftShops()
    return () => { cancelled = true }
=======

    fetchGiftShops()
    return () => {
      cancelled = true
    }
>>>>>>> master
  }, [])

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 flex justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
        <span className="sr-only">Loading gift shops…</span>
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
      <h1 className="font-heading text-3xl font-bold text-foreground mb-2">Gift Shops</h1>
      <p className="text-muted-foreground mb-8">
<<<<<<< HEAD
        Pick up souvenirs and essentials during your visit. Click a shop to learn more.
=======
        Browse souvenirs, snacks, and seasonal goodies across Zootopia.
>>>>>>> master
      </p>

      {giftShops.length === 0 ? (
        <div className="bg-card border border-border rounded-lg p-8 text-center text-muted-foreground">
          No gift shops are listed yet. Check back soon.
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {giftShops.map((s) => (
            <li key={s.gift_shop_id}>
<<<<<<< HEAD
              <Link
                to={`/giftshops/${s.gift_shop_id}`}
                className="block h-full bg-card border border-border rounded-lg p-5 hover:border-primary/50 hover:shadow-md transition-all group"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="w-12 h-12 rounded-full bg-primary/15 flex items-center justify-center shrink-0 group-hover:bg-primary/25 transition-colors"
                    aria-hidden
                  >
                    <ShoppingBag className="w-6 h-6 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-heading text-lg font-semibold text-foreground group-hover:text-primary transition-colors truncate">
=======
              <div className="h-full bg-card border border-border rounded-lg p-5 hover:border-primary/50 hover:shadow-md transition-all">
                <div className="flex items-start gap-3">
                  <div
                    className="w-12 h-12 rounded-full bg-primary/15 flex items-center justify-center shrink-0"
                    aria-hidden
                  >
                    <Gift className="w-6 h-6 text-primary" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h2 className="font-heading text-lg font-semibold text-foreground truncate">
>>>>>>> master
                      {s.name}
                    </h2>
                    <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>{s.location}</span>
                    </div>
<<<<<<< HEAD
                    <p className="mt-1.5 text-xs text-foreground/80">
                      Opens: <span>{formatTime(s.opening_time)}</span>
                    </p>
                    <p className="mt-1.5 text-xs text-foreground/80">
                      Closes: <span>{formatTime(s.closing_time)}</span>
                    </p>
                  </div>
                </div>
              </Link>
=======

                    <p className="mt-2 text-xs text-foreground/80">
                      Hours:{' '}
                      <span className="font-medium text-foreground">
                        {formatTime(s.opening_time) ?? '—'} - {formatTime(s.closing_time) ?? '—'}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
>>>>>>> master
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

