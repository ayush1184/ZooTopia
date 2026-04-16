import { Link } from 'react-router-dom'
import { HeartHandshake, Gem, PhoneCall, PawPrint, Users, ShieldCheck } from 'lucide-react'

export default function SupportPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">

      {/* HERO */}
      <section className="bg-zoo-dark text-zoo-dark-foreground">
        <div className="max-w-7xl mx-auto px-4 py-16 md:py-20">
          <p className="text-sm uppercase tracking-[0.2em] text-secondary mb-3">
            Help Make a Difference
          </p>
          <h1 className="font-heading text-4xl md:text-5xl font-bold mb-4">
            Support H-Town Zootopia
          </h1>
          <p className="max-w-2xl text-sm md:text-base text-zoo-dark-foreground/90 leading-7">
            Every visit, membership, and contribution helps support animal care, habitat
            maintenance, guest education, and the long-term mission of wildlife
            conservation. Your support helps the zoo continue to grow and inspire.
          </p>
        </div>
      </section>

      {/* CARDS */}
      <section className="max-w-7xl mx-auto px-4 py-10 md:py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link to="/donate" className="block">
            <article className="h-full rounded-lg border border-border bg-card p-6 shadow-sm hover:shadow-md hover:scale-[1.02] transition cursor-pointer">
              <HeartHandshake className="text-primary mb-4" size={22} />
              <h2 className="font-heading text-xl font-bold mb-3">Donate</h2>
              <p className="text-muted-foreground leading-7">
                Donations help fund animal care, nutrition, habitat improvements, veterinary
                support, and enrichment programs.
              </p>
            </article>
          </Link>

          <Link to="/membership" className="block">
            <article className="h-full rounded-lg border border-border bg-card p-6 shadow-sm hover:shadow-md hover:scale-[1.02] transition cursor-pointer">
              <Gem className="text-primary mb-4" size={22} />
              <h2 className="font-heading text-xl font-bold mb-3">Membership</h2>
              <p className="text-muted-foreground leading-7">
                Enjoy repeat visits while supporting ongoing zoo operations and experiences.
              </p>
            </article>
          </Link>

          <Link to="/contact" className="block">
            <article className="h-full rounded-lg border border-border bg-card p-6 shadow-sm hover:shadow-md hover:scale-[1.02] transition cursor-pointer">
              <PhoneCall className="text-primary mb-4" size={22} />
              <h2 className="font-heading text-xl font-bold mb-3">Contact Us</h2>
              <p className="text-muted-foreground leading-7">
                Reach out for questions, partnerships, or general support.
              </p>
            </article>
          </Link>
        </div>
      </section>

      {/* IMAGE + CONTENT SECTION (FIXED HEIGHT + SCROLL FIX) */}
      <section className="max-w-7xl mx-auto px-4 pb-10">
        <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-2 lg:h-[440px]">

            {/* IMAGE */}
            <div className="relative h-[260px] md:h-[320px] lg:h-full overflow-hidden">
              <img
                src="/assets/pexels-chungnhutphat-13224136.jpg"
                alt="Zoo visitors enjoying their day"
                className="h-full w-full object-cover object-[center_75%]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent" />
              <div className="absolute bottom-0 left-0 p-5 md:p-6">
                <p className="text-xs md:text-sm uppercase tracking-[0.2em] text-white/90 mb-2">
                  Support in action
                </p>
                <h2 className="text-lg md:text-2xl font-bold text-white max-w-md">
                  Every visit helps create meaningful experiences
                </h2>
              </div>
            </div>

            {/* RIGHT SIDE */}
            <div className="bg-muted p-6 md:p-8 lg:h-full overflow-y-auto">
              <div className="max-w-lg">

                <p className="text-sm uppercase tracking-[0.2em] text-primary mb-3">
                  Get Involved
                </p>

                <h3 className="font-heading text-2xl font-bold mb-4">
                  There are many ways to support the zoo
                </h3>

                <p className="text-muted-foreground leading-7 mb-5">
                  Whether you choose to donate, become a member, or connect with us directly,
                  your support helps build a better experience for both animals and guests.
                </p>

                <div className="space-y-3">

                  <div className="flex items-start gap-3 rounded-xl bg-white p-4 shadow-sm border border-border">
                    <PawPrint className="text-primary mt-1" size={18} />
                    <div>
                      <h4 className="font-semibold">Animal care</h4>
                      <p className="text-sm text-muted-foreground">
                        Help provide daily care, enrichment, and habitat support.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-xl bg-white p-4 shadow-sm border border-border">
                    <Users className="text-primary mt-1" size={18} />
                    <div>
                      <h4 className="font-semibold">Community impact</h4>
                      <p className="text-sm text-muted-foreground">
                        Support education programs and experiences for all ages.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-xl bg-white p-4 shadow-sm border border-border">
                    <ShieldCheck className="text-primary mt-1" size={18} />
                    <div>
                      <h4 className="font-semibold">Future growth</h4>
                      <p className="text-sm text-muted-foreground">
                        Help expand exhibits and improve zoo facilities.
                      </p>
                    </div>
                  </div>

                </div>

              </div>
            </div>

          </div>
        </div>
      </section>

      {/* BOTTOM */}
      <section className="max-w-7xl mx-auto px-4 pb-10 md:pb-12">
        <div className="mb-6">
          <p className="text-sm uppercase tracking-[0.2em] text-primary mb-2">
            Ways to Help
          </p>
          <h2 className="font-heading text-3xl font-bold">
            Choose the kind of support that fits you
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <article className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="font-heading text-lg font-bold mb-2">One-Time Giving</h3>
            <p className="text-sm text-muted-foreground">
              Contribute directly to the zoo&apos;s mission.
            </p>
          </article>

          <article className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="font-heading text-lg font-bold mb-2">Ongoing Membership</h3>
            <p className="text-sm text-muted-foreground">
              Stay engaged while supporting long-term operations.
            </p>
          </article>

          <article className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="font-heading text-lg font-bold mb-2">Community Connection</h3>
            <p className="text-sm text-muted-foreground">
              Explore partnerships and outreach opportunities.
            </p>
          </article>
        </div>
      </section>

    </main>
  )
}
