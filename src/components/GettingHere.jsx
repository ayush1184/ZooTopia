import { Car, MapPin } from 'lucide-react'

export default function GettingHere() {
  return (
    <section id="visit" className="py-16 bg-muted">
      <div className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="lg:order-2 rounded-lg overflow-hidden shadow-lg h-64 lg:h-80 bg-background flex items-center justify-center">
            <span className="text-muted-foreground text-sm">Parking / transit map placeholder</span>
          </div>
          <div className="lg:pl-0 lg:pr-8">
            <div className="flex items-center gap-2 mb-4">
              <Car size={20} className="text-accent shrink-0" aria-hidden />
              <span className="font-heading text-sm uppercase tracking-widest text-accent font-semibold">
                Getting Here
              </span>
            </div>
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-foreground mb-4">
              Directions & Parking
            </h2>
            <p className="text-muted-foreground leading-relaxed mb-6">
              We're located in Hermann Park. Ample parking is available. Metro rail stops nearby.
              Plan ahead for busy weekends and holidays.
            </p>
            <a
              href="#directions"
              className="font-heading text-sm font-semibold tracking-wider text-primary hover:text-secondary transition-colors inline-flex items-center gap-1"
            >
              <MapPin size={16} className="shrink-0" /> Get Directions ▸
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
