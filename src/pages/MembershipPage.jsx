import { useMemo, useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, Crown, Sparkles, Shield, Ticket } from 'lucide-react'
import { apiUrl } from '../apiBase'

const USER_STORAGE_KEY = 'zootopia_user'

function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

/** Split DB `benefits` text into bullet lines (newlines, then semicolons, else one item). */
function parseBenefits(text) {
  if (text == null || String(text).trim() === '') return []
  const s = String(text).trim()
  const byNewline = s.split(/\n/).map((x) => x.trim()).filter(Boolean)
  if (byNewline.length > 1) return byNewline
  const bySemi = s.split(/;/).map((x) => x.trim()).filter(Boolean)
  if (bySemi.length > 1) return bySemi
  return [s]
}

function formatPriceUsd(value) {
  if (value == null || value === '') return '—'
  const n = Number(value)
  if (Number.isNaN(n)) return '—'
  return n.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })
}

const VISUAL_THEMES = [
  {
    badge: 'Best for Kids',
    icon: Sparkles,
    accent: 'bg-emerald-100 text-emerald-700',
    image: '/assets/jan-rey-gaitera-z7sqJdRf0hY-unsplash.jpg',
    imageAlt: 'tiger at the zoo',
  },
  {
    badge: 'Most Popular',
    icon: Ticket,
    accent: 'bg-amber-100 text-amber-700',
    image: '/assets/nico-knaack-uKI-UI7x8tw-unsplash.jpg',
    imageAlt: 'Lemurs at the zoo',
  },
  {
    badge: 'Premium Pick',
    icon: Shield,
    accent: 'bg-orange-100 text-orange-700',
    image: '/assets/lukas-w-e3mu-MTj7Xk-unsplash.jpg',
    imageAlt: 'Wildlife at the zoo',
  },
  {
    badge: 'Top Tier',
    icon: Crown,
    accent: 'bg-purple-100 text-purple-700',
    image: '/assets/dusan-veverkolog-570R0_VrFNw-unsplash.jpg',
    imageAlt: 'Red panda at the zoo',
  },
]

function enrichRow(row, index) {
  const theme = VISUAL_THEMES[index % VISUAL_THEMES.length]
  const includes = parseBenefits(row.benefits)
  const id = String(row.membership_type_id)
  const summary =
    includes.length > 0
      ? includes.slice(0, 2).join(' · ')
      : 'Member benefits from our catalog.'
  return {
    id,
    membership_type_id: row.membership_type_id,
    name: row.name,
    priceLabel: formatPriceUsd(row.price),
    durationMonths: row.duration_months,
    description: row.benefits != null && String(row.benefits).trim() !== '' ? String(row.benefits).trim() : summary,
    includes,
    notes:
      row.duration_months != null && row.duration_months > 0
        ? `Membership term: ${row.duration_months} month${row.duration_months === 1 ? '' : 's'}.`
        : 'See zoo staff for term details.',
    ...theme,
  }
}

function PawPrint({ className = '' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="currentColor" aria-hidden="true">
      <ellipse cx="20" cy="18" rx="6" ry="9" />
      <ellipse cx="32" cy="14" rx="6" ry="9" />
      <ellipse cx="44" cy="18" rx="6" ry="9" />
      <ellipse cx="50" cy="30" rx="5.5" ry="8" />
      <path d="M31 26c-8 0-15 7-15 16 0 8 7 13 15 13s15-5 15-13c0-9-7-16-15-16z" />
    </svg>
  )
}

