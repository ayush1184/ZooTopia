# H-Town Zootopia — UI & UX Reference

Copy this document to another project to replicate the same design system, layout patterns, and UX behavior.

---

## 1. Typography

### Fonts (Google Fonts)

- **Headings**: Oswald — weights 400, 500, 600, 700  
- **Body**: Open Sans — weights 400, 500, 600, 700  

**Import:**
```css
@import url('https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600;700&family=Open+Sans:wght@400;500;600;700&display=swap');
```

### Usage

| Element | Font | Tailwind / CSS |
|--------|------|-----------------|
| All headings (h1–h6) | Oswald | `font-heading` or `font-family: 'Oswald', sans-serif` |
| Body text | Open Sans | `font-body` or `font-family: 'Open Sans', sans-serif` |

### Scale

- **Hero title**: `text-4xl md:text-6xl lg:text-7xl` (Oswald bold)
- **Section titles**: `text-3xl md:text-4xl font-bold` (Oswald)
- **Card/block titles**: `text-2xl font-bold` (Oswald)
- **Small headings**: `text-lg` or `text-base font-bold`
- **Labels / overlines**: `text-sm uppercase tracking-wider` or `tracking-widest`
- **Body**: default (Open Sans); small text `text-sm`
- **Caption / legal**: `text-xs`

### Letter-spacing

- Headings / CTAs: `tracking-tight`, `tracking-wider`, or `tracking-widest` for all-caps
- Overlines / labels: `tracking-widest` with `uppercase`

---

## 2. Color System (HSL via CSS Variables)

Use `hsl(var(--name))` in Tailwind; variables store **space-separated** H S L (e.g. `40 33% 97%`).

### Base palette

| Variable | H S L | Use |
|----------|--------|-----|
| `--background` | 40 33% 97% | Page background (warm off-white) |
| `--foreground` | 30 10% 15% | Primary text |
| `--card` | 0 0% 100% | Cards, header background |
| `--primary` | 120 35% 30% | Green (main brand, tickets) |
| `--primary-foreground` | 0 0% 100% | Text on primary |
| `--secondary` | 45 85% 50% | Gold/amber (CTAs, highlights) |
| `--secondary-foreground` | 30 10% 15% | Text on secondary |
| `--muted` | 40 20% 92% | Muted backgrounds |
| `--muted-foreground` | 30 8% 45% | Secondary text |
| `--accent` | 25 70% 45% | Orange/terracotta (prices, links) |
| `--accent-foreground` | 0 0% 100% | Text on accent |
| `--border` | 40 15% 85% | Borders |
| `--ring` | 120 35% 30% | Focus rings (match primary) |
| `--radius` | 0.5rem | Default border radius |

### Custom “zoo” palette

| Variable | Use |
|----------|-----|
| `--zoo-brown` (25 30% 25%) | Donate button, dark elements |
| `--zoo-brown-foreground` | Text on brown |
| `--zoo-olive` (80 25% 40%) | Optional alternate green |
| `--zoo-gold` (45 85% 50%) | Same as secondary |
| `--zoo-cream` (40 33% 95%) | Announcement bar background |
| `--zoo-dark` (30 10% 12%) | Nav bar, footer background |
| `--zoo-dark-foreground` (40 20% 90%) | Text on dark nav/footer |

---

## 3. Layout & Spacing

### Container

- **Max width**: `max-w-7xl` (1280px)
- **Horizontal padding**: `px-4`
- **Center**: `mx-auto`

### Section spacing

- **Vertical**: `py-16` for main sections
- **Between elements**: `mb-2`, `mb-3`, `mb-4`, `mb-6`, `mb-8`, `mb-10`, `mb-12` as needed
- **Grid gaps**: `gap-4`, `gap-6`, `gap-8`

### Grid patterns

- **Feature cards (e.g. experiences)**: `grid-cols-1 md:grid-cols-3 gap-6`
- **Small cards (e.g. cameras)**: `grid-cols-2 md:grid-cols-4 gap-4`
- **Two-column (image + text)**: `grid-cols-1 lg:grid-cols-2 gap-8 items-center`
- **Promo grid**: `grid-cols-1 md:grid-cols-3 gap-6`
- **Footer columns**: `grid-cols-2 md:grid-cols-4 gap-8`

---

## 4. Component Patterns

### Header

