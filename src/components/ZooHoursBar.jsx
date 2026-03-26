import { Clock, MapPin } from 'lucide-react'

export default function ZooHoursBar() {
  return (
    <div className="bg-primary py-3">
      <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-12 text-primary-foreground">
        <div className="flex items-center gap-3">
          <Clock size={20} aria-hidden />
          <div>
            <span className="text-sm font-medium">Today</span>
            <p className="text-primary-foreground/80 text-sm">9:00 AM – 5:00 PM</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <MapPin size={20} aria-hidden />
          <div>
            <span className="text-sm font-medium">Houston ZooTopia</span>
            <p className="text-primary-foreground/80 text-sm">6222 Hermann Park Dr, Houston, TX</p>
          </div>
        </div>
      </div>
    </div>
  )
}
