import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'

const slides = [
  {
    id: 1,
    image: '/assets/hero-family.jpg',
    subtitle: 'Discover wildlife',
    title: 'Adventure Awaits',
    cta: 'Get Tickets',
    ctaHref: '#tickets',
  },
  {
    id: 2,
    image: '/assets/hero-koala.jpg',
    subtitle: 'Up close & personal',
    title: 'Upcoming Events',
    cta: 'View Events',
    ctaHref: '#events',
  },
  {
    id: 3,
    image: '/assets/hero-panda.jpg',
    subtitle: 'Family fun',
    title: 'Memories That Last',
    cta: 'Get Membership',
    ctaHref: '/visit#membership',
  },
]

export default function HeroBanner() {
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    const t = setInterval(() => {
      setCurrent((c) => (c + 1) % slides.length)
    }, 6000)
    return () => clearInterval(t)
  }, [])

  const goTo = (index) => {
    setCurrent((index + slides.length) % slides.length)
  }

  return (
    <section className="relative h-[60vh] md:h-[75vh] lg:h-[85vh] overflow-hidden" aria-label="Hero carousel">
      {slides.map((slide, index) => (
        <div
          key={slide.id}
          className="absolute inset-0 transition-opacity duration-800 ease-out"
          style={{
            opacity: index === current ? 1 : 0,
            zIndex: index === current ? 1 : 0,
          }}
          aria-hidden={index !== current}
        >
          <img
            src={slide.image}
            alt=""
            className="w-full h-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"
            aria-hidden
          />
          <div
            className="absolute bottom-0 left-0 right-0 pb-16 md:pb-24 px-4 flex flex-col items-center text-center"
            style={{
              animation: index === current ? 'fade-in 0.6s ease-out 0.2s forwards' : 'none',
              opacity: index === current ? 1 : 0,
            }}
          >
            <p className="font-heading text-secondary text-lg md:text-xl tracking-wider mb-2">
              {slide.subtitle}
            </p>
            <h1 className="font-heading text-4xl md:text-6xl lg:text-7xl font-bold text-primary-foreground tracking-tight mb-6">
              {slide.title}
            </h1>
            {slide.ctaHref.startsWith('/') ? (
              <Link
                to={slide.ctaHref}
                className="font-heading text-sm font-semibold tracking-widest bg-secondary text-secondary-foreground px-8 py-3 rounded-sm hover:opacity-90 transition-opacity inline-block"
              >
                {slide.cta}
              </Link>
            ) : (
              <a
                href={slide.ctaHref}
                className="font-heading text-sm font-semibold tracking-widest bg-secondary text-secondary-foreground px-8 py-3 rounded-sm hover:opacity-90 transition-opacity"
              >
                {slide.cta}
              </a>
            )}
          </div>
        </div>
      ))}

      <button
        type="button"
        className="absolute left-4 top-1/2 -translate-y-1/2 z-10 p-2 bg-black/40 hover:bg-black/60 rounded-full text-primary-foreground transition-colors"
        onClick={() => goTo(current - 1)}
        aria-label="Previous slide"
      >
        <ChevronLeft size={28} />
      </button>
      <button
        type="button"
        className="absolute right-4 top-1/2 -translate-y-1/2 z-10 p-2 bg-black/40 hover:bg-black/60 rounded-full text-primary-foreground transition-colors"
        onClick={() => goTo(current + 1)}
        aria-label="Next slide"
      >
        <ChevronRight size={28} />
      </button>

      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 flex gap-2" role="tablist" aria-label="Slide navigation">
        {slides.map((_, index) => (
          <button
            key={index}
            type="button"
            role="tab"
            aria-label={`Go to slide ${index + 1}`}
            aria-selected={index === current}
            className={`w-3 h-3 rounded-full transition-transform ${
              index === current ? 'bg-secondary scale-110' : 'bg-primary-foreground/50 hover:bg-primary-foreground/70'
            }`}
            onClick={() => goTo(index)}
          />
        ))}
      </div>
    </section>
  )
}