export default function MembershipPage() {
  const navigate = useNavigate()
  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedPlan, setSelectedPlan] = useState(null)
  const [user, setUser] = useState(() => getStoredUser())
  const [purchaseBusy, setPurchaseBusy] = useState(false)
  const [purchaseError, setPurchaseError] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const res = await fetch('/api/membership-types', { credentials: 'include' })
        if (cancelled) return
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          setError(data.error || 'Failed to load membership options')
          setPlans([])
          return
        }
        const data = await res.json()
        const rows = Array.isArray(data) ? data : []
        const enriched = rows.map((row, i) => enrichRow(row, i))
        setPlans(enriched)
        setError(null)
        if (enriched.length > 0) {
          setSelectedPlan((prev) => {
            if (prev != null && enriched.some((p) => p.id === prev)) return prev
            return enriched[Math.min(1, enriched.length - 1)].id
          })
        }
      } catch {
        if (!cancelled) {
          setError('Unable to reach server.')
          setPlans([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    function onStorage(e) {
      if (e.key === USER_STORAGE_KEY || e.key === null) setUser(getStoredUser())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const activePlan = useMemo(() => {
    if (plans.length === 0) return null
    return plans.find((plan) => plan.id === selectedPlan) || plans[0]
  }, [plans, selectedPlan])

  async function handlePurchaseMembership() {
    if (!activePlan?.membership_type_id) return
    setPurchaseError(null)
    setPurchaseBusy(true)
    try {
      const res = await fetch(apiUrl('/api/purchase/membership'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ membership_type_id: activePlan.membership_type_id }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setPurchaseError(data.error || 'Purchase failed.')
        return
      }
      navigate('/settings')
    } catch {
      setPurchaseError('Unable to reach server.')
    } finally {
      setPurchaseBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center gap-3 py-24">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
        <span className="text-muted-foreground">Loading membership options…</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background max-w-3xl mx-auto px-4 py-16">
        <div className="bg-card border border-border rounded-lg p-6 text-center">
          <p className="text-muted-foreground mb-4">{error}</p>
          <Link to="/visit" className="text-sm font-medium text-primary hover:underline">
            Back to Plan Your Visit
          </Link>
        </div>
      </div>
    )
  }

  if (!activePlan) {
    return (
      <div className="min-h-screen bg-background max-w-3xl mx-auto px-4 py-16">
        <div className="bg-card border border-border rounded-lg p-6 text-center">
          <p className="text-muted-foreground mb-4">No membership packages are available right now.</p>
          <Link to="/visit" className="text-sm font-medium text-primary hover:underline">
            Plan Your Visit
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <section className="relative overflow-hidden bg-gradient-to-b from-[#f8f6f2] via-[#fcfbf8] to-white border-b border-border">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute right-20 top-16 text-black/10">
            <PawPrint className="w-24 h-24 rotate-[-12deg]" />
          </div>
          <div className="absolute right-40 top-44 text-black/10">
            <PawPrint className="w-16 h-16 rotate-[10deg]" />
          </div>
          <div className="absolute right-16 top-64 text-black/10">
            <PawPrint className="w-20 h-20 rotate-[18deg]" />
          </div>

          <div className="absolute -right-16 top-10 h-64 w-64 rounded-full bg-amber-100/40 blur-3xl" />
          <div className="absolute right-28 bottom-0 h-40 w-40 rounded-full bg-emerald-100/30 blur-3xl" />
        </div>

        <div className="max-w-7xl mx-auto px-4 py-16 md:py-20 relative">
          <div className="max-w-3xl">
            <p className="uppercase tracking-[0.3em] text-sm text-secondary mb-4">Membership Packages</p>

            <h1 className="font-heading text-4xl md:text-5xl font-bold leading-tight mb-5">
              Pick the membership that fits your zoo adventure
            </h1>

            <p className="text-muted-foreground text-lg leading-relaxed">
              Explore membership options with year-round admission, savings, and special member perks. Choose a package
              below to preview details.
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 py-12 md:py-16">
        <div className="grid gap-6 lg:grid-cols-[1.3fr_0.9fr] items-start">
          <div>
            <div className="mb-8">
              <h2 className="font-heading text-3xl font-bold mb-3">Choose a package</h2>
              <p className="text-muted-foreground">
                Click through and preview each membership option with different zoo perks.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {plans.map((plan) => {
                const Icon = plan.icon
                const isActive = selectedPlan === plan.id

                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => setSelectedPlan(plan.id)}
                    className={`group text-left rounded-2xl border overflow-hidden transition-all shadow-sm ${
                      isActive
                        ? 'border-primary ring-2 ring-primary/20 bg-card'
                        : 'border-border bg-card hover:border-primary/40 hover:shadow-md'
                    }`}
                  >
                    <div className="relative h-52 w-full overflow-hidden rounded-t-2xl">
                      <img
                        src={plan.image}
                        alt={plan.imageAlt}
                        className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-black/10 to-transparent" />

                      <div className="absolute top-4 left-4">
                        <div
                          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold shadow-sm ${plan.accent}`}
                        >
                          <Icon size={15} />
                          <span>{plan.badge}</span>
                        </div>
                      </div>

                      {isActive && (
                        <div className="absolute top-4 right-4 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-primary shadow-sm uppercase tracking-wider">
                          Selected
                        </div>
                      )}
                    </div>

                    <div className="p-6">
                      <h3 className="font-heading text-2xl font-bold mb-2">{plan.name}</h3>
                      <p className="text-muted-foreground leading-relaxed mb-5 line-clamp-3">{plan.description}</p>

                      <div className="flex items-end gap-3 mb-5">
                        <span className="text-3xl font-bold text-foreground">{plan.priceLabel}</span>
                      </div>

                      <div className="space-y-2">
                        {plan.includes.length === 0 ? (
                          <p className="text-sm text-muted-foreground">Details in the summary panel →</p>
                        ) : (
                          plan.includes.slice(0, 2).map((item) => (
                            <div key={item} className="flex items-start gap-2 text-sm">
                              <Check size={16} className="mt-0.5 text-primary shrink-0" />
                              <span>{item}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          <aside className="lg:sticky lg:top-24">
            <div className="rounded-3xl border border-border bg-card shadow-sm overflow-hidden">
              <div className="relative h-52 w-full overflow-hidden">
                <img
                  src={activePlan.image}
                  alt={activePlan.imageAlt}
                  className="h-full w-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/15 to-transparent" />
                <div className="absolute bottom-4 left-6 right-6">
                  <p className="text-sm uppercase tracking-[0.2em] text-white/85 mb-2">Selected Package</p>
                  <h2 className="font-heading text-3xl font-bold text-white">{activePlan.name}</h2>
                </div>
              </div>

              <div className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <span
                    className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${activePlan.accent}`}
                  >
                    {(() => {
                      const ActiveIcon = activePlan.icon
                      return <ActiveIcon size={15} />
                    })()}
                    {activePlan.badge}
                  </span>
                </div>

                <p className="text-muted-foreground leading-relaxed mb-6">{activePlan.description}</p>

                <div className="rounded-2xl bg-muted/50 border border-border p-5 mb-6">
                  <p className="text-sm text-muted-foreground mb-2">Current package price</p>
                  <div className="flex items-end gap-3">
                    <span className="text-4xl font-bold">{activePlan.priceLabel}</span>
                  </div>
                </div>

                <div className="mb-6">
                  <h3 className="font-heading text-lg font-semibold mb-3">Included benefits</h3>
                  {activePlan.includes.length === 0 ? (
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Benefit details for this package are described above.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {activePlan.includes.map((item) => (
                        <div key={item} className="flex items-start gap-3">
                          <Check size={18} className="mt-0.5 text-primary shrink-0" />
                          <span className="leading-relaxed">{item}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-border bg-background p-4 mb-6">
                  <p className="text-sm text-muted-foreground mb-1">Good to know</p>
                  <p className="font-medium">{activePlan.notes}</p>
                </div>

                {purchaseError && (
                  <p className="mb-3 text-sm text-red-600" role="alert">
                    {purchaseError}
                  </p>
                )}
                {user?.customer_id != null ? (
                  <button
                    type="button"
                    onClick={handlePurchaseMembership}
                    disabled={purchaseBusy}
                    className="block w-full text-center font-heading text-sm font-semibold tracking-wider px-5 py-3 rounded-sm bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50"
                  >
                    {purchaseBusy ? 'Processing…' : `Purchase ${activePlan.name}`}
                  </button>
                ) : (
                  <Link
                    to="/signin"
                    className="block w-full text-center font-heading text-sm font-semibold tracking-wider px-5 py-3 rounded-sm bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
                  >
                    {`Sign in to purchase ${activePlan.name}`}
                  </Link>
                )}
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section className="bg-muted/40 border-y border-border">
        <div className="max-w-7xl mx-auto px-4 py-12 md:py-16">
          <div className="max-w-3xl mb-10">
            <h2 className="font-heading text-3xl font-bold mb-3">Why membership is worth it</h2>
            <p className="text-muted-foreground leading-relaxed">
              Membership makes repeat visits easier, adds special savings, and gives guests a more connected experience
              with the zoo throughout the year.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <h3 className="font-heading text-xl font-semibold mb-2">Unlimited visits</h3>
              <p className="text-muted-foreground leading-relaxed">
                Stop by more often without having to purchase standard admission every time.
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <h3 className="font-heading text-xl font-semibold mb-2">Extra savings</h3>
              <p className="text-muted-foreground leading-relaxed">
                Get built-in value through member discounts on food, shopping, and select extras.
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <h3 className="font-heading text-xl font-semibold mb-2">Support the zoo</h3>
              <p className="text-muted-foreground leading-relaxed">
                Your membership supports animal care, guest experiences, and future zoo growth.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
