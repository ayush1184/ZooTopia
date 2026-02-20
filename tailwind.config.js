/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        heading: ['Oswald', 'sans-serif'],
        body: ['Open Sans', 'sans-serif'],
      },
      colors: {
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: 'hsl(var(--card))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        border: 'hsl(var(--border))',
        ring: 'hsl(var(--ring))',
        'zoo-brown': {
          DEFAULT: 'hsl(var(--zoo-brown))',
          foreground: 'hsl(var(--zoo-brown-foreground))',
        },
        'zoo-olive': 'hsl(var(--zoo-olive))',
        'zoo-gold': 'hsl(var(--zoo-gold))',
        'zoo-cream': 'hsl(var(--zoo-cream))',
        'zoo-dark': {
          DEFAULT: 'hsl(var(--zoo-dark))',
          foreground: 'hsl(var(--zoo-dark-foreground))',
        },
      },
      borderRadius: {
        DEFAULT: 'var(--radius)',
      },
      keyframes: {
        'slide-in': {
          '0%': { transform: 'translateX(-100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      animation: {
        'slide-in': 'slide-in 0.6s ease-out forwards',
        'fade-in': 'fade-in 0.6s ease-out 0.2s forwards',
      },
    },
  },
  plugins: [],
}
