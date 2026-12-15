import { cn } from '@/lib/utils'
import { toDateKey } from '@/lib/utils'

const LETTERS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

/** Faixa dos últimos 7 dias com marcação dos dias concluídos. */
export function WeekStrip({ completedDates }: { completedDates: string[] }) {
  const done = new Set(completedDates)
  const today = toDateKey()

  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date()
    date.setDate(date.getDate() - (6 - i))
    const key = toDateKey(date)
    return { key, label: LETTERS[date.getDay()], number: date.getDate(), isToday: key === today, done: done.has(key) }
  })

  return (
    <div className="flex items-end justify-between gap-1">
      {days.map((day) => (
        <div key={day.key} className="flex flex-1 flex-col items-center gap-2">
          <span className="text-[11px] text-muted-foreground">{day.label}</span>
          <span
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-full text-sm transition-colors duration-300',
              day.isToday && 'ring-2 ring-gold ring-offset-2 ring-offset-card',
              day.done ? 'bg-forest font-medium text-cream' : 'bg-forest/[0.06] text-forest/55',
            )}
            aria-label={`Dia ${day.number}${day.done ? ', concluído' : ''}${day.isToday ? ', hoje' : ''}`}
          >
            {day.number}
          </span>
        </div>
      ))}
    </div>
  )
}
