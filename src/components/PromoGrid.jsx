const promos = [
  {
    id: 1,
    label: 'Stay',
    title: 'Zoo Hotel',
    cta: 'Book a package',
    image: '/assets/promo-hotel.jpg',
    href: '#hotel',
  },
  {
    id: 2,
    label: 'Shop',
    title: 'Gift Shop',
    cta: 'Browse merchandise',
    image: '/assets/promo-shop.jpg',
    href: '#shop',
  },
  {
    id: 3,
    label: 'Events',
    title: 'Zoo Weddings',
    cta: 'Plan your event',
    image: '/assets/promo-wedding.jpg',
    href: '#weddings',
  },
]

export default function PromoGrid() {
  return (
    <section className="py-16 bg-background">
      <div className="max-w-7xl mx-auto px-4">
        <div className="mb-8">
          <p className="text-muted-foreground text-sm uppercase tracking-wider mb-2">Get involved</p>
          <h2 className="font-heading text-3xl md:text-4xl font-bold text-foreground">
            More Ways to Connect
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {promos.map((promo) => (
            <a
              key={promo.id}
              href={promo.href}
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
