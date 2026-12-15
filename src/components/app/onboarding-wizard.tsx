'use client'

import { useMemo, useState, useTransition } from 'react'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { FormFeedback } from '@/components/app/form-feedback'
import { AGE_RANGES, COMPOSITIONS, DAILY_MINUTES, EXPERIENCE_MODES, GOALS } from '@/lib/onboarding'
import { completeOnboardingAction } from '@/lib/actions/onboarding'
import { cn } from '@/lib/utils'

interface OptionCardProps {
  selected: boolean
  onClick: () => void
  label: string
  hint?: string
  multi?: boolean
}

function OptionCard({ selected, onClick, label, hint, multi }: OptionCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      role={multi ? 'checkbox' : 'radio'}
      aria-checked={selected}
      className={cn(
        'group flex w-full items-start gap-3.5 rounded-2xl border p-5 text-left transition-all duration-300 ease-selah',
        selected
          ? 'border-forest bg-forest/[0.04] shadow-subtle'
          : 'border-border bg-paper hover:border-forest/25 hover:shadow-subtle',
      )}
    >
      <span
        className={cn(
          'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border transition-colors',
          multi ? 'rounded-md' : 'rounded-full',
          selected ? 'border-forest bg-forest text-cream' : 'border-forest/25 bg-transparent',
        )}
        aria-hidden
      >
        {selected && <Check className="h-3 w-3" strokeWidth={3} />}
      </span>
      <span className="min-w-0">
        <span className="block text-[15px] font-medium text-forest">{label}</span>
        {hint && <span className="mt-0.5 block text-[13px] leading-relaxed text-muted-foreground">{hint}</span>}
      </span>
    </button>
  )
}

const TOTAL_STEPS = 6

