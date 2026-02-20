import { useState } from 'react'
import { X } from 'lucide-react'

export default function AnnouncementBar() {
  const [dismissed, setDismissed] = useState(false)

  if (dismissed) return null

  return (
    <div className="bg-zoo-cream border-b border-border py-3 px-4 relative">
      <div className="max-w-7xl mx-auto px-4 flex items-center justify-center text-center pr-10">
        <div>
          <h2 className="font-heading text-base font-bold text-foreground mb-1">
            Spring Break at the Zoo
          </h2>
          <p className="text-sm text-muted-foreground mb-2">
            Special programs and extended hours March 10–18. Plan your visit.
          </p>
          <a
            href="#spring-break"
            className="font-heading text-sm font-semibold tracking-wider text-primary hover:text-secondary transition-colors inline-block"
          >
            Learn More ▸
          </a>
        </div>
      </div>
      <button
        type="button"
        className="absolute top-3 right-3 p-1 text-muted-foreground hover:text-foreground transition-colors"
        onClick={() => setDismissed(true)}
        aria-label="Close announcement"
      >
        <X size={20} />
      </button>
    </div>
  )
}
