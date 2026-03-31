import { useState } from 'react'
const [showMap, setShowMap] = useState(false)

const promos = [
  {
    id: 1,
    label: 'Shop',
    title: 'Gift Shop',
    cta: 'Browse merchandise',
    image: '/assets/promo-shop.jpg',
    href: '/giftshops',
  },
  {
    id: 2,
    label: 'Food Stops',
    title: 'Zoo Food Stands',
    cta: 'View Menus',
    image: '/assets/promo-foodstand.jpg',
    href: '/foodstands',
  }, 
  {
    id: 3,
    label: 'Zoo Exploring',
    title: 'Map your Adventure',
    cta: 'View our Map',
    image: '/assets/explorer-basecamp.jpg',
    href: '#map',
  }, 
]

export default function PromoGrid() {
  return (
    <section className="py-16 bg-background">
      <div className="max-w-7xl mx-auto px-4">
        <div className="mb-8">
          <p className="text-muted-foreground text-sm uppercase tracking-wider mb-2">Be involved</p>
          <h2 className="font-heading text-3xl md:text-4xl font-bold text-foreground">
            All Part of the Experience!
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {promos.map((promo) => (
            <a
              key={promo.id}
              href={promo.href}
              onClick={(e) => {
              if (promo.id === 3) {
                e.preventDefault()
                setShowMap(true)
              }
            }}
              className="group relative aspect-[3/4] rounded-lg overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 block"
            >
              <img
                src={promo.image}
                alt=""
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"
                aria-hidden
              />
              <div className="absolute bottom-0 left-0 right-0 p-6">
                <p className="font-heading text-xs tracking-widest text-secondary uppercase mb-2">
                  {promo.label}
                </p>
                <h3 className="font-heading text-xl font-bold text-primary-foreground mb-2">
                  {promo.title}
                </h3>
                <span className="font-heading text-sm font-semibold tracking-wider text-secondary">
                  {promo.cta} ▸
                </span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
{showMap && (
  <div
    className="fixed inset-0 bg-black/60 flex items-center justify-center z-50"
    onClick={() => setShowMap(false)} // click outside closes
  >
    <div
      className="bg-white rounded-lg overflow-hidden shadow-lg relative max-w-4xl w-full h-[80vh]"
      onClick={(e) => e.stopPropagation()} // prevent closing when clicking inside
    >
      {/* Close button */}
      <button
        className="absolute top-2 right-2 text-black text-xl"
        onClick={() => setShowMap(false)}
      >
        ✕
      </button>

      {/* Map iframe */}
      <iframe
        src="/zootopia_map.png"
        title="Zoo Map"
        className="w-full h-full"
      />

      {/* Download button */}
      <a
        href="/zootopia_map.png"
        download
        className="absolute bottom-2 right-2 bg-black text-white px-3 py-1 rounded"
      >
        Download
      </a>
    </div>
  </div>
)}