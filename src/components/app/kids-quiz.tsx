'use client'

import { useState } from 'react'
import { Check, RotateCcw, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { KidsQuestion } from '@/types/database'

/**
 * Quiz infantil. Não envia dados da criança para lugar nenhum:
 * a pontuação fica no estado local do componente.
 */
export function KidsQuiz({ questions }: { questions: KidsQuestion[] }) {
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [done, setDone] = useState(false)

  const question = questions[index]

  function choose(i: number) {
    if (picked !== null) return
    setPicked(i)
    if (i === question.answerIndex) setScore((s) => s + 1)
  }

  function next() {
    if (index + 1 >= questions.length) { setDone(true); return }
    setIndex(index + 1)
    setPicked(null)
  }

  function restart() {
    setIndex(0); setPicked(null); setScore(0); setDone(false)
  }

  if (done) {
    return (
      <div className="rounded-3xl border border-gold/30 bg-gold/[0.07] p-9 text-center">
        <p className="font-serif text-5xl text-forest">{score}/{questions.length}</p>
        <p className="mt-4 font-serif text-xl text-forest">
          {score === questions.length ? 'Você acertou tudo!' : 'Muito bem!'}
        </p>
        <p className="mt-2 text-[15px] text-muted-foreground">Quer tentar de novo?</p>
        <Button onClick={restart} className="mt-7">
          <RotateCcw className="h-4 w-4" /> Jogar de novo
        </Button>
      </div>
    )
  }

  return (
    <div className="rounded-3xl border border-border/70 bg-card p-7">
      <div className="mb-6 flex items-center justify-between text-sm text-muted-foreground">
        <span>Pergunta {index + 1} de {questions.length}</span>
        <span>{score} {score === 1 ? 'acerto' : 'acertos'}</span>
      </div>

      <p className="font-serif text-2xl leading-snug text-forest">{question.prompt}</p>

      <div className="mt-7 grid gap-3">
        {question.options.map((option, i) => {
          const isAnswer = i === question.answerIndex
          const isPicked = picked === i
          return (
            <button
              key={i}
              type="button"
              onClick={() => choose(i)}
              disabled={picked !== null}
              className={cn(
                'flex items-center justify-between gap-3 rounded-2xl border px-5 py-4 text-left text-[16px] transition-all duration-300 ease-selah',
                picked === null && 'border-border bg-paper hover:border-gold/50 hover:bg-gold/[0.05]',
                picked !== null && isAnswer && 'border-forest bg-forest/[0.07] text-forest',
                picked !== null && isPicked && !isAnswer && 'border-destructive/40 bg-destructive/[0.05]',
                picked !== null && !isAnswer && !isPicked && 'border-border bg-paper opacity-50',
              )}
            >
              <span>{option}</span>
              {picked !== null && isAnswer && <Check className="h-5 w-5 shrink-0 text-forest" />}
              {picked !== null && isPicked && !isAnswer && <X className="h-5 w-5 shrink-0 text-destructive" />}
            </button>
          )
        })}
      </div>

      {picked !== null && (
        <div className="mt-6 animate-fade-up">
          {question.explanation && (
            <p className="rounded-2xl bg-forest/[0.05] px-5 py-4 text-[15px] leading-relaxed text-forest/85">
              {question.explanation}
            </p>
          )}
          <Button onClick={next} className="mt-5 w-full" size="lg">
            {index + 1 >= questions.length ? 'Ver resultado' : 'Próxima pergunta'}
          </Button>
        </div>
      )}
    </div>
  )
}
