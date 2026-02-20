import { useState } from 'react'
import { Menu, X } from 'lucide-react'

const navLinks = [
  { label: 'Visit', href: '#visit' },
  { label: 'Animals', href: '#animals' },
  { label: 'Experiences', href: '#experiences' },
  { label: 'Events', href: '#events' },
  { label: 'Support', href: '#support' },
]

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 bg-card shadow-md">
      {/* Top bar */}
      <div className="h-16 lg:h-20 max-w-7xl mx-auto px-4 flex items-center justify-between">
        <a href="/" className="flex items-center gap-3">
          <div
            className="w-10 h-10 lg:w-12 lg:h-12 rounded-full bg-primary flex items-center justify-center shrink-0"
            aria-hidden
          >
            <span className="font-heading text-primary-foreground text-lg font-bold">Z</span>
          </div>
          <span className="font-heading text-xl lg:text-2xl font-bold text-foreground tracking-tight">
            H-Town Zootopia
          </span>
        </a>

        {/* Desktop CTAs */}
        <div className="hidden lg:flex items-center gap-3">
          <a
            href="#donate"
            className="font-heading text-sm font-semibold tracking-wider px-5 py-2.5 rounded-sm bg-zoo-brown text-zoo-brown-foreground hover:opacity-90 transition-opacity"
          >
            DONATE
          </a>
          <a
            href="#membership"
            className="font-heading text-sm font-semibold tracking-wider px-5 py-2.5 rounded-sm bg-secondary text-secondary-foreground hover:opacity-90 transition-opacity"
          >
            MEMBERSHIP
          </a>
          <a
            href="#tickets"
            className="font-heading text-sm font-semibold tracking-wider px-5 py-2.5 rounded-sm bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
          >
            TICKETS
          </a>
        </div>

        <button
          type="button"
          className="lg:hidden p-2 text-foreground hover:text-primary transition-colors"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? 'Close menu' : 'Toggle menu'}
        >
          {mobileOpen ? <X size={28} /> : <Menu size={28} />}
        </button>
      </div>

      {/* Desktop nav bar */}
      <nav className="hidden lg:block bg-zoo-dark h-12" aria-label="Main navigation">
        <div className="max-w-7xl mx-auto px-4 h-full flex items-center gap-8">
          {navLinks.map(({ label, href }) => (
            <a
              key={href}
              href={href}
              className="text-zoo-dark-foreground hover:text-secondary transition-colors text-sm font-medium"
            >
              {label}
            </a>
          ))}
        </div>
      </nav>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="lg:hidden bg-card border-t border-border shadow-lg">
          <nav className="max-w-7xl mx-auto px-4 py-4 flex flex-col gap-4" aria-label="Mobile navigation">
            {navLinks.map(({ label, href }) => (
              <a
                key={href}
                href={href}
                className="font-heading text-foreground hover:text-primary py-2"
                onClick={() => setMobileOpen(false)}
              >
                {label}
              </a>
            ))}
            <div className="flex flex-col gap-2 pt-4 border-t border-border">
              <a
                href="#donate"
                className="font-heading text-sm font-semibold tracking-wider py-2.5 rounded-sm bg-zoo-brown text-zoo-brown-foreground text-center hover:opacity-90"
                onClick={() => setMobileOpen(false)}
              >
                DONATE
              </a>
              <a
                href="#membership"
                className="font-heading text-sm font-semibold tracking-wider py-2.5 rounded-sm bg-secondary text-secondary-foreground text-center hover:opacity-90"
                onClick={() => setMobileOpen(false)}
              >
                MEMBERSHIP
              </a>
              <a
                href="#tickets"
                className="font-heading text-sm font-semibold tracking-wider py-2.5 rounded-sm bg-primary text-primary-foreground text-center hover:opacity-90"
                onClick={() => setMobileOpen(false)}
              >
                TICKETS
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
