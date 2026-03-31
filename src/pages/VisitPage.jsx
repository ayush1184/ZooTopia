import { Link } from 'react-router-dom'
import {
  Clock3,
  MapPin,
  Ticket,
  Camera,
  Trees,
  PawPrint,
  Compass,
} from 'lucide-react'

export default function VisitPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">

      {/* HERO (CLEAN VERSION) */}
      <section className="bg-background border-b border-border py-16 md:py-20">
        <div className="max-w-7xl mx-auto px-4">
          <p className="text-sm tracking-wide text-primary mb-3">
            MAKE IT A ZOO DAY
          </p>

          <h1 className="text-4xl md:text-5xl font-bold mb-6">
            Plan an unforgettable visit to H-Town Zootopia
          </h1>

          <p className="max-w-2xl text-muted-foreground mb-8">
            From incredible animals and immersive exhibits to family-friendly
            experiences, there is something exciting around every corner.
            Plan ahead and make the most of your day.
          </p>

          <Link
            to="/visit" // change to /tickets later
            className="inline-block bg-primary text-white px-6 py-3 rounded-md font-semibold hover:opacity-90 transition"
          >
            View Tickets
          </Link>
        </div>
      </section>

      {/* INFO CARDS */}
      <section className="max-w-7xl mx-auto px-4 py-8 md:py-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <Clock3 className="text-primary mb-3" size={20} />
            <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">
              Hours
            </p>
            <h2 className="font-bold">9:00 AM – 6:00 PM</h2>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <MapPin className="text-primary mb-3" size={20} />
            <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">
              Location
            </p>
            <h2 className="font-bold">Houston, Texas</h2>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <Ticket className="text-primary mb-3" size={20} />
            <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">
              Admission
            </p>
            <h2 className="font-bold">Tickets at Entry</h2>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <Compass className="text-primary mb-3" size={20} />
            <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">
              Best For
            </p>
            <h2 className="font-bold">Families & Groups</h2>
          </div>
        </div>
      </section>

      {/* HIGHLIGHTS */}
      <section className="max-w-7xl mx-auto px-4 py-8 md:py-10">
        <div className="mb-6">
          <p className="text-sm uppercase tracking-wide text-primary mb-2">
            Visit Highlights
          </p>
          <h2 className="text-3xl md:text-4xl font-bold">
            A day full of animals, discovery, and fun
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <article className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <PawPrint className="text-primary mb-4" size={22} />
            <h3 className="text-xl font-bold mb-2">Meet amazing animals</h3>
            <p className="text-muted-foreground">
              Explore exhibits and get up close to fascinating species.
            </p>
          </article>

          <article className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <Camera className="text-primary mb-4" size={22} />
            <h3 className="text-xl font-bold mb-2">Capture memories</h3>
            <p className="text-muted-foreground">
              Take photos and enjoy memorable moments throughout your visit.
            </p>
          </article>

          <article className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <Trees className="text-primary mb-4" size={22} />
            <h3 className="text-xl font-bold mb-2">Explore freely</h3>
            <p className="text-muted-foreground">
              Enjoy a flexible experience whether you stay all day or just a few hours.
            </p>
          </article>
        </div>
      </section>

      {/* PLAN SECTION */}
      <section className="max-w-7xl mx-auto px-4 py-8 md:py-10">
        <div className="rounded-xl border border-border bg-card p-8 shadow-sm">
          <p className="text-sm uppercase tracking-wide text-primary mb-2">
            Suggested Zoo Day
          </p>
          <h2 className="text-3xl font-bold mb-6">
            A simple way to plan your visit
          </h2>

          <div className="space-y-5">
            <div>
              <h3 className="font-semibold">1. Arrive early</h3>
              <p className="text-sm text-muted-foreground">
                Beat the crowds and enjoy cooler weather.
              </p>
            </div>

            <div>
              <h3 className="font-semibold">2. Visit top exhibits first</h3>
              <p className="text-sm text-muted-foreground">
                Start with what you’re most excited about.
              </p>
            </div>

            <div>
              <h3 className="font-semibold">3. Take a break</h3>
              <p className="text-sm text-muted-foreground">
                Rest and recharge before continuing your visit.
              </p>
            </div>

            <div>
              <h3 className="font-semibold">4. Enjoy the full experience</h3>
              <p className="text-sm text-muted-foreground">
                Take your time and explore everything.
              </p>
            </div>
          </div>
        </div>
      </section>

    </main>
  )
}