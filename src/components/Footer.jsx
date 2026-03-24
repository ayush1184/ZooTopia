import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="bg-zoo-dark text-zoo-dark-foreground py-6">
      <div className="max-w-7xl mx-auto px-4">
        {/*Section */}
        <div className="pt-0 flex flex-col md:items-center gap-4">

          {/* Logo */}
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shrink-0"
              aria-hidden
            >
              <span className="font-heading text-primary-foreground text-sm font-bold">Z</span>
            </div>
            <div>
              <span className="font-heading font-bold text-zoo-dark-foreground">
                H-Town Zootopia
              </span>
              <p className="text-xs opacity-70">Discover. Learn. Protect.</p>
            </div>
          </div>

          {/* Copyright */}
          <p className="text-xs opacity-60 text-center md:text-left">
            © {new Date().getFullYear()} H-Town Zootopia. All rights reserved.
          </p>

          {/* Bottom links */}
          <div className="flex gap-4 text-xs opacity-70 justify-center md:justify-end">
            <a href="#privacy" className="hover:opacity-100 transition-opacity">
              Privacy Policy
            </a>
            <a href="#terms" className="hover:opacity-100 transition-opacity">
              Terms of Use
            </a>
            <a href="#accessibility" className="hover:opacity-100 transition-opacity">
              Accessibility
            </a>
          </div>

        </div>
      </div>
    </footer>
  )
}