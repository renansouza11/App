import type { Config } from 'tailwindcss'

/**
 * SELAH — Design System
 * Tokens centrais. Toda cor/sombra/raio usada no produto nasce aqui.
 */
const config: Config = {
  darkMode: ['class'],
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: '1.25rem', lg: '2rem' },
      screens: { '2xl': '1200px' },
    },
    extend: {
      colors: {
        // Paleta SELAH
        forest: {
          DEFAULT: '#233D32', // verde profundo — superfícies escuras, títulos
          50: '#EEF2EF',
          100: '#D6E0DA',
          200: '#AFC2B7',
          300: '#85A394',
          400: '#5C8271',
          500: '#385A49', // verde secundário
          600: '#2E4B3D',
          700: '#233D32',
          800: '#1A2E26',
          900: '#121F1A',
        },
        gold: {
          DEFAULT: '#C4A66A',
          50: '#FAF6EE',
          100: '#F2E9D6',
          200: '#E4D3AE',
          300: '#D6BD8C',
          400: '#C4A66A',
          500: '#AE8E4E',
          600: '#8C7140',
        },
        cream: '#F7F3E9',
        paper: '#FFFEFA',
        ash: '#77776F',

        // Tokens semânticos (shadcn-compatible)
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: { DEFAULT: 'hsl(var(--card))', foreground: 'hsl(var(--card-foreground))' },
        popover: { DEFAULT: 'hsl(var(--popover))', foreground: 'hsl(var(--popover-foreground))' },
        primary: { DEFAULT: 'hsl(var(--primary))', foreground: 'hsl(var(--primary-foreground))' },
        secondary: { DEFAULT: 'hsl(var(--secondary))', foreground: 'hsl(var(--secondary-foreground))' },
        muted: { DEFAULT: 'hsl(var(--muted))', foreground: 'hsl(var(--muted-foreground))' },
        accent: { DEFAULT: 'hsl(var(--accent))', foreground: 'hsl(var(--accent-foreground))' },
        destructive: { DEFAULT: 'hsl(var(--destructive))', foreground: 'hsl(var(--destructive-foreground))' },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
      },
      fontFamily: {
        serif: ['var(--font-fraunces)', 'Georgia', 'serif'],
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'display-xl': ['clamp(2.75rem, 6vw, 4.5rem)', { lineHeight: '1.04', letterSpacing: '-0.025em' }],
        'display-lg': ['clamp(2.25rem, 4.5vw, 3.25rem)', { lineHeight: '1.08', letterSpacing: '-0.02em' }],
        'display-md': ['clamp(1.75rem, 3vw, 2.375rem)', { lineHeight: '1.15', letterSpacing: '-0.015em' }],
        'display-sm': ['clamp(1.375rem, 2.2vw, 1.75rem)', { lineHeight: '1.25', letterSpacing: '-0.01em' }],
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 4px)',
        sm: 'calc(var(--radius) - 8px)',
        xl: 'calc(var(--radius) + 6px)',
        '2xl': 'calc(var(--radius) + 14px)',
        '3xl': '2rem',
      },
      boxShadow: {
        subtle: '0 1px 2px rgba(35, 61, 50, 0.04), 0 1px 3px rgba(35, 61, 50, 0.03)',
        soft: '0 2px 8px rgba(35, 61, 50, 0.05), 0 8px 24px -12px rgba(35, 61, 50, 0.08)',
        lifted: '0 4px 16px rgba(35, 61, 50, 0.06), 0 20px 48px -20px rgba(35, 61, 50, 0.14)',
        gold: '0 8px 28px -12px rgba(196, 166, 106, 0.5)',
      },
      keyframes: {
        'fade-up': { from: { opacity: '0', transform: 'translateY(12px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'scale-in': { from: { opacity: '0', transform: 'scale(0.97)' }, to: { opacity: '1', transform: 'scale(1)' } },
        'accordion-down': { from: { height: '0' }, to: { height: 'var(--radix-accordion-content-height)' } },
        'accordion-up': { from: { height: 'var(--radix-accordion-content-height)' }, to: { height: '0' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
      animation: {
        'fade-up': 'fade-up 0.6s cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in': 'fade-in 0.5s ease-out both',
        'scale-in': 'scale-in 0.35s cubic-bezier(0.22, 1, 0.36, 1) both',
        'accordion-down': 'accordion-down 0.25s ease-out',
        'accordion-up': 'accordion-up 0.25s ease-out',
      },
      transitionTimingFunction: { selah: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    },
  },
  plugins: [require('tailwindcss-animate')],
}
export default config
