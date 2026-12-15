import * as React from 'react'

/**
 * Ilustrações pontuais do SELAH.
 *
 * Desenho vetorial próprio, em traço simples e formas cheias — a mesma
 * linguagem do amanhecer do cartão principal, em escala pequena. Nenhuma
 * delas carrega informação: todas são decorativas e ficam fora da árvore de
 * acessibilidade.
 */
type SpotProps = { className?: string; size?: number }

function Frame({ children, size = 44, className }: SpotProps & { children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden>
      {children}
    </svg>
  )
}

/** Pequeno jardim — pausa e reflexão. */
export function SpotGarden(props: SpotProps) {
  return (
    <Frame {...props}>
      <path d="M24 40V22" stroke="#5C6A2D" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M24 26c-7 0-11-4-11-10 6 0 11 4 11 10z" fill="#91A64A" />
      <path d="M24 22c7-1 10-5 10-11-6 0-10 5-10 11z" fill="#B3C877" />
      <path d="M14 40h20" stroke="#5C6A2D" strokeWidth="2.5" strokeLinecap="round" />
    </Frame>
  )
}

/** Bíblia aberta — leitura. */
export function SpotBible(props: SpotProps) {
  return (
    <Frame {...props}>
      <path d="M24 16c-4-3-9-4-14-3v22c5-1 10 0 14 3 4-3 9-4 14-3V13c-5-1-10 0-14 3z" fill="#FAF9F6" stroke="#45423F" strokeWidth="2" strokeLinejoin="round" />
      <path d="M24 16v22" stroke="#45423F" strokeWidth="2" />
      <path d="M28 24h6M28 29h6M14 24h6M14 29h6" stroke="#B57C0D" strokeWidth="1.8" strokeLinecap="round" />
    </Frame>
  )
}

/** Família reunida. */
export function SpotFamily(props: SpotProps) {
  return (
    <Frame {...props}>
      <circle cx="18" cy="17" r="5" fill="#CF8475" />
      <circle cx="31" cy="19" r="4" fill="#91A64A" />
      <path d="M9 38c0-6 4-10 9-10s9 4 9 10z" fill="#F4D4CE" />
      <path d="M24 38c0-5 3-8 7-8s7 3 7 8z" fill="#B3C877" />
      <circle cx="27" cy="31" r="3" fill="#FFC443" />
      <path d="M22 40c0-3 2-5 5-5s5 2 5 5z" fill="#FFD46B" />
    </Frame>
  )
}

/** Mãos em oração. */
export function SpotPrayer(props: SpotProps) {
  return (
    <Frame {...props}>
      <path d="M22 40V20c0-3-2-6-4-6s-3 3-3 6v12c0 5 3 8 7 8z" fill="#F4D4CE" stroke="#CF8475" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M26 40V20c0-3 2-6 4-6s3 3 3 6v12c0 5-3 8-7 8z" fill="#FBECE9" stroke="#CF8475" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M24 10v4" stroke="#FFC443" strokeWidth="2.4" strokeLinecap="round" />
    </Frame>
  )
}

/** Coração — gratidão. */
export function SpotGratitude(props: SpotProps) {
  return (
    <Frame {...props}>
      <path
        d="M24 38S11 30 11 21.5C11 17 14.3 14 18.2 14c2.5 0 4.6 1.3 5.8 3.3C25.2 15.3 27.3 14 29.8 14 33.7 14 37 17 37 21.5 37 30 24 38 24 38z"
        fill="#FFC443"
        stroke="#B57C0D"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </Frame>
  )
}

/** Vela acesa — intenções do dia. */
export function SpotCandle(props: SpotProps) {
  return (
    <Frame {...props}>
      <rect x="18" y="20" width="12" height="20" rx="3" fill="#DED7F8" stroke="#8E7BD8" strokeWidth="1.6" />
      <path d="M24 18c3-2 3-5 0-8-3 3-3 6 0 8z" fill="#FFC443" />
      <path d="M18 40h12" stroke="#8E7BD8" strokeWidth="1.8" strokeLinecap="round" />
    </Frame>
  )
}
