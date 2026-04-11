import { Map } from 'lucide-react'

const ZONES = [
  { id: 'A', name: 'Savannah Ridge', color: '#F2C94C' },
  { id: 'B', name: 'Jungle Canopy', color: '#214E34' },
  { id: 'C', name: 'Arctic Expanse', color: '#A5C9E1' },
  { id: 'D', name: 'Forest Forest', color: '#27AE60' },
  { id: 'E', name: 'Woodland Walkthrough', color: '#828240' },
  { id: 'F', name: 'Wetlands Habitat', color: '#56CCF2' },
]

export default function MapPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <header className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <Map className="w-8 h-8 text-primary shrink-0" aria-hidden />
          <h1 className="font-heading text-3xl md:text-4xl font-bold text-foreground">
            Zoo Adventure Map
          </h1>
        </div>
        <p className="text-muted-foreground max-w-2xl">
          Explore zones, paths, and highlights across the park. Pinch or scroll to see the full map on your device.
        </p>
      </header>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_260px] gap-8 items-start">
        <figure className="bg-card border border-border rounded-xl shadow-md overflow-hidden">
          <div className="overflow-auto max-h-[min(85vh,900px)] lg:max-h-none lg:overflow-visible">
            <img
              src="/assets/zoo-adventure-map.png"
              alt="Illustrated zoo map showing Main Plaza Arrival, themed zones A through F, paths, gift shops, food stands, and animal icons."
              className="w-full h-auto min-w-0 block"
              loading="eager"
              decoding="async"
            />
          </div>
          <figcaption className="sr-only">
            Adventure map with Savannah Ridge, Jungle Canopy, Arctic Expanse, Forest Forest, Woodland Walkthrough, and Wetlands Habitat.
          </figcaption>
        </figure>

        <aside className="bg-card border border-border rounded-xl p-5 lg:sticky lg:top-24">
          <h2 className="font-heading text-lg font-semibold text-foreground mb-4">Zone key</h2>
          <ul className="space-y-3">
            {ZONES.map((z) => (
              <li key={z.id} className="flex gap-3 items-start">
                <span
                  className="mt-0.5 w-4 h-4 rounded shrink-0 border border-border/80 shadow-sm"
                  style={{ backgroundColor: z.color }}
                  aria-hidden
                />
                <span>
                  <span className="font-medium text-foreground">Zone {z.id}</span>
                  <span className="text-muted-foreground"> — {z.name}</span>
                </span>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  )
}
