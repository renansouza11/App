'use client'

import * as React from 'react'
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { cn } from '@/lib/utils'
import { useDecorativeMotion } from '@/components/motion/use-decorative-motion'

/**
 * Amanhecer — a ilustração do cartão principal do SELAH.
 *
 * Desenho vetorial próprio: o sol nascendo atrás das colinas, nuvens e
 * arbustos. Cada camada se move de forma independente e muito devagar, para
 * que o cartão pareça vivo sem puxar a atenção de quem está lendo.
 *
 * Ocupa uma faixa própria no pé do cartão — nunca passa por cima do texto.
 * Nada aqui se move quando a pessoa pede menos movimento.
 */
export function Sunrise({ className }: { className?: string }) {
  const animated = useDecorativeMotion()
  const ref = React.useRef<HTMLDivElement>(null)

  // Parallax ligado ao ponteiro. Só existe onde há ponteiro de precisão —
  // no celular não há o que seguir, e o toque já tem o seu próprio retorno.
  const [fine, setFine] = React.useState(false)
  React.useEffect(() => {
    setFine(window.matchMedia('(pointer: fine)').matches)
  }, [])

  const px = useMotionValue(0)
  const py = useMotionValue(0)
  const sx = useSpring(px, { stiffness: 90, damping: 22, mass: 0.6 })
  const sy = useSpring(py, { stiffness: 90, damping: 22, mass: 0.6 })

  // Deslocamentos minúsculos: 9px no fundo, 4px na frente.
  const sunX = useTransform(sx, [-1, 1], [-9, 9])
  const sunY = useTransform(sy, [-1, 1], [-5, 5])
  const hillX = useTransform(sx, [-1, 1], [4, -4])

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!animated || !fine || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    px.set(((e.clientX - r.left) / r.width) * 2 - 1)
    py.set(((e.clientY - r.top) / r.height) * 2 - 1)
  }

  return (
    <div
      ref={ref}
      onPointerMove={onPointerMove}
      onPointerLeave={() => { px.set(0); py.set(0) }}
      className={cn('pointer-events-none relative overflow-hidden', className)}
      aria-hidden
    >
      {/* Nuvens. Cada faixa ocupa a largura inteira, para que a travessia
          seja medida pela largura do cartão e não pela da nuvem. */}
      <div className="absolute inset-x-0 top-0 h-[52%]">
        {CLOUDS.map((c, i) => (
          <span
            key={i}
            className={cn('absolute inset-x-0 block', animated && 'animate-drift')}
            style={{ top: `${c.top}%`, animationDuration: `${c.dur}s`, animationDelay: `-${c.delay}s` }}
          >
            <span
              className="block rounded-full bg-white/55 blur-[2px]"
              style={{ width: c.w, height: c.h, marginLeft: `${c.rest}%` }}
            />
          </span>
        ))}
      </div>

      <svg viewBox="0 0 400 150" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMax slice">
        <defs>
          <radialGradient id="selah-sun-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFBEF" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#FFF0C4" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#FFE399" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="selah-hill-back" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D3DFAE" />
            <stop offset="100%" stopColor="#C3D397" />
          </linearGradient>
          <linearGradient id="selah-hill-mid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#B2C47C" />
            <stop offset="100%" stopColor="#9FB266" />
          </linearGradient>
        </defs>

        {/* Sol nascendo: o disco sobe atrás da colina da frente. */}
        <motion.g style={{ x: sunX, y: sunY }}>
          <circle
            cx="200"
            cy="104"
            r="62"
            fill="url(#selah-sun-glow)"
            className={cn(animated && 'animate-glow')}
            style={{ transformOrigin: '200px 104px' }}
          />
          <g className={cn(animated && 'animate-float-slow')} style={{ transformOrigin: '200px 104px' }}>
            <circle cx="200" cy="104" r="27" fill="#FFF7E4" />
            {RAYS.map((a) => {
              const rad = (a * Math.PI) / 180
              return (
                <line
                  key={a}
                  x1={200 + Math.cos(rad) * 35}
                  y1={104 + Math.sin(rad) * 35}
                  x2={200 + Math.cos(rad) * 43}
                  y2={104 + Math.sin(rad) * 43}
                  stroke="#FFF7E4"
                  strokeOpacity="0.8"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              )
            })}
          </g>
        </motion.g>

        {/* Colinas — duas camadas, a da frente um pouco mais escura. */}
        <motion.g style={{ x: hillX }}>
          <path d="M-20 118c46-24 88-26 136-10s94 18 146 0 90-20 148-2v60H-20z" fill="url(#selah-hill-back)" />
          <path d="M-20 136c56-20 100-16 150-2s100 14 156-6 84-12 124 6v32H-20z" fill="url(#selah-hill-mid)" />
        </motion.g>

        {/* Arbustos na colina da frente. */}
        <g className={cn(animated && 'animate-sway')} style={{ transformOrigin: '60px 134px' }}>
          <circle cx="54" cy="134" r="10" fill="#93A85D" />
          <circle cx="67" cy="138" r="7" fill="#A3B671" />
        </g>
        <g className={cn(animated && 'animate-sway')} style={{ transformOrigin: '342px 136px', animationDelay: '-4s' }}>
          <circle cx="342" cy="136" r="8" fill="#93A85D" />
          <circle cx="331" cy="140" r="5.5" fill="#A3B671" />
        </g>
      </svg>
    </div>
  )
}

const RAYS = [200, 225, 250, 270, 290, 315, 340]

/** `rest` é onde cada nuvem fica quando o movimento está desligado. */
const CLOUDS = [
  { top: 10, w: 48, h: 12, dur: 56, delay: 0, rest: 12 },
  { top: 44, w: 32, h: 9, dur: 76, delay: 28, rest: 56 },
  { top: 72, w: 58, h: 14, dur: 92, delay: 60, rest: 74 },
]
