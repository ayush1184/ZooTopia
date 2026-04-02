import { useState } from 'react'
import { HeartHandshake, PawPrint, Apple, ShieldPlus, Sparkles } from 'lucide-react'

const donationOptions = [
  { id: '25', amount: 25, label: '$25', impact: 'Provides enrichment materials for animals.' },
  { id: '50', amount: 50, label: '$50', impact: 'Helps support daily nutrition and feeding.' },
  { id: '100', amount: 100, label: '$100', impact: 'Contributes to habitat care and maintenance.' },
  { id: '250', amount: 250, label: '$250', impact: 'Supports veterinary supplies and wellness checks.' },
]

const impactCards = [
  {
    icon: PawPrint,
    title: 'Animal Care',
    text: 'Donations help support daily care, enrichment, and a healthy environment for the animals.',
  },
  {
    icon: Apple,
    title: 'Nutrition',
    text: 'Your support helps provide meals, feeding supplies, and nutrition planning across the zoo.',
  },
  {
    icon: ShieldPlus,
    title: 'Veterinary Support',
    text: 'Contributions help strengthen animal wellness through ongoing health and care resources.',
  },
]

export default function DonatePage() {
  const [selectedAmount, setSelectedAmount] = useState('50')
  const [customAmount, setCustomAmount] = useState('')

  const displayAmount =
    selectedAmount === 'custom' ? customAmount || '0' : selectedAmount

  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="relative overflow-hidden text-white">
        <div className="absolute inset-0">
          <img
            src="/assets/pexels-jdgromov-6769655.jpg"
            alt="Zoo visitors enjoying a day at H-Town Zootopia"
            className="h-full w-full object-cover object-[center_35%]"
          />
          <div className="absolute inset-0 bg-black/60" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/15" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 h-[360px] md:h-[420px] flex items-center">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm font-medium mb-5 backdrop-blur-sm ring-1 ring-white/15">
              <HeartHandshake size={16} />
              Support the Zoo
            </div>

            <h1 className="font-heading text-4xl md:text-5xl font-bold mb-5">
              Make a donation that helps H-Town Zootopia grow
            </h1>

            <p className="text-white/90 text-lg leading-relaxed">
              Every contribution helps support animal care, habitat improvements, education,
              and guest experiences throughout the zoo.
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 py-12 md:py-16">
        <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] items-start">
          <div>
            <div className="mb-8">
              <p className="text-sm uppercase tracking-[0.2em] text-primary mb-2">
                Choose an amount
              </p>
              <h2 className="font-heading text-3xl font-bold mb-3">
                Select your donation
              </h2>
              <p className="text-muted-foreground leading-7">
                Pick a suggested amount or enter a custom donation. Backend/payment hookup
                can be added later.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              {donationOptions.map((option) => {
                const active = selectedAmount === option.id

                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => {
                      setSelectedAmount(option.id)
                      setCustomAmount('')
                    }}
                    className={`rounded-2xl border p-5 text-left transition-all shadow-sm ${
                      active
                        ? 'border-primary ring-2 ring-primary/20 bg-card'
                        : 'border-border bg-card hover:border-primary/40 hover:shadow-md'
                    }`}
                  >
                    <div className="font-heading text-2xl font-bold mb-2">{option.label}</div>
                    <p className="text-sm text-muted-foreground leading-6">{option.impact}</p>
                  </button>
                )
              })}
            </div>

            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm mb-8">
              <div className="flex items-center gap-3 mb-4">
                <Sparkles className="text-primary" size={20} />
                <h3 className="font-heading text-xl font-bold">Custom Amount</h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedAmount('custom')}
                className={`mb-4 inline-flex items-center rounded-full px-4 py-2 text-sm font-medium transition ${
                  selectedAmount === 'custom'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-foreground hover:bg-muted/80'
                }`}
              >
                Enter custom donation
              </button>

              <div>
                <label
                  htmlFor="custom-amount"
                  className="block text-sm font-medium text-foreground mb-2"
                >
                  Custom donation amount
                </label>
                <input
                  id="custom-amount"
                  type="number"
                  min="1"
                  placeholder="Enter amount"
                  value={customAmount}
                  onChange={(e) => {
                    setSelectedAmount('custom')
                    setCustomAmount(e.target.value)
                  }}
                  className="w-full md:max-w-sm px-4 py-3 rounded-sm border border-border bg-background text-foreground focus:ring-2 focus:ring-ring focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <p className="text-sm uppercase tracking-[0.2em] text-primary mb-2">
                Where your donation helps
              </p>
              <h2 className="font-heading text-3xl font-bold mb-6">
                Your support makes a difference
              </h2>

              <div className="grid gap-5 md:grid-cols-3">
                {impactCards.map((card) => {
                  const Icon = card.icon
                  return (
                    <div
                      key={card.title}
                      className="rounded-2xl border border-border bg-card p-6 shadow-sm"
                    >
                      <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-4">
                        <Icon size={22} />
                      </div>
                      <h3 className="font-heading text-xl font-semibold mb-2">{card.title}</h3>
                      <p className="text-muted-foreground leading-relaxed">{card.text}</p>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          <aside className="lg:sticky lg:top-24">
            <div className="rounded-3xl border border-border bg-card shadow-sm overflow-hidden">
              <div className="bg-muted/50 border-b border-border px-6 py-5">
                <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground mb-2">
                  Donation Summary
                </p>
                <h2 className="font-heading text-3xl font-bold">
                  ${displayAmount || '0'}
                </h2>
              </div>

              <div className="p-6">
                <p className="text-muted-foreground leading-7 mb-6">
                  Thank you for supporting H-Town Zootopia. Your donation helps fund care,
                  conservation, guest education, and future improvements across the zoo.
                </p>

                <div className="rounded-2xl border border-border bg-background p-5 mb-6">
                  <p className="text-sm text-muted-foreground mb-2">Selected donation</p>
                  <p className="font-heading text-2xl font-bold">
                    ${displayAmount || '0'}
                  </p>
                </div>

                <button
                  type="button"
                  className="w-full font-heading text-sm font-semibold tracking-wider px-5 py-3 rounded-sm bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
                >
                  Donate Now
                </button>

                <p className="text-xs text-muted-foreground mt-3 text-center">
                  Payment integration can be connected later.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </main>
  )
}