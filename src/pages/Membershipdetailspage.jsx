import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  Crown,
  Shield,
  Sparkles,
  Ticket,
} from 'lucide-react'

const plans = [
  {
    id: 'explorer',
    name: 'Wildlife Explorer',
    badge: 'Best for Kids',
    icon: Sparkles,
    accent: 'bg-emerald-100 text-emerald-700',
    price: '$68',
    oldPrice: '$78',
    image: '/assets/jan-rey-gaitera-z7sqJdRf0hY-unsplash.jpg',
    imageAlt: 'tiger at the zoo',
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
    image: '/assets/nico-knaack-uKI-UI7x8tw-unsplash.jpg',
    imageAlt: 'Lemurs at the zoo',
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
    image: '/assets/lukas-w-e3mu-MTj7Xk-unsplash.jpg',
    imageAlt: 'Wildlife at the zoo',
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
    image: '/assets/dusan-veverkolog-570R0_VrFNw-unsplash.jpg',
    imageAlt: 'Red panda at the zoo',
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

function formatDate(date) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

function addOneYearMinusOneDay(dateString) {
  const start = new Date(`${dateString}T00:00:00`)
  const end = new Date(start)
  end.setFullYear(end.getFullYear() + 1)
  end.setDate(end.getDate() - 1)
  return end
}

export default function MemberDetailPage() {
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()

  const today = useMemo(() => new Date().toISOString().split('T')[0], [])

  const passedPlan = location.state?.plan

  const activePlan = useMemo(() => {
    if (passedPlan) return passedPlan
    return plans.find((plan) => plan.id === id) || plans[0]
  }, [id, passedPlan])

  const ActiveIcon = activePlan?.icon || Ticket

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    cardNumber: '',
    startDate: today,
    agree: false,
  })

  const [errors, setErrors] = useState({})
  const [purchaseData, setPurchaseData] = useState(null)

  useEffect(() => {
    if (!activePlan) return
    const saved = localStorage.getItem(`membership_purchase_${activePlan.id}`)
    if (saved) {
      const parsed = JSON.parse(saved)
      setPurchaseData(parsed)
      setFormData((prev) => ({
        ...prev,
        fullName: parsed.fullName || '',
        email: parsed.email || '',
        startDate: parsed.startDate || today,
      }))
    }
  }, [activePlan, today])

  if (!activePlan) {
    return (
      <div className="min-h-screen bg-background text-foreground px-4 py-16">
        <div className="max-w-4xl mx-auto rounded-3xl border border-border bg-card p-8 shadow-sm">
          <h1 className="font-heading text-3xl font-bold mb-3">Membership not found</h1>
          <p className="text-muted-foreground mb-6">
            We couldn’t find that membership package.
          </p>
          <button
            type="button"
            onClick={() => navigate('/membership')}
            className="font-heading text-sm font-semibold tracking-wider px-5 py-3 rounded-sm bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
          >
            Back to Memberships
          </button>
        </div>
      </div>
    )
  }

  const startDateObj = new Date(`${formData.startDate}T00:00:00`)
  const endDateObj = addOneYearMinusOneDay(formData.startDate)

  function handleChange(event) {
    const { name, value, type, checked } = event.target
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  function validateForm() {
    const nextErrors = {}

    if (!formData.fullName.trim()) {
      nextErrors.fullName = 'Please enter your full name.'
    }

    if (!formData.email.trim()) {
      nextErrors.email = 'Please enter your email address.'
    } else if (!formData.email.includes('@')) {
      nextErrors.email = 'Please enter a valid email address.'
    }

    if (!formData.cardNumber.trim()) {
      nextErrors.cardNumber = 'Please enter your card number.'
    } else if (formData.cardNumber.replace(/\s/g, '').length < 12) {
      nextErrors.cardNumber = 'Please enter a valid card number.'
    }

    if (!formData.startDate) {
      nextErrors.startDate = 'Please choose a membership start date.'
    }

    if (!formData.agree) {
      nextErrors.agree = 'Please confirm the membership terms.'
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  function handlePurchase(event) {
    event.preventDefault()

    if (!validateForm()) return

    const savedPurchase = {
      planId: activePlan.id,
      planName: activePlan.name,
      fullName: formData.fullName,
      email: formData.email,
      price: activePlan.price,
      startDate: formData.startDate,
      endDate: endDateObj.toISOString(),
      purchasedAt: new Date().toISOString(),
      confirmationNumber: `ZT-${Date.now().toString().slice(-8)}`,
    }

    localStorage.setItem(
      `membership_purchase_${activePlan.id}`,
      JSON.stringify(savedPurchase)
    )
    setPurchaseData(savedPurchase)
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
          <Link
            to="/membership"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors mb-6"
          >
            <ArrowLeft size={16} />
            Back to memberships
          </Link>

          <div className="max-w-3xl">
            <p className="uppercase tracking-[0.3em] text-sm text-secondary mb-4">
              Membership Details
            </p>

            <h1 className="font-heading text-4xl md:text-5xl font-bold leading-tight mb-5">
              Complete your {activePlan.name} membership
            </h1>

            <p className="text-muted-foreground text-lg leading-relaxed">
              Review your package, choose your membership start date, and complete your
              purchase below.
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 py-12 md:py-16">
        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.95fr] items-start">
          <div className="space-y-6">
            <div className="rounded-3xl border border-border bg-card shadow-sm overflow-hidden">
              <div className="relative h-72 w-full overflow-hidden">
                <img
                  src={activePlan.image}
                  alt={activePlan.imageAlt}
                  className="h-full w-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/15 to-transparent" />

                <div className="absolute top-5 left-5">
                  <div
                    className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold shadow-sm ${activePlan.accent}`}
                  >
                    <ActiveIcon size={15} />
                    <span>{activePlan.badge}</span>
                  </div>
                </div>

                <div className="absolute bottom-5 left-6 right-6">
                  <p className="text-sm uppercase tracking-[0.2em] text-white/85 mb-2">
                    Selected Package
                  </p>
                  <h2 className="font-heading text-3xl md:text-4xl font-bold text-white">
                    {activePlan.name}
                  </h2>
                </div>
              </div>

              <div className="p-6 md:p-7">
                <p className="text-muted-foreground leading-relaxed mb-6">
                  {activePlan.description}
                </p>

                <div className="grid gap-4 md:grid-cols-3 mb-6">
                  <div className="rounded-2xl bg-muted/50 border border-border p-5">
                    <p className="text-sm text-muted-foreground mb-2">Package price</p>
                    <div className="flex items-end gap-3">
                      <span className="text-3xl font-bold">{activePlan.price}</span>
                      <span className="text-base text-muted-foreground line-through">
                        {activePlan.oldPrice}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-background border border-border p-5">
                    <p className="text-sm text-muted-foreground mb-2">Starts</p>
                    <p className="font-semibold">{formatDate(startDateObj)}</p>
                  </div>

                  <div className="rounded-2xl bg-background border border-border p-5">
                    <p className="text-sm text-muted-foreground mb-2">Ends</p>
                    <p className="font-semibold">{formatDate(endDateObj)}</p>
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

                <div className="rounded-2xl border border-border bg-background p-4">
                  <p className="text-sm text-muted-foreground mb-1">Why choose this plan?</p>
                  <p className="font-medium">{activePlan.notes}</p>
                </div>
              </div>
            </div>

            {purchaseData && (
              <div className="rounded-3xl border border-emerald-200 bg-emerald-50 shadow-sm p-6 md:p-7">
                <div className="flex items-start gap-3 mb-4">
                  <CheckCircle2 size={24} className="text-emerald-700 mt-0.5 shrink-0" />
                  <div>
                    <h3 className="font-heading text-2xl font-bold text-emerald-900">
                      Purchase confirmed
                    </h3>
                    <p className="text-emerald-800 mt-2 leading-relaxed">
                      Thanks, {purchaseData.fullName}. Your {purchaseData.planName} membership
                      has been confirmed.
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl bg-white border border-emerald-100 p-4">
                    <p className="text-sm text-muted-foreground mb-1">Confirmation number</p>
                    <p className="font-semibold">{purchaseData.confirmationNumber}</p>
                  </div>

                  <div className="rounded-2xl bg-white border border-emerald-100 p-4">
                    <p className="text-sm text-muted-foreground mb-1">Membership price</p>
                    <p className="font-semibold">{purchaseData.price}</p>
                  </div>

                  <div className="rounded-2xl bg-white border border-emerald-100 p-4">
                    <p className="text-sm text-muted-foreground mb-1">Start date</p>
                    <p className="font-semibold">
                      {formatDate(new Date(`${purchaseData.startDate}T00:00:00`))}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-white border border-emerald-100 p-4">
                    <p className="text-sm text-muted-foreground mb-1">End date</p>
                    <p className="font-semibold">
                      {formatDate(new Date(purchaseData.endDate))}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <aside className="lg:sticky lg:top-24">
            <div className="rounded-3xl border border-border bg-card shadow-sm overflow-hidden">
              <div className="p-6 md:p-7 border-b border-border">
                <div className="flex items-center gap-3 mb-3">
                  <CalendarDays size={20} className="text-primary" />
                  <h2 className="font-heading text-2xl font-bold">Membership checkout</h2>
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  Enter your information below to activate your membership package.
                </p>
              </div>

              <form onSubmit={handlePurchase} className="p-6 md:p-7 space-y-5">
                <div>
                  <label className="block text-sm font-medium mb-2">Full name</label>
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    className="w-full rounded-2xl border border-border bg-background px-4 py-3 outline-none transition focus:border-primary"
                  />
                  {errors.fullName && (
                    <p className="text-sm text-red-600 mt-2">{errors.fullName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Email address</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Enter your email"
                    className="w-full rounded-2xl border border-border bg-background px-4 py-3 outline-none transition focus:border-primary"
                  />
                  {errors.email && (
                    <p className="text-sm text-red-600 mt-2">{errors.email}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Card number</label>
                  <input
                    type="text"
                    name="cardNumber"
                    value={formData.cardNumber}
                    onChange={handleChange}
                    placeholder="1234 5678 9012 3456"
                    className="w-full rounded-2xl border border-border bg-background px-4 py-3 outline-none transition focus:border-primary"
                  />
                  {errors.cardNumber && (
                    <p className="text-sm text-red-600 mt-2">{errors.cardNumber}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Membership start date</label>
                  <input
                    type="date"
                    name="startDate"
                    value={formData.startDate}
                    onChange={handleChange}
                    className="w-full rounded-2xl border border-border bg-background px-4 py-3 outline-none transition focus:border-primary"
                  />
                  {errors.startDate && (
                    <p className="text-sm text-red-600 mt-2">{errors.startDate}</p>
                  )}
                </div>

                <div className="rounded-2xl bg-muted/50 border border-border p-5">
                  <p className="text-sm text-muted-foreground mb-3">Order summary</p>

                  <div className="flex items-center justify-between gap-4 mb-2">
                    <span className="text-sm">Selected package</span>
                    <span className="font-semibold">{activePlan.name}</span>
                  </div>

                  <div className="flex items-center justify-between gap-4 mb-2">
                    <span className="text-sm">Start date</span>
                    <span className="font-semibold">{formatDate(startDateObj)}</span>
                  </div>

                  <div className="flex items-center justify-between gap-4 mb-4">
                    <span className="text-sm">End date</span>
                    <span className="font-semibold">{formatDate(endDateObj)}</span>
                  </div>

                  <div className="border-t border-border pt-4 flex items-end justify-between gap-4">
                    <span className="text-sm text-muted-foreground">Total</span>
                    <span className="text-3xl font-bold">{activePlan.price}</span>
                  </div>
                </div>

                <label className="flex items-start gap-3 rounded-2xl border border-border bg-background p-4">
                  <input
                    type="checkbox"
                    name="agree"
                    checked={formData.agree}
                    onChange={handleChange}
                    className="mt-1"
                  />
                  <span className="text-sm text-muted-foreground leading-relaxed">
                    I understand this membership begins on the selected date and remains
                    active for one year.
                  </span>
                </label>

                {errors.agree && <p className="text-sm text-red-600 -mt-2">{errors.agree}</p>}

                <button
                  type="submit"
                  className="w-full font-heading text-sm font-semibold tracking-wider px-5 py-3 rounded-sm bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
                >
                  Confirm Purchase
                </button>
              </form>
            </div>
          </aside>
        </div>
      </section>
    </div>
  )
}