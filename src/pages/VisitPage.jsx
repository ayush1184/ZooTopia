import { Clock3, MapPin, Ticket, Camera, Trees, IceCream, PawPrint, Compass } from 'lucide-react'

export default function VisitPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="relative overflow-hidden bg-gradient-to-br from-zoo-dark/80 via-zoo-dark/70 to-primary/60 text-white">
        <div className="max-w-7xl mx-auto px-4 py-16 md:py-24 relative z-10">
          <p className="text-sm uppercase tracking-[0.25em] text-secondary mb-4">
            Make It a Zoo Day
          </p>
          <h1 className="font-heading text-4xl md:text-6xl font-bold max-w-3xl leading-tight mb-5">
            Plan an unforgettable visit to H-Town Zootopia
          </h1>
          <p className="max-w-2xl text-sm md:text-base leading-7 text-zoo-dark-foreground/90 mb-8">
            From incredible animals and immersive exhibits to family-friendly experiences,
            there is something exciting around every corner. Plan ahead, explore more, and
            make the most of your day at the zoo.
          </p>

          <div className="flex flex-wrap gap-3">
            <a
              href="#tickets"
              className="px-5 py-3 rounded-sm bg-primary text-primary-foreground font-heading text-sm font-semibold tracking-wider hover:opacity-90 transition-opacity"
            >
              View Ticket Info
            </a>
            <a
              href="#highlights"
              className="px-5 py-3 rounded-sm border border-white/20 bg-white/10 text-zoo-dark-foreground font-heading text-sm font-semibold tracking-wider hover:bg-white/15 transition-colors"
            >
              Explore Highlights
            </a>
          </div>
        </div>

        <div className="absolute -right-16 -top-10 w-56 h-56 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute left-0 bottom-0 w-72 h-72 rounded-full bg-primary/20 blur-3xl" />
      </section>

      <section className="max-w-7xl mx-auto px-4 py-8 md:py-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <Clock3 className="text-primary mb-3" size={20} />
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-1">
              Hours
            </p>
            <h2 className="font-heading text-lg font-bold">9:00 AM – 6:00 PM</h2>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <MapPin className="text-primary mb-3" size={20} />
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-1">
              Location
            </p>
            <h2 className="font-heading text-lg font-bold">Houston, Texas</h2>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <Ticket className="text-primary mb-3" size={20} />
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-1">
              Admission
            </p>
            <h2 className="font-heading text-lg font-bold">Tickets at Entry</h2>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <Compass className="text-primary mb-3" size={20} />
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-1">
              Best For
            </p>
            <h2 className="font-heading text-lg font-bold">Families & Groups</h2>
          </div>
        </div>
      </section>

      <section id="highlights" className="max-w-7xl mx-auto px-4 py-8 md:py-10">
        <div className="mb-6">
          <p className="text-sm uppercase tracking-[0.2em] text-primary mb-2">
            Visit Highlights
          </p>
          <h2 className="font-heading text-3xl md:text-4xl font-bold">
            A day full of animals, discovery, and fun
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <article className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <PawPrint className="text-primary mb-4" size={22} />
            <h3 className="font-heading text-xl font-bold mb-3">Meet amazing animals</h3>
            <p className="text-muted-foreground leading-7">
              Explore animal exhibits across the zoo and get up close to fascinating species
              from a variety of habitats and environments.
            </p>
          </article>

          <article className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <Camera className="text-primary mb-4" size={22} />
            <h3 className="font-heading text-xl font-bold mb-3">Capture memorable moments</h3>
            <p className="text-muted-foreground leading-7">
              From favorite exhibits to family photos, there are plenty of opportunities to
              make lasting memories throughout your visit.
            </p>
          </article>

          <article className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <Trees className="text-primary mb-4" size={22} />
            <h3 className="font-heading text-xl font-bold mb-3">Explore at your own pace</h3>
            <p className="text-muted-foreground leading-7">
              Whether you want a full day adventure or a shorter visit, the zoo offers a
              flexible experience for guests of all ages.
            </p>
          </article>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 py-8 md:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-6">
          <div className="rounded-2xl border border-border bg-card p-8 shadow-sm">
            <p className="text-sm uppercase tracking-[0.2em] text-primary mb-2">
              Suggested Zoo Day
            </p>
            <h2 className="font-heading text-3xl font-bold mb-5">
              A simple way to plan your visit
            </h2>

            <div className="space-y-5">
              <div className="flex gap-4">
                <div className="w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-semibold shrink-0">
                  1
                </div>
                <div>
                  <h3 className="font-medium text-foreground">Arrive early</h3>
                  <p className="text-sm text-muted-foreground leading-6">
                    Start your day early to beat the crowds, enjoy cooler weather, and have
                    more time to explore your favorite exhibits.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-semibold shrink-0">
                  2
                </div>
                <div>
                  <h3 className="font-medium text-foreground">Visit your top exhibits first</h3>
                  <p className="text-sm text-muted-foreground leading-6">
                    Head to the animals or enclosures you are most excited about first, then
                    take your time exploring the rest of the zoo.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-semibold shrink-0">
                  3
                </div>
                <div>
                  <h3 className="font-medium text-foreground">Take a snack break</h3>
                  <p className="text-sm text-muted-foreground leading-6">
                    Pause midday to rest, grab refreshments, and recharge before continuing
                    your adventure.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-semibold shrink-0">
                  4
                </div>
                <div>
                  <h3 className="font-medium text-foreground">Enjoy the full experience</h3>
                  <p className="text-sm text-muted-foreground leading-6">
                    Take photos, explore new areas, and leave room for surprises along the
                    way. The best zoo days are the ones you do not rush through.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-8 shadow-sm flex flex-col justify-between">
            <div>
              <IceCream className="text-primary mb-4" size={24} />
              <p className="text-sm uppercase tracking-[0.2em] text-primary mb-2">
                Good to Know
              </p>
              <h2 className="font-heading text-2xl font-bold mb-4">
                Make your visit even better
              </h2>
              <p className="text-muted-foreground leading-7 mb-6">
                Wear comfortable shoes, bring water, and plan for plenty of walking. A little
                preparation goes a long way toward making your day more enjoyable.
              </p>
            </div>

            <div className="rounded-xl bg-muted p-5">
              <p className="text-sm font-medium text-foreground mb-2">Quick tip</p>
              <p className="text-sm text-muted-foreground leading-6">
                Check the animals page before you arrive so you can plan which exhibits you
                want to visit first.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="tickets" className="max-w-7xl mx-auto px-4 py-8 md:py-10">
        <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-2">
            <div className="p-8 md:p-10">
              <p className="text-sm uppercase tracking-[0.2em] text-primary mb-2">
                Tickets & Admission
              </p>
              <h2 className="font-heading text-3xl font-bold mb-4">
                Everything you need before you arrive
              </h2>
              <p className="text-muted-foreground leading-7 mb-6">
                Admission information is easy to access so visitors can plan ahead with
                confidence. Ticketing features may continue to expand as the site develops.
              </p>

              <div className="space-y-3 text-sm text-muted-foreground">
                <p>
                  <span className="font-medium text-foreground">General admission:</span>{' '}
                  Available at the entrance
                </p>
                <p>
                  <span className="font-medium text-foreground">Group visits:</span>{' '}
                  Great for families, schools, and community outings
                </p>
                <p>
                  <span className="font-medium text-foreground">Future updates:</span>{' '}
                  Online ticket features may be added later
                </p>
              </div>
            </div>

            <div className="bg-zoo-dark text-zoo-dark-foreground p-8 md:p-10 flex items-center">
              <div>
                <p className="text-sm uppercase tracking-[0.2em] text-secondary mb-2">
                  Planning Tip
                </p>
                <h3 className="font-heading text-2xl font-bold mb-4">
                  The earlier you plan, the more you can enjoy
                </h3>
                <p className="leading-7 text-zoo-dark-foreground/90">
                  Picking your must-see exhibits, arriving early, and planning a few breaks
                  can turn a regular visit into a really memorable zoo day.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}