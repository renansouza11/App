import type { Config } from 'tailwindcss'

/**
 * SELAH — Design System
 *
 * Tokens centrais. Toda cor, sombra, raio e curva de animação usada no produto
 * nasce aqui. A direção visual é de wellness/journaling: fundo bege acinzentado,
 * superfícies em branco quente, amarelo como única cor de ação.
 *
 * Os nomes `forest`, `gold`, `cream` e `paper` vêm da identidade anterior e
 * seguem existindo como apelidos da paleta atual, para que nenhuma tela quebre:
 *   forest → tinta (#252525)   gold → sol (#FFC443)
 *   cream  → branco quente     paper → superfície
 * Em código novo, prefira `ink`, `sun`, `sand`, `surface`, `olive`.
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
        // ── Paleta SELAH ────────────────────────────────────────────────
        sand: {
          DEFAULT: '#E8E4E1',
          50: '#F7F5F4',
          100: '#EFEBE8',
          200: '#E8E4E1',
          300: '#DCD7D2',
          400: '#C9C2BB',
          500: '#B3ABA3',
        },
        surface: { DEFAULT: '#FAF9F6', raised: '#FFFFFF' },
        sun: {
          DEFAULT: '#FFC443',
          50: '#FFF9EB',
          100: '#FFF0CC',
          200: '#FFE399',
          300: '#FFD46B',
          400: '#FFC443',
          500: '#F2AE1C',
          600: '#A06D0B',
          700: '#7D5508',
        },
        olive: {
          DEFAULT: '#91A64A',
          50: '#F4F7EA',
          100: '#E8EFD1',
          200: '#D2DFA7',
          300: '#B3C877',
          400: '#91A64A',
          500: '#78893B',
          600: '#5C6A2D',
        },
        blush: { DEFAULT: '#F4D4CE', 100: '#FBECE9', 200: '#F4D4CE', 300: '#E9B2A7', 400: '#CF8475' },
        lilac: { DEFAULT: '#DED7F8', 100: '#EFEBFC', 200: '#DED7F8', 300: '#BFB2EF', 400: '#8E7BD8' },
        ink: {
          DEFAULT: '#252525',
          50: '#F5F4F2',
          100: '#E7E5E2',
          200: '#CFCBC6',
          300: '#A8A39D',
          400: '#6E6A65',
          500: '#45423F',
          600: '#333130',
          700: '#252525',
          800: '#1B1B1A',
          900: '#121211',
        },
        stone: '#88847F',

        // ── Apelidos da identidade anterior ─────────────────────────────
        forest: {
          DEFAULT: '#252525',
          50: '#F5F4F2',
          100: '#E7E5E2',
          200: '#CFCBC6',
          300: '#A8A39D',
          400: '#6E6A65',
          500: '#45423F',
          600: '#333130',
          700: '#252525',
          800: '#1B1B1A',
          900: '#121211',
        },
        gold: {
          DEFAULT: '#FFC443',
          50: '#FFF9EB',
          100: '#FFF0CC',
          200: '#FFE399',
          300: '#FFD46B',
          400: '#FFC443',
          500: '#F2AE1C',
          600: '#A06D0B',
        },
        cream: '#FAF9F6',
        paper: '#FFFFFF',
        ash: '#88847F',

        // ── Tokens semânticos (compatíveis com shadcn) ──────────────────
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
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        // `serif` seguia a identidade anterior; hoje aponta para a display.
        serif: ['var(--font-display)', 'system-ui', 'sans-serif'],
      },

      fontSize: {
        'display-xl': ['clamp(2.75rem, 6vw, 4.5rem)', { lineHeight: '1.02', letterSpacing: '-0.035em' }],
        'display-lg': ['clamp(2.25rem, 4.5vw, 3.25rem)', { lineHeight: '1.06', letterSpacing: '-0.03em' }],
        'display-md': ['clamp(1.75rem, 3vw, 2.375rem)', { lineHeight: '1.12', letterSpacing: '-0.025em' }],
        'display-sm': ['clamp(1.5rem, 2.2vw, 1.875rem)', { lineHeight: '1.2', letterSpacing: '-0.02em' }],
        // Número gigante das telas de retrospectiva (referência visual).
        'numeral': ['clamp(3.5rem, 14vw, 5rem)', { lineHeight: '1', letterSpacing: '-0.05em' }],
      },

      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 0.25rem)',
        sm: 'calc(var(--radius) - 0.5rem)',
        xl: 'calc(var(--radius) + 0.375rem)',
        '2xl': 'calc(var(--radius) + 0.75rem)',
        '3xl': 'calc(var(--radius) + 1.25rem)',
        '4xl': '2.5rem',
      },

      boxShadow: {
        subtle: '0 1px 2px rgba(37, 37, 37, 0.03), 0 1px 3px rgba(37, 37, 37, 0.03)',
        soft: '0 2px 8px rgba(37, 37, 37, 0.04), 0 10px 28px -16px rgba(37, 37, 37, 0.14)',
        lifted: '0 4px 14px rgba(37, 37, 37, 0.05), 0 22px 50px -24px rgba(37, 37, 37, 0.22)',
        gold: '0 10px 30px -14px rgba(255, 196, 67, 0.85)',
        sun: '0 10px 30px -14px rgba(255, 196, 67, 0.85)',
        fab: '0 8px 22px -8px rgba(242, 174, 28, 0.6)',
      },

      keyframes: {
        'fade-up': { from: { opacity: '0', transform: 'translateY(16px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'scale-in': { from: { opacity: '0', transform: 'scale(0.96)' }, to: { opacity: '1', transform: 'scale(1)' } },
        'accordion-down': { from: { height: '0' }, to: { height: 'var(--radix-accordion-content-height)' } },
        'accordion-up': { from: { height: 'var(--radix-accordion-content-height)' }, to: { height: '0' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        // Movimento decorativo das ilustrações — lento e contemplativo.
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-6px)' } },
        drift: { '0%': { transform: 'translateX(-6%)' }, '100%': { transform: 'translateX(106%)' } },
        glow: { '0%,100%': { opacity: '0.45', transform: 'scale(1)' }, '50%': { opacity: '0.8', transform: 'scale(1.06)' } },
        sway: { '0%,100%': { transform: 'rotate(-1.5deg)' }, '50%': { transform: 'rotate(1.5deg)' } },
      },

      animation: {
        'fade-up': 'fade-up 0.6s cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in': 'fade-in 0.5s ease-out both',
        'scale-in': 'scale-in 0.35s cubic-bezier(0.22, 1, 0.36, 1) both',
        'accordion-down': 'accordion-down 0.25s ease-out',
        'accordion-up': 'accordion-up 0.25s ease-out',
        float: 'float 7s cubic-bezier(0.45, 0, 0.55, 1) infinite',
        'float-slow': 'float 11s cubic-bezier(0.45, 0, 0.55, 1) infinite',
        drift: 'drift 48s linear infinite',
        'drift-slow': 'drift 72s linear infinite',
        glow: 'glow 6s ease-in-out infinite',
        sway: 'sway 9s ease-in-out infinite',
      },

      transitionTimingFunction: {
        selah: 'cubic-bezier(0.22, 1, 0.36, 1)',
        'selah-in-out': 'cubic-bezier(0.65, 0, 0.35, 1)',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
}
export default config
