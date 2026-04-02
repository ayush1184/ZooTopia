import { Link } from 'react-router-dom'
import {
  Clock3,
  MapPin,
  Ticket,
  Compass,
  Sparkles,
  ArrowRight,
  Trees,
  UtensilsCrossed,
  ShoppingBag,
  Car,
  Sun,
  Shirt,
} from 'lucide-react'

const visitStats = [
  { icon: Clock3, label: 'Hours', value: '9:00 AM – 6:00 PM' },
  { icon: MapPin, label: 'Location', value: 'Houston, Texas' },
  { icon: Ticket, label: 'Admission', value: 'Tickets at Entry' },
  { icon: Compass, label: 'Best For', value: 'Families & Groups' },
]

const visitGuide = [
  {
    icon: Trees,
    title: 'Animal exhibits',
    text: 'Explore animal habitats, discover different species, and enjoy a full day of zoo adventures at your own pace.',
    to: '/animals',
  },
  {
    icon: UtensilsCrossed,
    title: 'Food and snack stops',
    text: 'Plan for meal breaks, cold drinks, and snack stops throughout the day so your visit stays relaxed and fun.',
    to: '/food-stands',
  },
  {
    icon: ShoppingBag,
    title: 'Gift shop finds',
    text: 'Stop by the gift shop for souvenirs, keepsakes, and fun items to remember your zoo day.',
    to: '/gift-shop',
  },
]

const beforeYouArrive = [
  {
    icon: Car,
    title: 'Parking',
    text: 'Parking is available near the entrance, so arriving a little early can make the start of your visit easier.',
  },
  {
    icon: Sun,
    title: 'Best time to explore',
    text: 'Morning visits are usually cooler and more comfortable for walking through exhibits and outdoor areas.',
  },
  {
    icon: Shirt,
    title: 'What to bring',
    text: 'Comfortable shoes, sunscreen, and a water bottle will help you stay ready for a full day at the zoo.',
  },
]

export default function VisitPage() {
  return (
    <main className="min-h-screen bg-stone-50 text-stone-900">
      <section className="relative overflow-hidden border-b border-stone-200 bg-gradient-to-br from-stone-100 via-amber-50 to-lime-100">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute left-[-80px] top-10 h-56 w-56 rounded-full bg-amber-200/25 blur-3xl" />
          <div className="absolute right-[-40px] top-20 h-64 w-64 rounded-full bg-green-300/20 blur-3xl" />
          <div className="absolute bottom-[-80px] left-1/3 h-56 w-56 rounded-full bg-lime-200/20 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <p className="mb-4 text-sm font-semibold uppercase tracking-[0.18em] text-green-800">
                Make it a zoo day
              </p>

              <h1 className="max-w-4xl text-5xl font-extrabold leading-tight tracking-tight text-stone-900 md:text-6xl">
                Plan an unforgettable visit to Zootopia
              </h1>

              <p className="mt-6 max-w-2xl text-lg leading-8 text-stone-700">
                From incredible animals and immersive exhibits to family-friendly
                experiences, there is something exciting around every corner.
                Plan ahead and make the most of your day.
              </p>

              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  to="/tickets"
                  className="inline-flex items-center gap-2 rounded-xl bg-green-800 px-6 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-green-900"
                >
                  View Tickets
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <span className="rounded-full border border-stone-300 bg-white/90 px-4 py-2 text-sm font-medium text-stone-700">
                  Family-friendly fun
                </span>
                <span className="rounded-full border border-stone-300 bg-white/90 px-4 py-2 text-sm font-medium text-stone-700">
                  Animal encounters
                </span>
                <span className="rounded-full border border-stone-300 bg-white/90 px-4 py-2 text-sm font-medium text-stone-700">
                  Easy day planning
                </span>
              </div>
            </div>

            <div className="relative">
              <div className="rounded-3xl border border-stone-300 bg-white p-4 shadow-xl shadow-stone-300/30">
                <img
                  src="/zootopia_map.png"
                  alt="Map of H-Town Zootopia"
                  className="h-full w-full rounded-2xl object-cover"
                />
              </div>

              <div className="absolute -bottom-4 -left-4 hidden rounded-2xl bg-amber-100 px-4 py-3 shadow-lg md:block">
                <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                  <Sparkles className="h-4 w-4" />
                  Plan your day before you go
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-12 lg:px-10">
        <div className="grid gap-x-10 gap-y-8 md:grid-cols-2 xl:grid-cols-4">
          {visitStats.map((item) => {
            const Icon = item.icon
            return (
              <div key={item.label} className="border-b border-stone-300 pb-5">
                <div className="mb-3 inline-flex rounded-xl bg-green-100 p-3 text-green-800">
                  <Icon className="h-5 w-5" />
                </div>
                <p className="text-sm font-medium uppercase tracking-wide text-stone-500">
                  {item.label}
                </p>
                <p className="mt-2 text-xl font-bold text-stone-900 md:text-2xl">
                  {item.value}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-14 lg:px-10">
        <div className="rounded-3xl bg-gradient-to-r from-green-900 via-green-800 to-green-700 p-8 text-white shadow-lg">
          <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-amber-100">
                Visit tip
              </p>
              <h2 className="mt-3 text-3xl font-bold">
                Make the most of your zoo day
              </h2>
              <p className="mt-3 max-w-3xl text-base leading-7 text-stone-100">
                Arrive early, wear comfortable shoes, and leave room in your
                schedule for surprise favorites, snack breaks, and gift shop finds.
              </p>
            </div>

            <Link
              to="/tickets"
              className="inline-flex items-center justify-center rounded-xl bg-white px-5 py-3 text-sm font-semibold text-green-800 transition hover:bg-stone-100"
            >
              Get Tickets
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-14 lg:px-10">
        <div className="mb-10 max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-amber-800">
            What to expect
          </p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-stone-900">
            Explore the best parts of your zoo visit
          </h2>
          <p className="mt-4 text-base leading-8 text-stone-700">
            From animals and food stops to souvenirs at the end of the day,
            here are a few places you may want to plan into your visit.
          </p>
        </div>

        <div className="grid gap-10 lg:grid-cols-3">
          {visitGuide.map((item) => {
            const Icon = item.icon
            return (
              <Link key={item.title} to={item.to} className="group block">
                <div className="border-b border-stone-300 pb-6 transition group-hover:border-green-700">
                  <div className="mb-4 inline-flex rounded-2xl bg-amber-50 p-3 text-amber-800">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-2xl font-bold text-stone-900">
                    {item.title}
                  </h3>
                  <p className="mt-3 leading-7 text-stone-700">{item.text}</p>
                  <p className="mt-4 text-sm font-semibold text-green-800">
                    Explore this area →
                  </p>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="border-t border-stone-200 bg-white">
        <div className="mx-auto max-w-7xl px-6 py-16 lg:px-10">
          <div className="mb-10 max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-green-800">
              Before you arrive
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-stone-900">
              A few simple things can make your visit smoother
            </h2>
            <p className="mt-4 text-base leading-8 text-stone-700">
              Planning just a little ahead can help your zoo day feel easier,
              more comfortable, and more fun from the moment you arrive.
            </p>
          </div>

          <div className="grid gap-10 md:grid-cols-3">
            {beforeYouArrive.map((item) => {
              const Icon = item.icon
              return (
                <div key={item.title}>
                  <div className="mb-4 inline-flex rounded-2xl bg-green-100 p-3 text-green-800">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-2xl font-bold text-stone-900">{item.title}</h3>
                  <p className="mt-3 leading-7 text-stone-700">{item.text}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>
    </main>
  )
}