'use client'

import * as React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { cn, toDateKey } from '@/lib/utils'
import { duration, ease, spring } from '@/lib/motion'
import { CheckMark } from '@/components/motion/check-mark'

const LETTERS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

type Day = {
  key: string
  label: string
  number: number
  isToday: boolean
  done: boolean
}

/**
 * Faixa dos últimos sete dias.
 *
 * Tocar num dia mostra o que aconteceu nele — o estado vem de
 * `completedDates`, que são os dias com devocional concluído no banco. A
 * seleção é informativa: nenhum dia aqui é decorativo.
 */
export function WeekStrip({ completedDates }: { completedDates: string[] }) {
  const days = React.useMemo<Day[]>(() => {
    const done = new Set(completedDates)
    const today = toDateKey()
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date()
      date.setDate(date.getDate() - (6 - i))
      const key = toDateKey(date)
      return {
        key,
        label: LETTERS[date.getDay()],
        number: date.getDate(),
        isToday: key === today,
        done: done.has(key),
      }
    })
  }, [completedDates])

  const [selected, setSelected] = React.useState(() => days[days.length - 1]?.key)
  const current = days.find((d) => d.key === selected) ?? days[days.length - 1]

  return (
    <div>
      <div className="flex items-stretch justify-between gap-1">
        {days.map((day) => {
          const active = day.key === selected
          return (
            <button
              key={day.key}
              type="button"
              onClick={() => setSelected(day.key)}
              aria-pressed={active}
              className="group flex flex-1 flex-col items-center gap-2 rounded-2xl py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
            >
              <span
                className={cn(
                  'text-[11px] font-medium transition-colors duration-300',
                  active ? 'text-ink' : 'text-muted-foreground',
                )}
              >
                {day.label}
              </span>

              <motion.span
                className="relative flex h-11 w-11 items-center justify-center rounded-full"
                animate={{ scale: active ? 1.06 : 1 }}
                whileTap={{ scale: 0.92 }}
                transition={spring.snappy}
              >
                {/* O círculo amarelo é único e desliza até o dia escolhido. */}
                {active && (
                  <motion.span
                    layoutId="week-selected"
                    className="absolute inset-0 rounded-full bg-sun shadow-sun"
                    transition={spring.snappy}
                  />
                )}
                {!active && (
                  <span
                    className={cn(
                      'absolute inset-0 rounded-full transition-colors duration-300',
                      day.done ? 'bg-sun/25' : 'bg-sand-200/80',
                      day.isToday && 'ring-1 ring-ink/25',
                    )}
                  />
                )}
                <span
                  className={cn(
                    'relative text-[15px] transition-colors duration-300',
                    active ? 'font-bold text-ink' : day.done ? 'font-semibold text-ink/80' : 'text-ink/45',
                  )}
                >
                  {day.number}
                </span>
                {day.done && !active && (
                  <span className="absolute -bottom-0.5 h-1.5 w-1.5 rounded-full bg-sun-500" aria-hidden />
                )}
              </motion.span>

              <span className="sr-only">
                {day.isToday ? 'Hoje' : `Dia ${day.number}`}
                {day.done ? ', devocional concluído' : ', sem registro'}
              </span>
            </button>
          )
        })}
      </div>

      {/* Linha de estado do dia escolhido. */}
      <div className="mt-4 flex min-h-[20px] items-center justify-center">
        <AnimatePresence mode="wait">
          <motion.p
            key={current?.key}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: duration.fast, ease: ease.out }}
            className="flex items-center gap-1.5 text-[13px] text-muted-foreground"
            aria-live="polite"
          >
            {current?.done ? (
              <>
                <CheckMark className="text-olive" size={14} />
                <span className="text-ink/75">
                  {current.isToday ? 'Devocional de hoje concluído' : `Devocional concluído no dia ${current.number}`}
                </span>
              </>
            ) : (
              <span>{current?.isToday ? 'Seu devocional de hoje ainda não foi lido' : 'Sem registro neste dia'}</span>
            )}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  )
}
