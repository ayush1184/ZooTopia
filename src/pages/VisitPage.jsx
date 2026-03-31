import { useEffect } from 'react'
import { Clock, MapPin, Mail, Phone } from 'lucide-react'

function scrollToHash() {
  const { hash } = window.location
  if (!hash) return
  const id = hash.replace('#', '')
  const el = document.getElementById(id)
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export default function VisitPage() {
  useEffect(() => {
    scrollToHash()
    const onHashChange = () => scrollToHash()
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <header className="mb-10">
        <h1 className="font-heading text-3xl md:text-4xl font-bold text-foreground">Plan your visit</h1>
        <p className="text-muted-foreground mt-2">
          Hours, directions, membership, and how to reach us.
        </p>
      </header>

      <section id="tickets" className="bg-card border border-border rounded-lg p-6 mb-6 scroll-mt-24">
        <h2 className="font-heading text-xl font-semibold text-foreground mb-2">Tickets</h2>
        <p className="text-muted-foreground">
          Tickets are available at the gate and during special events. For group visits, please contact us ahead of time.
        </p>
      </section>

      <section id="hours" className="bg-card border border-border rounded-lg p-6 mb-6 scroll-mt-24">
        <h2 className="font-heading text-xl font-semibold text-foreground mb-4">Hours & information</h2>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="flex gap-3">
            <Clock className="mt-0.5 shrink-0 text-primary" size={20} aria-hidden />
            <div>
              <p className="text-sm font-medium text-foreground">Today</p>
              <p className="text-sm text-muted-foreground">9:00 AM – 5:00 PM</p>
              <p className="text-sm text-muted-foreground mt-2">
                Last entry is 1 hour before close. Hours may vary on holidays.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <MapPin className="mt-0.5 shrink-0 text-primary" size={20} aria-hidden />
            <div>
              <p className="text-sm font-medium text-foreground">Location</p>
              <p className="text-sm text-muted-foreground">6222 Hermann Park Dr, Houston, TX</p>
              <p className="text-sm text-muted-foreground mt-2">
                Parking fills quickly on weekends—arrive early for the smoothest entry.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="membership" className="bg-card border border-border rounded-lg p-6 mb-6 scroll-mt-24">
        <h2 className="font-heading text-xl font-semibold text-foreground mb-2">Membership</h2>
        <p className="text-muted-foreground">
          Enjoy year-round visits and member perks. If you already have an account, you can view your membership from
          Settings after signing in.
        </p>
      </section>

      <section id="contact" className="bg-card border border-border rounded-lg p-6 scroll-mt-24">
        <h2 className="font-heading text-xl font-semibold text-foreground mb-4">Contact us</h2>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="flex gap-3">
            <Mail className="mt-0.5 shrink-0 text-primary" size={20} aria-hidden />
            <div>
              <p className="text-sm font-medium text-foreground">Email</p>
              <p className="text-sm text-muted-foreground">support@htownzootopia.example</p>
            </div>
          </div>

          <div className="flex gap-3">
            <Phone className="mt-0.5 shrink-0 text-primary" size={20} aria-hidden />
            <div>
              <p className="text-sm font-medium text-foreground">Phone</p>
              <p className="text-sm text-muted-foreground">+1 (555) 000-0000</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

