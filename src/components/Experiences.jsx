import { ArrowRight } from 'lucide-react'

const experiences = [
  {
    id: 1,
    title: 'Animal Encounter',
    description: 'Get up close and personal with our animals. A memorable experience for all ages.',
    price: '$5 per person',
    image: '/assets/experience-encounter.jpg',
    href: '#encounter',
  },
  {
    id: 2,
    title: 'Safari Tour',
    description: 'Explore the savanna and meet giraffes, zebras, and more. Tours daily.',
    price: 'Included with admission',
    image: '/assets/experience-safari.jpg',
    href: '#safari',
  },
  {
    id: 3,
    title: 'VIP Experience',
    description: 'Exclusive behind-the-scenes access and keeper talks. Perfect for animal lovers.',
    price: '$75 per person',
    image: '/assets/experience-vip.jpg',
    href: '#vip',
  },
]

export default function Experiences() {
  return (
    <section id="experiences" className="py-16 bg-background">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <div>
            <p className="text-muted-foreground text-sm uppercase tracking-wider mb-2">What to do</p>
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-foreground">
              Experiences
            </h2>
          </div>
          <a
            href="#all-experiences"
            className="font-heading text-sm font-semibold tracking-wider text-primary hover:text-secondary transition-colors shrink-0"
          >
            View All ▸
          </a>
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
                <p className="font-semibold text-accent text-sm mb-3">{item.price}</p>
                <span className="font-heading text-sm font-semibold tracking-wider text-primary group-hover:text-secondary transition-colors inline-flex items-center gap-1">
                  Learn more <ArrowRight size={16} className="shrink-0" />
                </span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
