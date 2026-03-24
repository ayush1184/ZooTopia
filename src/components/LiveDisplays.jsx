const exhibit = [
  { id: 1, name: 'Elephant Savannah', image: '/assets/cam-elephant.jpg', href: '/animals#savannah' },
  { id: 2, name: 'Penguin Tundra', image: '/assets/cam-penguin.png', href: '/animals#tundra' },
  { id: 3, name: 'Panda Forest', image: '/assets/cam-panda.jpg', href: '/animals#forest' },
  { id: 4, name: 'Leopard Jungle', image: '/assets/cam-leopard.jpg', href: '/animals#jungle' },
]

export default function LiveDisplays() {
  return (
    <section id="cameras" className="py-16 bg-muted">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <div>
            <p className="text-muted-foreground text-sm uppercase tracking-wider mb-2">Animals to Meet!</p>
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-foreground">
              Exhibits to See!
            </h2>
          </div>
          <a
            href="/animals"
            className="font-heading text-sm font-semibold tracking-wider text-primary"
          >
            And More!
          </a>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {exhibit.map((cam) => (
            <a
              key={cam.id}
              href={cam.href}
              className="group bg-card rounded-lg overflow-hidden shadow-md hover:shadow-xl transition-shadow duration-300 block"
            >
              <div className="aspect-video overflow-hidden relative">
                <img
                  src={cam.image}
                  alt=""
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
               {/*<span className="absolute bottom-2 left-2 bg-red-600 text-white text-xs font-semibold px-2 py-0.5 rounded">
                  LIVE
                </span>
                */}
              </div>
              <div className="p-3">
                <h3 className="font-heading text-base font-bold text-foreground text-center">{cam.name}</h3>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
