import { ArrowRight } from 'lucide-react'

const experiences = [
  {
    id: 1,
    title: 'Get Your Tickets!',
    description: 'Get up close and personal with our animals. A memorable experience for all ages.',
    note: 'Click for more information!',
    image: '/assets/experience-encounter.jpg',
    href: '#tickets',
  },
  {
    id: 2,
    title: 'Upcoming Events',
    description: 'Join us for special seasonal and educational events at ZooTopia!',
    note: 'Included with admission. Click for details!',
    image: '/assets/experience-safari.jpg',
    href: '#events',
  },
  {
    id: 3,
    title: 'Memberships',
    description: 'Become part of the ZooTopia family with exclusive benefits and year-round fun!',
    note: 'Click for details!',
    image: '/assets/experience-family.png',
    href: '#membership',
  }
]

export default function Experiences() {
  return (
    <section id="experiences" className="py-16 bg-background">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <div>
            <p className="text-muted-foreground text-sm uppercase tracking-wider mb-2">What to do</p>
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-foreground">
              Experience ZooTopia!
            </h2>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {experiences.map((item) => (
            <a
              key={item.id}
              href={item.href}
              className="group bg-card rounded-lg overflow-hidden shadow-md hover:shadow-xl transition-shadow duration-300 block"
            >
              <div className="aspect-[4/3] overflow-hidden">
                <img
                  src={item.image}
                  alt=""
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="p-6">
                <h3 className="font-heading text-2xl font-bold text-foreground mb-2">
                  {item.title}
                </h3>
                <p className="text-muted-foreground text-sm mb-3">{item.description}</p>
                <p className="font-semibold text-accent text-sm mb-3">{item.note}</p>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
