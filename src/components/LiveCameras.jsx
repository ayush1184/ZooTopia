const cameras = [
  { id: 1, name: 'Elephant Cam', image: '/assets/cam-elephant.jpg', href: '#' },
  { id: 2, name: 'Penguin Pool', image: '/assets/cam-penguin.jpg', href: '#' },
  { id: 3, name: 'Panda Cam', image: '/assets/cam-panda.jpg', href: '#' },
  { id: 4, name: 'Red Panda Cam', image: '/assets/cam-redpanda.jpg', href: '#' },
]

export default function LiveCameras() {
  return (
    <section id="cameras" className="py-16 bg-muted">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <div>
            <p className="text-muted-foreground text-sm uppercase tracking-wider mb-2">Watch live</p>
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-foreground">
              Live Animal Cams
            </h2>
          </div>
          <a
            href="#all-cameras"
            className="font-heading text-sm font-semibold tracking-wider text-primary hover:text-secondary transition-colors shrink-0"
          >
            View All ▸
          </a>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {cameras.map((cam) => (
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
                <span className="absolute bottom-2 left-2 bg-red-600 text-white text-xs font-semibold px-2 py-0.5 rounded">
                  LIVE
                </span>
              </div>
              <div className="p-3">
                <h3 className="font-heading text-base font-bold text-foreground">{cam.name}</h3>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
