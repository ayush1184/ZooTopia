import { useMemo, useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Check, Crown, Sparkles, Shield, Ticket } from 'lucide-react'
import { apiUrl } from '../apiBase'
import { useStoredUser } from '../hooks/useStoredUser'
import { MEMBERSHIP_CHANGED_EVENT } from '../ticketCart'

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

/** Aligns with server tier names (Silver < Gold < Platinum). */
function membershipRank(name) {
  if (!name) return 0
  const s = String(name).toLowerCase()
  if (s.includes('platinum')) return 3
  if (s.includes('gold')) return 2
  if (s.includes('silver')) return 1
  return 0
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
  const catalogPrice = row.price != null ? Number(row.price) : 0
  return {
    id,
    membership_type_id: row.membership_type_id,
    name: row.name,
    catalogPrice,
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
  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedPlan, setSelectedPlan] = useState(null)
  const user = useStoredUser()
  const [purchaseBusy, setPurchaseBusy] = useState(false)
  const [purchaseError, setPurchaseError] = useState(null)
  const [currentCatalogPrice, setCurrentCatalogPrice] = useState(null)
  const [currentTierName, setCurrentTierName] = useState(null)
  const [refreshNonce, setRefreshNonce] = useState(0)
  const quietRefreshRef = useRef(false)
  /** Bottom toast after a successful purchase */
  const [toast, setToast] = useState(null)

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 5500)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    let cancelled = false
    async function load() {
      const quiet = quietRefreshRef.current
      quietRefreshRef.current = false
      if (!quiet) setLoading(true)
      try {
        const [res, memRes] = await Promise.all([
          fetch('/api/membership-types', { credentials: 'include' }),
          user?.customer_id != null
            ? fetch('/api/membership', { credentials: 'include' })
            : Promise.resolve(null),
        ])
        if (cancelled) return
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          setError(data.error || 'Failed to load membership options')
          setPlans([])
          setCurrentCatalogPrice(null)
          setCurrentTierName(null)
          return
        }
        const data = await res.json()
        const rows = Array.isArray(data) ? data : []
        const enriched = rows.map((row, i) => enrichRow(row, i))

        let catalog = null
        let tierName = null
        if (memRes && memRes.ok) {
          const memData = await memRes.json().catch(() => [])
          const list = Array.isArray(memData) ? memData : []
          const latest = list[0]
          if (latest?.membership_tier) {
            tierName = String(latest.membership_tier)
            const match = enriched.find((p) => p.name === tierName)
            if (match != null && Number.isFinite(match.catalogPrice)) {
              catalog = match.catalogPrice
            } else {
              const cr = membershipRank(latest.membership_tier)
              const ranked = enriched.filter((p) => {
                const r = membershipRank(p.name)
                return r > 0 && r <= cr
              })
              if (ranked.length > 0) {
                catalog = Math.max(...ranked.map((p) => p.catalogPrice))
              } else if (latest.price != null) {
                catalog = Number(latest.price)
              }
            }
          }
        }

        setPlans(enriched)
        setCurrentCatalogPrice(catalog)
        setCurrentTierName(tierName)
        setError(null)
        if (enriched.length > 0) {
          setSelectedPlan((prev) => {
            const firstUpgrade = enriched.find(
              (p) => catalog == null || p.catalogPrice > catalog,
            )
            const pick = firstUpgrade ?? enriched[enriched.length - 1]
            if (prev != null) {
              const prevPlan = enriched.find((p) => p.id === prev)
              if (
                prevPlan &&
                (catalog == null || prevPlan.catalogPrice > catalog)
              ) {
                return prev
              }
            }
            return pick.id
          })
        }
      } catch {
        if (!cancelled) {
          setError('Unable to reach server.')
          setPlans([])
          setCurrentCatalogPrice(null)
          setCurrentTierName(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [user?.customer_id, refreshNonce])

  const activePlan = useMemo(() => {
    if (plans.length === 0) return null
    return plans.find((plan) => plan.id === selectedPlan) || plans[0]
  }, [plans, selectedPlan])

  const activePlanLocked = useMemo(() => {
    if (!activePlan || currentCatalogPrice == null) return false
    return activePlan.catalogPrice <= currentCatalogPrice
  }, [activePlan, currentCatalogPrice])

  const dueTodayAmount = useMemo(() => {
    if (!activePlan) return null
    if (currentCatalogPrice == null) return activePlan.catalogPrice
    if (activePlan.catalogPrice <= currentCatalogPrice) return null
    return activePlan.catalogPrice - currentCatalogPrice
  }, [activePlan, currentCatalogPrice])

  async function handlePurchaseMembership() {
    if (!activePlan?.membership_type_id) return
    const purchasedName = activePlan.name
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
      const charged =
        data.amount_charged != null && Number.isFinite(Number(data.amount_charged))
          ? Number(data.amount_charged)
          : null
      setToast({
        kind: 'success',
        message:
          charged != null
            ? `Membership complete. You are now enrolled in ${purchasedName}. Charged ${formatPriceUsd(charged)}.`
            : `Membership complete. You are now enrolled in ${purchasedName}.`,
      })
      window.dispatchEvent(new Event(MEMBERSHIP_CHANGED_EVENT))
      quietRefreshRef.current = true
      setRefreshNonce((n) => n + 1)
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
                const isLocked =
                  currentCatalogPrice != null && plan.catalogPrice <= currentCatalogPrice

                return (
                  <button
                    key={plan.id}
                    type="button"
                    disabled={isLocked}
                    onClick={() => {
                      if (!isLocked) setSelectedPlan(plan.id)
                    }}
                    className={`group text-left rounded-2xl border overflow-hidden transition-all shadow-sm ${
                      isLocked
                        ? 'opacity-60 cursor-not-allowed border-border bg-muted/30'
                        : isActive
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

                      <div className="flex flex-wrap items-end gap-3 mb-5">
                        <span className="text-3xl font-bold text-foreground">{plan.priceLabel}</span>
                        {isLocked && (
                          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            {plan.name === currentTierName ? 'Your plan' : 'Lower tier'}
                          </span>
                        )}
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

                {currentCatalogPrice != null && currentTierName && (
                  <p className="text-sm text-muted-foreground mb-4">
                    Your membership: <span className="font-medium text-foreground">{currentTierName}</span>
                  </p>
                )}

                <div className="rounded-2xl bg-muted/50 border border-border p-5 mb-6">
                  <p className="text-sm text-muted-foreground mb-2">
                    {currentCatalogPrice != null && !activePlanLocked
                      ? 'Due today (upgrade difference)'
                      : 'Current package price'}
                  </p>
                  <div className="flex flex-wrap items-end gap-3">
                    {activePlanLocked ? (
                      <span className="text-2xl font-bold text-muted-foreground">—</span>
                    ) : (
                      <>
                        <span className="text-4xl font-bold">
                          {formatPriceUsd(
                            dueTodayAmount != null ? dueTodayAmount : activePlan.catalogPrice,
                          )}
                        </span>
                        {currentCatalogPrice != null && dueTodayAmount != null && dueTodayAmount > 0 && (
                          <span className="text-sm text-muted-foreground line-through pb-1">
                            {activePlan.priceLabel} full
                          </span>
                        )}
                      </>
                    )}
                  </div>
                  {currentCatalogPrice != null && !activePlanLocked && dueTodayAmount != null && (
                    <p className="text-xs text-muted-foreground mt-2">
                      Full price for this tier is {activePlan.priceLabel}; you pay only the difference from your
                      current tier.
                    </p>
                  )}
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
                    disabled={purchaseBusy || activePlanLocked}
                    className="block w-full text-center font-heading text-sm font-semibold tracking-wider px-5 py-3 rounded-sm bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50"
                  >
                    {purchaseBusy
                      ? 'Processing…'
                      : activePlanLocked
                        ? 'Already at or above this tier'
                        : currentCatalogPrice != null
                          ? `Upgrade — ${formatPriceUsd(dueTodayAmount ?? activePlan.catalogPrice)}`
                          : `Purchase ${activePlan.name}`}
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

      {toast && (
        <div
          className={`fixed bottom-6 left-1/2 z-[100] w-[min(24rem,calc(100%-2rem))] -translate-x-1/2 rounded-lg border px-4 py-3 text-sm shadow-lg animate-fade-in ${
            toast.kind === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
              : 'border-red-200 bg-red-50 text-red-950'
          }`}
          role="status"
          aria-live="polite"
        >
          <p>{toast.message}</p>
        </div>
      )}
    </div>
  )
}
