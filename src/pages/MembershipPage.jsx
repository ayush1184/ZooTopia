import { useMemo, useState } from 'react'
import { Check, Crown, Sparkles, Shield, Ticket } from 'lucide-react'

const plans = [
  {
    id: 'explorer',
    name: 'Wildlife Explorer',
    badge: 'Best for Kids',
    icon: Sparkles,
    accent: 'bg-emerald-100 text-emerald-700',
    price: '$68',
    oldPrice: '$78',
    description:
      'A fun starter membership for younger wildlife fans and first-time zoo members.',
    includes: [
      'Unlimited general admission',
      'Member-only digital updates',
      'Discount on select food and gift items',
      'Access to seasonal family activities',
    ],
    notes: 'Great for children and young wildlife lovers.',
  },
  {
    id: 'resident',
    name: 'Resident Premium',
    badge: 'Most Popular',
    icon: Ticket,
    accent: 'bg-amber-100 text-amber-700',
    price: '$134',
    oldPrice: '$144',
    description:
      'Perfect for local guests who want year-round admission and flexible zoo visits.',
    includes: [
      'Unlimited admission all year',
      'No blackout dates',
      'Discounts on food and merchandise',
      'Priority access to select events',
    ],
    notes: 'Ideal for regular visitors and local families.',
  },
  {
    id: 'protector',
    name: 'Wildlife Protector',
    badge: 'Premium Pick',
    icon: Shield,
    accent: 'bg-orange-100 text-orange-700',
    price: '$174',
    oldPrice: '$184',
    description:
      'A premium package with stronger perks for members who want added value and benefits.',
    includes: [
      'Unlimited admission',
      'One complimentary guest pass',
      'Enhanced member discounts',
      'Early access to selected zoo experiences',
    ],
    notes: 'Best for members who visit often and want more perks.',
  },
  {
    id: 'champion',
    name: 'Wildlife Champion',
    badge: 'Top Tier',
    icon: Crown,
    accent: 'bg-purple-100 text-purple-700',
    price: '$229',
    oldPrice: '$249',
    description:
      'Our highest-level package with premium benefits and the strongest support for the zoo.',
    includes: [
      'Unlimited admission with top-tier perks',
      'Multiple guest passes',
      'Largest discount package',
      'Exclusive member appreciation perks',
    ],
    notes: 'Best overall value for dedicated supporters.',
  },
]

export default function MembershipPage() {
  const [selectedPlan, setSelectedPlan] = useState(plans[1].id)

  const activePlan = useMemo(
    () => plans.find((plan) => plan.id === selectedPlan) || plans[0],
    [selectedPlan]
  )

  return (
    <div className="min-h-screen bg-background text-foreground">
    <section className="bg-background border-b border-border text-foreground">
        <div className="max-w-7xl mx-auto px-4 py-16 md:py-20">
          <div className="max-w-3xl">
            <p className="uppercase tracking-[0.3em] text-sm text-secondary mb-4">
              Membership Packages
            </p>
            <h1 className="font-heading text-4xl md:text-5xl font-bold leading-tight mb-5">
              Pick the membership that fits your zoo adventure
            </h1>
            <p className="text-muted-foreground text-lg leading-relaxed">
              Explore membership options with year-round admission, savings, and special
              member perks. Choose a package below to preview details.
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
                For now, users can
                click through and preview each membership option.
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
                    className={`text-left rounded-2xl border p-6 transition-all shadow-sm ${
                      isActive
                        ? 'border-primary ring-2 ring-primary/20 bg-card'
                        : 'border-border bg-card hover:border-primary/40 hover:shadow-md'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${plan.accent}`}>
                        <Icon size={15} />
                        <span>{plan.badge}</span>
                      </div>

                      {isActive && (
                        <span className="text-xs font-semibold text-primary uppercase tracking-wider">
                          Selected
                        </span>
                      )}
                    </div>

                    <h3 className="font-heading text-2xl font-bold mb-2">{plan.name}</h3>
                    <p className="text-muted-foreground leading-relaxed mb-5">
                      {plan.description}
                    </p>

                    <div className="flex items-end gap-3 mb-5">
                      <span className="text-3xl font-bold text-foreground">{plan.price}</span>
                      <span className="text-lg text-muted-foreground line-through">
                        {plan.oldPrice}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {plan.includes.slice(0, 2).map((item) => (
                        <div key={item} className="flex items-start gap-2 text-sm">
                          <Check size={16} className="mt-0.5 text-primary shrink-0" />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          <aside className="lg:sticky lg:top-24">
            <div className="rounded-3xl border border-border bg-card shadow-sm overflow-hidden">
              <div className="bg-muted/50 border-b border-border px-6 py-5">
                <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground mb-2">
                  Selected Package
                </p>
                <h2 className="font-heading text-3xl font-bold">{activePlan.name}</h2>
              </div>

              <div className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${activePlan.accent}`}>
                    {(() => {
                      const ActiveIcon = activePlan.icon
                      return <ActiveIcon size={15} />
                    })()}
                    {activePlan.badge}
                  </span>
                </div>

                <p className="text-muted-foreground leading-relaxed mb-6">
                  {activePlan.description}
                </p>

                <div className="rounded-2xl bg-muted/50 border border-border p-5 mb-6">
                  <p className="text-sm text-muted-foreground mb-2">Current package price</p>
                  <div className="flex items-end gap-3">
                    <span className="text-4xl font-bold">{activePlan.price}</span>
                    <span className="text-lg text-muted-foreground line-through">
                      {activePlan.oldPrice}
                    </span>
                  </div>
                </div>

                <div className="mb-6">
                  <h3 className="font-heading text-lg font-semibold mb-3">Included benefits</h3>
                  <div className="space-y-3">
                    {activePlan.includes.map((item) => (
                      <div key={item} className="flex items-start gap-3">
                        <Check size={18} className="mt-0.5 text-primary shrink-0" />
                        <span className="leading-relaxed">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-border bg-background p-4 mb-6">
                  <p className="text-sm text-muted-foreground mb-1">Why choose this plan?</p>
                  <p className="font-medium">{activePlan.notes}</p>
                </div>

                <button
                  type="button"
                  className="w-full font-heading text-sm font-semibold tracking-wider px-5 py-3 rounded-sm bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
                >
                  Choose {activePlan.name}
                </button>

                <p className="text-xs text-muted-foreground mt-3 text-center">
                </p>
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
              Membership makes repeat visits easier, adds special savings, and gives guests a
              more connected experience with the zoo throughout the year.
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