import { Compass } from 'lucide-react'

export default function Explorer() {
  return (
    <section id="explorer" className="py-16 bg-background">
      <div className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="rounded-lg overflow-hidden shadow-lg h-64 lg:h-80 bg-muted">
            <img
              src="/assets/explorer-basecamp.jpg"
              alt="Zoo base camp and explorer map"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:pl-8">
            <div className="flex items-center gap-2 mb-4">
              <Compass size={20} className="text-accent shrink-0" aria-hidden />
              <span className="font-heading text-sm uppercase tracking-widest text-accent font-semibold">
                Zoo Explorer
              </span>
            </div>
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-foreground mb-4">
              Plan Your Route
            </h2>
            <p className="text-muted-foreground leading-relaxed mb-6">
              Use our interactive map to find exhibits, restrooms, dining, and more. Download the map
              or pick one up at the entrance. Stroller and wheelchair rentals available.
            </p>
            <a
              href="#map"
              className="font-heading text-sm font-semibold tracking-wider text-primary hover:text-secondary transition-colors inline-flex items-center gap-1"
            >
              Get Directions ▸
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
