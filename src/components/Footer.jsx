import { Link } from 'react-router-dom'

const columns = [
  {
    heading: 'Visit',
    links: [
      { label: 'Hours & Tickets', href: '#tickets' },
      { label: 'Directions', href: '#directions' },
      { label: 'Accessibility', href: '#accessibility' },
      { label: 'Dining', href: '#dining' },
    ],
  },
  {
    heading: 'Discover',
    links: [
      { label: 'Animals', href: '/animals' },
      { label: 'Experiences', href: '#experiences' },
      { label: 'Events', href: '#events' },
      { label: 'Conservation', href: '#conservation' },
    ],
  },
  {
    heading: 'Support',
    links: [
      { label: 'Membership', href: '#membership' },
      { label: 'Donate', href: '#donate' },
      { label: 'Volunteer', href: '#volunteer' },
      { label: 'Corporate', href: '#corporate' },
    ],
  },
  {
    heading: 'Connect',
    links: [
      { label: 'Contact Us', href: '#contact' },
      { label: 'Newsletter', href: '#newsletter' },
      { label: 'Careers', href: '#careers' },
      { label: 'Press', href: '#press' },
    ],
  },
]

export default function Footer() {
  return (
    <footer className="bg-zoo-dark text-zoo-dark-foreground py-12">
      <div className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
          {columns.map((col) => (
            <div key={col.heading}>
              <h3 className="font-heading text-base font-bold mb-4 text-secondary">
                {col.heading}
              </h3>
              <ul className="space-y-2">
                {col.links.map((link) => (
                  <li key={link.href}>
                    {link.href.startsWith('/') ? (
                      <Link
                        to={link.href}
                        className="text-sm opacity-80 hover:opacity-100 hover:text-secondary transition-all"
                      >
                        {link.label}
                      </Link>
                    ) : (
                      <a
                        href={link.href}
                        className="text-sm opacity-80 hover:opacity-100 hover:text-secondary transition-all"
                      >
                        {link.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-full bg-primary flex items-center justify-center shrink-0"
              aria-hidden
            >
              <span className="font-heading text-primary-foreground text-lg font-bold">Z</span>
            </div>
            <div>
              <span className="font-heading font-bold text-zoo-dark-foreground">H-Town Zootopia</span>
              <p className="text-sm opacity-70">Discover. Learn. Protect.</p>
            </div>
          </div>
          <p className="text-xs opacity-60">
            © {new Date().getFullYear()} H-Town Zootopia. All rights reserved.
          </p>
          <div className="flex gap-6 text-xs opacity-70">
            <a href="#privacy" className="hover:opacity-100 transition-opacity">Privacy Policy</a>
            <a href="#terms" className="hover:opacity-100 transition-opacity">Terms of Use</a>
            <a href="#accessibility" className="hover:opacity-100 transition-opacity">Accessibility</a>
          </div>
        </div>
      </div>
    </footer>
  )
}