export function OnboardingWizard({ defaultFamilyName }: { defaultFamilyName?: string }) {
  const [step, setStep] = useState(0)
  const [error, setError] = useState<string | undefined>()
  const [pending, startTransition] = useTransition()

  const [composition, setComposition] = useState<string>('')
  const [hasChildren, setHasChildren] = useState<boolean | null>(null)
  const [ageRanges, setAgeRanges] = useState<string[]>([])
  const [goals, setGoals] = useState<string[]>([])
  const [dailyMinutes, setDailyMinutes] = useState<number>(10)
  const [experienceMode, setExperienceMode] = useState<string>('ambos')
  const [familyName, setFamilyName] = useState<string>(defaultFamilyName ?? '')

  const toggle = (list: string[], value: string, set: (v: string[]) => void) =>
    set(list.includes(value) ? list.filter((v) => v !== value) : [...list, value])

  const canAdvance = useMemo(() => {
    switch (step) {
      case 0: return composition !== ''
      case 1: return hasChildren !== null
      case 2: return ageRanges.length > 0
      case 3: return goals.length > 0
      case 4: return dailyMinutes > 0
      case 5: return experienceMode !== ''
      default: return false
    }
  }, [step, composition, hasChildren, ageRanges, goals, dailyMinutes, experienceMode])

  // Sem crianças, a pergunta de faixa etária infantil não faz sentido.
  function next() {
    setError(undefined)
    if (step === 1 && hasChildren === false) {
      setAgeRanges(['18+'])
      setStep(3)
      return
    }
    if (step < TOTAL_STEPS - 1) setStep(step + 1)
  }

  function back() {
    setError(undefined)
    if (step === 3 && hasChildren === false) { setStep(1); return }
    if (step > 0) setStep(step - 1)
  }

  function submit() {
    setError(undefined)
    startTransition(async () => {
      const result = await completeOnboardingAction({
        composition,
        hasChildren: Boolean(hasChildren),
        ageRanges,
        goals,
        dailyMinutes,
        experienceMode,
        familyName: familyName.trim() || undefined,
      })
      if (result?.error) setError(result.error)
    })
  }

  const steps = [
    {
      title: 'Qual é a composição da sua família?',
      description: 'Isso define o tipo de conteúdo que você recebe primeiro.',
      body: (
        <div className="grid gap-3">
          {COMPOSITIONS.map((c) => (
            <OptionCard key={c.value} selected={composition === c.value} onClick={() => setComposition(c.value)} label={c.label} hint={c.hint} />
          ))}
        </div>
      ),
    },
    {
      title: 'Existem crianças no núcleo familiar?',
      description: 'Com crianças em casa, liberamos o SELAH Kids e as atividades familiares.',
      body: (
        <div className="grid gap-3 sm:grid-cols-2">
          <OptionCard selected={hasChildren === true} onClick={() => setHasChildren(true)} label="Sim" hint="Temos crianças ou adolescentes" />
          <OptionCard selected={hasChildren === false} onClick={() => setHasChildren(false)} label="Não" hint="Somente adultos" />
        </div>
      ),
    },
    {
      title: 'Qual a faixa etária dos integrantes?',
      description: 'Selecione todas que se aplicam. Usamos apenas para adaptar a linguagem.',
      body: (
        <div className="grid gap-3 sm:grid-cols-2">
          {AGE_RANGES.map((a) => (
            <OptionCard key={a.value} multi selected={ageRanges.includes(a.value)} onClick={() => toggle(ageRanges, a.value, setAgeRanges)} label={a.label} />
          ))}
        </div>
      ),
    },
    {
      title: 'Qual o principal objetivo espiritual?',
      description: 'Pode escolher mais de um. Dá para mudar depois.',
      body: (
        <div className="grid gap-3">
          {GOALS.map((g) => (
            <OptionCard key={g.value} multi selected={goals.includes(g.value)} onClick={() => toggle(goals, g.value, setGoals)} label={g.label} />
          ))}
        </div>
      ),
    },
    {
      title: 'Quanto tempo vocês querem dedicar por dia?',
      description: 'Seja realista. Constância vale mais que duração.',
      body: (
        <div className="grid gap-3 sm:grid-cols-2">
          {DAILY_MINUTES.map((d) => (
            <OptionCard key={d.value} selected={dailyMinutes === d.value} onClick={() => setDailyMinutes(d.value)} label={d.label} hint={d.hint} />
          ))}
        </div>
      ),
    },
    {
      title: 'Preferem experiências individuais ou em família?',
      description: 'Último passo.',
      body: (
        <>
          <div className="grid gap-3">
            {EXPERIENCE_MODES.map((e) => (
              <OptionCard key={e.value} selected={experienceMode === e.value} onClick={() => setExperienceMode(e.value)} label={e.label} hint={e.hint} />
            ))}
          </div>
          <div className="mt-7 space-y-2">
            <Label htmlFor="familyName">Como quer chamar a sua família no SELAH? (opcional)</Label>
            <Input
              id="familyName"
              value={familyName}
              onChange={(e) => setFamilyName(e.target.value)}
              placeholder="Família Souza"
              maxLength={60}
            />
          </div>
        </>
      ),
    },
  ]

  const current = steps[step]
  const progress = ((step + 1) / TOTAL_STEPS) * 100
  const isLast = step === TOTAL_STEPS - 1

  return (
    <div>
      {/* Progresso */}
      <div className="mb-10">
        <div className="mb-3 flex items-center justify-between text-xs text-muted-foreground">
          <span>Passo {step + 1} de {TOTAL_STEPS}</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="h-1 w-full overflow-hidden rounded-full bg-forest/10">
          <div
            className="h-full rounded-full bg-gold transition-all duration-500 ease-selah"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div key={step} className="animate-fade-up">
        <h1 className="text-display-sm text-balance">{current.title}</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{current.description}</p>
        <div className="mt-8">{current.body}</div>
      </div>

      {error && <div className="mt-6"><FormFeedback error={error} /></div>}

      <div className="mt-10 flex items-center justify-between gap-4">
        <Button type="button" variant="ghost" onClick={back} disabled={step === 0 || pending}>
          <ArrowLeft className="h-4 w-4" /> Voltar
        </Button>

        {isLast ? (
          <Button type="button" onClick={submit} loading={pending} disabled={!canAdvance} size="lg">
            Concluir e começar
          </Button>
        ) : (
          <Button type="button" onClick={next} disabled={!canAdvance} size="lg">
            Continuar <ArrowRight className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  )
}
