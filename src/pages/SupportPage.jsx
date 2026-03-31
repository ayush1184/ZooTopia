import { Link } from 'react-router-dom'
import { HeartHandshake, Gem, PhoneCall, PawPrint, Users, ShieldCheck } from 'lucide-react'

export default function SupportPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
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

      <section className="max-w-7xl mx-auto px-4 py-10 md:py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link to="/donate" className="block">
            <article className="h-full rounded-lg border border-border bg-card p-6 shadow-sm hover:shadow-md hover:scale-[1.02] transition cursor-pointer">
              <HeartHandshake className="text-primary mb-4" size={22} />
              <h2 className="font-heading text-xl font-bold mb-3">Donate</h2>
              <p className="text-muted-foreground leading-7">
                Donations help fund animal care, nutrition, habitat improvements, veterinary
                support, and enrichment programs that keep our animals healthy and engaged.
              </p>
            </article>
          </Link>

          <Link to="/membership" className="block">
            <article className="h-full rounded-lg border border-border bg-card p-6 shadow-sm hover:shadow-md hover:scale-[1.02] transition cursor-pointer">
              <Gem className="text-primary mb-4" size={22} />
              <h2 className="font-heading text-xl font-bold mb-3">Membership</h2>
              <p className="text-muted-foreground leading-7">
                Membership is a great way to stay connected to the zoo while enjoying repeat
                visits and helping support ongoing operations and educational experiences.
              </p>
            </article>
          </Link>

          <Link to="/contact" className="block">
            <article className="h-full rounded-lg border border-border bg-card p-6 shadow-sm hover:shadow-md hover:scale-[1.02] transition cursor-pointer">
              <PhoneCall className="text-primary mb-4" size={22} />
              <h2 className="font-heading text-xl font-bold mb-3">Contact Us</h2>
              <p className="text-muted-foreground leading-7">
                Reach out with questions about donations, memberships, partnerships, school
                programs, or general visitor support. We are here to help.
              </p>
            </article>
          </Link>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 pb-10">
        <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-2">
            <div className="p-8 md:p-10">
              <p className="text-sm uppercase tracking-[0.2em] text-primary mb-3">
                Why Your Support Matters
              </p>
              <h2 className="font-heading text-3xl font-bold mb-4">
                Your contribution helps the zoo thrive
              </h2>
              <p className="text-muted-foreground leading-7 mb-6">
                Supporting the zoo means more than funding a destination. It means investing
                in animal wellbeing, educational access, conservation awareness, and a
                stronger experience for the families and communities we serve.
              </p>

              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <PawPrint className="text-primary mt-0.5" size={18} />
                  <div>
                    <h3 className="font-medium text-foreground">Animal care</h3>
                    <p className="text-sm text-muted-foreground leading-6">
                      Support helps provide daily care, nutrition, habitat upkeep, and
                      enrichment for animals throughout the zoo.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Users className="text-primary mt-0.5" size={18} />
                  <div>
                    <h3 className="font-medium text-foreground">Community impact</h3>
                    <p className="text-sm text-muted-foreground leading-6">
                      Contributions support educational opportunities, school visits, and
                      engaging experiences for guests of all ages.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <ShieldCheck className="text-primary mt-0.5" size={18} />
                  <div>
                    <h3 className="font-medium text-foreground">Long-term growth</h3>
                    <p className="text-sm text-muted-foreground leading-6">
                      Every form of support helps strengthen the zoo’s future through better
                      facilities, stronger outreach, and continued development.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-muted min-h-[280px] lg:min-h-full flex items-center justify-center p-8">
              <div className="text-center max-w-md">
                <p className="text-sm uppercase tracking-[0.2em] text-primary mb-3">
                  Get Involved
                </p>
                <h3 className="font-heading text-2xl font-bold mb-3">
                  There are many ways to support the zoo
                </h3>
                <p className="text-muted-foreground leading-7">
                  Whether you choose to donate, become a member, or connect with us directly,
                  your support helps build a better experience for both animals and guests.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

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
            <p className="text-sm text-muted-foreground leading-6">
              A one-time donation is a simple way to contribute directly to the zoo’s mission
              and help support current needs across care and operations.
            </p>
          </article>

          <article className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="font-heading text-lg font-bold mb-2">Ongoing Membership</h3>
            <p className="text-sm text-muted-foreground leading-6">
              Membership provides long-term support while helping visitors stay engaged with
              the zoo through repeat visits and continued involvement.
            </p>
          </article>

          <article className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="font-heading text-lg font-bold mb-2">Community Connection</h3>
            <p className="text-sm text-muted-foreground leading-6">
              Contact us to learn more about partnerships, school opportunities, support
              inquiries, and ways to stay connected to the zoo community.
            </p>
          </article>
        </div>
      </section>
    </main>
  )
}