- **Sticky**: `sticky top-0 z-50`
- **Background**: `bg-card shadow-md`
- **Top bar height**: `h-16 lg:h-20`
- **Logo**: Circular badge (e.g. `w-10 h-10 lg:w-12 lg:h-12 rounded-full bg-primary`) + wordmark with `font-heading`
- **Desktop nav**: Full-width bar `bg-zoo-dark`, height `h-12`, links `text-zoo-dark-foreground hover:text-secondary`
- **Primary CTAs**: DONATE (`bg-zoo-brown`), MEMBERSHIP (`bg-secondary`), TICKETS (`bg-primary`) — all `font-heading text-sm font-semibold tracking-wider px-5 py-2.5 rounded-sm hover:opacity-90`
- **Mobile**: Hamburger/close icon; slide-down menu with same nav links + stacked CTA buttons

### Announcement bar

- **Background**: `bg-zoo-cream border-b border-border`
- **Padding**: `py-3 px-4`
- **Dismiss**: Close (X) button `absolute top-3 right-3`, `aria-label="Close announcement"`
- **Content**: Heading + short copy + “Learn More” CTA (secondary style)

### Hero / carousel

- **Height**: `h-[60vh] md:h-[75vh] lg:h-[85vh]`
- **Image**: Full-bleed `object-cover`; overlay `bg-gradient-to-t from-black/70 via-black/20 to-transparent`
- **Content**: Centered at bottom, `pb-16 md:pb-24 px-4`
- **Subtitle**: `font-heading text-secondary text-lg md:text-xl tracking-wider`
- **Title**: `font-heading text-4xl md:text-6xl lg:text-7xl font-bold text-primary-foreground`
- **CTA**: `font-heading text-sm font-semibold tracking-widest bg-secondary text-secondary-foreground px-8 py-3 rounded-sm hover:opacity-90`
- **Arrows**: `absolute left-4 / right-4 top-1/2 -translate-y-1/2`, `bg-black/40 hover:bg-black/60 rounded-full p-2`, `aria-label` on prev/next
- **Dots**: `absolute bottom-6`, `w-3 h-3 rounded-full`; active `bg-secondary scale-110`, inactive `bg-primary-foreground/50`
- **Animation**: Slide transition ~0.8s; content fade-in ~0.6s with delay (e.g. Framer Motion or CSS)
- **Auto-advance**: e.g. every 6s

### Hours / info bar (below hero)

- **Background**: `bg-primary`
- **Layout**: `py-3`, flex row on sm+, centered; icon + label + time
- **Text**: `text-primary-foreground` with optional `text-primary-foreground/80` for secondary line

### Section structure

- **Wrapper**: `<section id="…" className="py-16 bg-background|bg-muted">`
- **Inner**: `<div className="max-w-7xl mx-auto px-4">`
- **Section header**: Optional overline (`text-muted-foreground text-sm uppercase tracking-wider`) + `h2` with `font-heading text-3xl md:text-4xl font-bold text-foreground`
- **Optional “View All”**: Right-aligned link `font-heading text-sm font-semibold tracking-wider text-primary hover:text-secondary`

### Cards (e.g. experiences)

- **Container**: `bg-card rounded-lg overflow-hidden shadow-md hover:shadow-xl transition-shadow`
- **Image**: `aspect-[4/3]` or `aspect-square`, `object-cover`, `group-hover:scale-105 transition-transform duration-500`
- **Body**: `p-6` (or `p-3` for compact)
- **Title**: `font-heading text-2xl font-bold text-foreground`
- **Description**: `text-muted-foreground text-sm`
- **Price / highlight**: `font-semibold text-accent text-sm`
- **Link**: `font-heading text-sm font-semibold tracking-wider text-primary hover:text-secondary`; optional “▸” after label

### Promo / marketing cards (image + overlay)

- **Aspect**: `aspect-[3/4]`
- **Overlay**: `absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent`
- **Content**: `absolute bottom-0 left-0 right-0 p-6`
- **Label**: `font-heading text-xs tracking-widest text-secondary uppercase`
- **Title**: `font-heading text-xl font-bold text-primary-foreground`
- **CTA text**: `font-heading text-sm font-semibold tracking-wider text-secondary`
- **Hover**: Same image scale and shadow as other cards

### Two-column (image + text)

- **Grid**: `grid-cols-1 lg:grid-cols-2 gap-8 items-center`
- **Image**: `rounded-lg overflow-hidden shadow-lg`; optional fixed height (e.g. `h-64 lg:h-80`) for maps
- **Text column**: Optional `lg:pl-8`
- **Overline**: Icon + `font-heading text-sm uppercase tracking-widest text-accent font-semibold`
- **Body**: `text-muted-foreground leading-relaxed`
- **CTA**: Same “▸” link style as above

