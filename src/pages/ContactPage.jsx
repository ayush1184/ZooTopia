import { useState } from 'react'
import { Mail, Phone, MapPin } from 'lucide-react'

export default function ContactPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    message: '',
  })

  const [submitted, setSubmitted] = useState(false)

  function handleChange(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    setSubmitted(true)

    // reset form (optional)
    setForm({
      name: '',
      email: '',
      message: '',
    })
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      
      {/* HERO */}
      <section className="bg-gradient-to-br from-zoo-dark via-zoo-dark to-primary/80 text-white">
        <div className="max-w-7xl mx-auto px-4 py-16 md:py-20">
          <h1 className="font-heading text-4xl md:text-5xl font-bold mb-4">
            Contact Us
          </h1>
          <p className="max-w-2xl text-white/90 leading-relaxed">
            Have questions about tickets, memberships, donations, or general info?
            Reach out and we’ll get back to you as soon as possible.
          </p>
        </div>
      </section>

      {/* CONTENT */}
      <section className="max-w-7xl mx-auto px-4 py-12 md:py-16">
        <div className="grid gap-10 lg:grid-cols-2">

          {/* FORM */}
          <div>
            <h2 className="font-heading text-2xl font-bold mb-6">
              Send us a message
            </h2>

            {submitted && (
              <div className="mb-6 p-4 rounded-lg bg-green-100 text-green-700">
                Message sent! (Demo only — backend not connected yet)
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              
              <div>
                <label className="block text-sm font-medium mb-2">Name</label>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 rounded-sm border border-border bg-background focus:ring-2 focus:ring-primary"
                  placeholder="Your name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Email</label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 rounded-sm border border-border bg-background focus:ring-2 focus:ring-primary"
                  placeholder="you@example.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Message</label>
                <textarea
                  name="message"
                  value={form.message}
                  onChange={handleChange}
                  required
                  rows={5}
                  className="w-full px-4 py-3 rounded-sm border border-border bg-background focus:ring-2 focus:ring-primary"
                  placeholder="Type your message here..."
                />
              </div>

              <button
                type="submit"
                className="font-heading px-6 py-3 bg-primary text-white rounded-sm hover:opacity-90 transition"
              >
                Send Message
              </button>
            </form>
          </div>

          {/* INFO SIDE */}
          <div className="space-y-6">
            <h2 className="font-heading text-2xl font-bold mb-4">
              Contact Information
            </h2>

            <div className="flex items-start gap-3">
              <Mail className="text-primary mt-1" />
              <div>
                <p className="font-medium">Email</p>
                <p className="text-muted-foreground">support@zootopia.com</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="text-primary mt-1" />
              <div>
                <p className="font-medium">Phone</p>
                <p className="text-muted-foreground">(555) 123-4567</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="text-primary mt-1" />
              <div>
                <p className="font-medium">Location</p>
                <p className="text-muted-foreground">Houston, TX</p>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-5 mt-6">
              <p className="text-muted-foreground">
                Our team typically responds within 24–48 hours. For urgent inquiries,
                please call us directly.
              </p>
            </div>
          </div>
        </div>
      </section>

    </main>
  )
}