### Footer

- **Background**: `bg-zoo-dark text-zoo-dark-foreground`
- **Padding**: `py-12`, container `max-w-7xl mx-auto px-4`
- **Link columns**: `grid-cols-2 md:grid-cols-4 gap-8`; column heading `font-heading text-base font-bold mb-4 text-secondary`
- **Links**: `text-sm opacity-80 hover:opacity-100 hover:text-secondary transition-all`
- **Bottom bar**: `border-t border-white/10 pt-8`, flex row (stack on mobile): logo + tagline, copyright, legal links
- **Legal**: `text-xs opacity-60` / `opacity-70`, “Privacy Policy”, “Terms of Use”, “Accessibility”

---

## 5. Buttons & CTAs

| Type | Classes | Use |
|------|---------|-----|
| Primary CTA | `font-heading text-sm font-semibold tracking-wider bg-primary text-primary-foreground px-5 py-2.5 rounded-sm hover:opacity-90` | Tickets |
| Secondary CTA | Same with `bg-secondary text-secondary-foreground` | Membership, hero CTA |
| Dark CTA | Same with `bg-zoo-brown text-zoo-brown-foreground` | Donate |
| Text link | `font-heading text-sm font-semibold tracking-wider text-primary hover:text-secondary transition-colors` | In-content links, “View All”, “▸” links |
| Icon button | No border; `text-muted-foreground hover:text-foreground` or equivalent; always `aria-label` |

- **Radius**: Buttons use `rounded-sm` (small radius).
- **Transitions**: `transition-colors`, `transition-opacity`, or `transition-all` as above.

---

## 6. Icons

- **Library**: Lucide React (or equivalent).
- **Sizes**: 16–20 for inline text, 24–28 for hero arrows and mobile menu.
- **Color**: Inherit text color or `text-accent` / `text-muted-foreground` as needed.
- **Decorative**: Prefer `aria-hidden="true"`; for interactive icons use `aria-label` on the control.

---

## 7. Motion & UX

- **Transitions**: 200–500 ms for hover (shadow, opacity, color); 500–800 ms for hero slide.
- **Hover**: Cards: `hover:shadow-xl`, image `group-hover:scale-105`; buttons: `hover:opacity-90`; links: color change to `secondary` or `foreground`.
- **Carousel**: Optional direction-aware slide (e.g. Framer Motion `custom={direction}`); content animates in after image.
- **Focus**: Use `ring` color (e.g. `--ring`) for focus styles; keep visible focus for keyboard users.

---

## 8. Responsive breakpoints (Tailwind default)

- **sm**: 640px  
- **md**: 768px  
- **lg**: 1024px  
- **xl**: 1280px  
- **2xl**: 1400px (container)

**Behavior:**

- Header: Logo and nav stack vs horizontal; mobile menu below `lg`.
- Hero: Height and title size scale with breakpoints.
- Grids: 1 column on mobile, 2–4 columns from `md`/`lg` up.
- Footer: Columns and bottom bar stack on small screens.

---

## 9. Accessibility

- **Headings**: Single logical h1 per page (hero title); section titles h2.
- **Links**: Descriptive text (“Get Directions”, “View All”, “Return to Home”); avoid “click here”.
- **Buttons**: `aria-label` on icon-only (e.g. “Search”, “Toggle menu”, “Previous slide”, “Next slide”, “Close announcement”, “Go to slide N”).
- **Images**: Meaningful `alt` (e.g. slide title, card title, camera name).
- **Contrast**: Primary/secondary/foreground pairs chosen for readability; test with WCAG AA.

---

## 10. File / structure reference

- **Global styles**: One CSS entry (e.g. `globals.css` or `index.css`) with Tailwind layers, fonts, and `:root` variables.
- **Tailwind**: Theme extends `fontFamily` (heading, body), `colors` (semantic + zoo), `borderRadius`, and keyframes (accordion, slide-in) as in project.
- **Components**: Header, AnnouncementBar, HeroBanner, ZooHoursBar, section blocks (Experiences, LiveCameras, Explorer, GettingHere, PromoGrid), Footer.

Use this reference to rebuild or adapt the same UI/UX in another stack (e.g. another React app, Vue, or static HTML/CSS).
