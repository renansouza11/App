'use client'

import * as React from 'react'
import Link from 'next/link'
import { Sparkles, AlertTriangle, Lock, Copy, Check } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { PlanTier } from '@/types/database'

type Feature = 'devotional' | 'family_questions' | 'kids' | 'journey' | 'reading_plan' | 'age_adaptation'

interface FeatureDef {
  id: Feature
  label: string
  description: string
  premium?: boolean
}

const FEATURES: FeatureDef[] = [
  { id: 'devotional', label: 'Devocional', description: 'Um devocional sob medida para o seu momento.' },
  { id: 'family_questions', label: 'Conversa em família', description: 'Perguntas para a mesa, sem preparo.' },
  { id: 'kids', label: 'História para as crianças', description: 'Um episódio bíblico contado por faixa etária.' },
  { id: 'journey', label: 'Jornada', description: 'Uma trilha de vários dias sobre um tema.', premium: true },
  { id: 'reading_plan', label: 'Plano de leitura', description: 'Uma sequência de capítulos com um objetivo.', premium: true },
  { id: 'age_adaptation', label: 'Adaptar um texto', description: 'Reescreve um texto seu para a idade da criança.' },
]

const AUDIENCES = [
  { value: 'individual', label: 'Para mim' },
  { value: 'couple', label: 'Para o casal' },
  { value: 'family', label: 'Para a família' },
  { value: 'kids', label: 'Para as crianças' },
]

const AGE_RANGES = ['0-5', '6-9', '10-12', '13-17']

function NativeSelect({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'h-12 w-full appearance-none rounded-xl border border-input bg-paper px-4 text-base text-forest',
        'focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30',
        className,
      )}
      {...props}
    />
  )
}

interface AiStudioProps {
  tier: PlanTier
  quota: number
  used: number
  configured: boolean
}

interface GenerationResult {
  data: Record<string, unknown>
  disclaimer: string
  usage: { used: number; quota: number }
}

export function AiStudio({ tier, quota, used: initialUsed, configured }: AiStudioProps) {
  const [feature, setFeature] = React.useState<Feature>('devotional')
  const [pending, setPending] = React.useState(false)
  const [result, setResult] = React.useState<GenerationResult | null>(null)
  const [error, setError] = React.useState<{ message: string; code?: string } | null>(null)
  const [used, setUsed] = React.useState(initialUsed)

  const isPaid = tier !== 'free'
  const isPremium = tier === 'premium'
  const current = FEATURES.find((f) => f.id === feature)!
  const lockedByPlan = !isPaid || (current.premium && !isPremium)
  const quotaSpent = quota > 0 && used >= quota

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setPending(true)
    setError(null)
    setResult(null)

    const body: Record<string, unknown> = { feature }
    switch (feature) {
      case 'devotional':
        body.theme = (form.get('theme') as string) || undefined
        body.audience = form.get('audience')
        body.minutes = Number(form.get('minutes'))
        break
      case 'journey':
        body.theme = form.get('theme')
        body.audience = form.get('audience')
        body.days = Number(form.get('days'))
        break
      case 'family_questions':
        body.theme = form.get('theme')
        break
      case 'kids':
        body.valueTheme = form.get('valueTheme')
        body.ageRange = form.get('ageRange')
        break
      case 'reading_plan':
        body.goal = form.get('goal')
        body.days = Number(form.get('days'))
        break
      case 'age_adaptation':
        body.text = form.get('text')
        body.ageRange = form.get('ageRange')
        break
    }

    try {
      const response = await fetch('/api/ai/gerar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const payload = (await response.json()) as Record<string, unknown>

      if (!response.ok) {
        setError({ message: (payload.error as string) ?? 'Não foi possível gerar agora.', code: payload.code as string })
        return
      }

      setResult(payload as unknown as GenerationResult)
      const usage = payload.usage as { used: number } | undefined
      if (usage) setUsed(usage.used)
    } catch {
      setError({ message: 'Falha de conexão. Tente novamente em instantes.' })
    } finally {
      setPending(false)
    }
  }

  if (!configured) {
    return (
      <div className="selah-card p-8">
        <h2 className="font-serif text-xl text-forest">A geração por IA não está configurada</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
          Esta instalação ainda não tem a chave da API configurada. Nenhuma geração é simulada: enquanto a chave não
          estiver presente, o recurso fica indisponível.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Seletor de funcionalidade */}
      <div className="-mx-5 flex gap-2.5 overflow-x-auto px-5 pb-1 no-scrollbar lg:mx-0 lg:flex-wrap lg:px-0">
        {FEATURES.map((item) => {
          const active = item.id === feature
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setFeature(item.id)
                setResult(null)
                setError(null)
              }}
              aria-pressed={active}
              className={cn(
                'shrink-0 rounded-full border px-4 py-2 text-[13px] transition-all duration-300 ease-selah',
                active
                  ? 'border-forest bg-forest text-cream'
                  : 'border-forest/15 text-forest/70 hover:border-forest/35 hover:text-forest',
              )}
            >
              {item.label}
              {item.premium && <span className="ml-1.5 text-[11px] text-gold">Premium</span>}
            </button>
          )
        })}
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:items-start">
        {/* Formulário */}
        <div className="selah-card p-6">
          <p className="text-[15px] leading-relaxed text-muted-foreground">{current.description}</p>

          {lockedByPlan ? (
            <div className="mt-6 rounded-xl border border-gold/30 bg-gold/[0.07] p-5">
              <Lock className="h-4 w-4 text-gold-600" aria-hidden />
              <p className="mt-3 text-sm leading-relaxed text-forest">
                {current.premium
                  ? 'Esta geração faz parte do plano SELAH Premium.'
                  : 'A geração personalizada está disponível nos planos pagos.'}
              </p>
              <Button asChild variant="gold" size="sm" className="mt-4">
                <Link href="/app/assinatura">Ver planos</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              {feature === 'devotional' && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="theme">Tema (opcional)</Label>
                    <Input id="theme" name="theme" maxLength={80} placeholder="Ansiedade no trabalho" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="audience">Para quem</Label>
                    <NativeSelect id="audience" name="audience" defaultValue="individual">
                      {AUDIENCES.map((a) => (
                        <option key={a.value} value={a.value}>{a.label}</option>
                      ))}
                    </NativeSelect>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="minutes">Tempo de leitura</Label>
                    <NativeSelect id="minutes" name="minutes" defaultValue="8">
                      <option value="5">5 minutos</option>
                      <option value="8">8 minutos</option>
                      <option value="12">12 minutos</option>
                      <option value="20">20 minutos</option>
                    </NativeSelect>
                  </div>
                </>
              )}

              {feature === 'journey' && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="theme">Tema da jornada</Label>
                    <Input id="theme" name="theme" required minLength={3} maxLength={80} placeholder="Reconstruir a confiança" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="audience">Para quem</Label>
                    <NativeSelect id="audience" name="audience" defaultValue="family">
                      {AUDIENCES.map((a) => (
                        <option key={a.value} value={a.value}>{a.label}</option>
                      ))}
                    </NativeSelect>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="days">Duração</Label>
                    <NativeSelect id="days" name="days" defaultValue="7">
                      <option value="5">5 dias</option>
                      <option value="7">7 dias</option>
                      <option value="14">14 dias</option>
                      <option value="21">21 dias</option>
                    </NativeSelect>
                  </div>
                </>
              )}

              {feature === 'family_questions' && (
                <div className="space-y-2">
                  <Label htmlFor="theme">Assunto da conversa</Label>
                  <Input id="theme" name="theme" required minLength={3} maxLength={80} placeholder="Gratidão" />
                </div>
              )}

              {feature === 'kids' && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="valueTheme">Valor a trabalhar</Label>
                    <Input id="valueTheme" name="valueTheme" required minLength={3} maxLength={40} placeholder="Coragem" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ageRange">Faixa etária</Label>
                    <NativeSelect id="ageRange" name="ageRange" defaultValue="6-9">
                      {AGE_RANGES.map((r) => (
                        <option key={r} value={r}>{r} anos</option>
                      ))}
                    </NativeSelect>
                  </div>
                </>
              )}

              {feature === 'reading_plan' && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="goal">Objetivo do plano</Label>
                    <Input id="goal" name="goal" required minLength={3} maxLength={80} placeholder="Conhecer os evangelhos" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="days">Duração</Label>
                    <NativeSelect id="days" name="days" defaultValue="14">
                      <option value="7">7 dias</option>
                      <option value="14">14 dias</option>
                      <option value="21">21 dias</option>
                      <option value="30">30 dias</option>
                    </NativeSelect>
                  </div>
                </>
              )}

              {feature === 'age_adaptation' && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="text">Texto a adaptar</Label>
                    <Textarea id="text" name="text" required minLength={20} maxLength={4000} rows={7} placeholder="Cole aqui o texto que você quer explicar para a criança." />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ageRange">Faixa etária</Label>
                    <NativeSelect id="ageRange" name="ageRange" defaultValue="6-9">
                      {AGE_RANGES.map((r) => (
                        <option key={r} value={r}>{r} anos</option>
                      ))}
                    </NativeSelect>
                  </div>
                </>
              )}

              <Button type="submit" loading={pending} disabled={quotaSpent} className="w-full">
                {!pending && <Sparkles className="h-4 w-4" aria-hidden />}
                {pending ? 'Gerando…' : 'Gerar'}
              </Button>

              <p className="text-center text-[12px] text-muted-foreground">
                {quotaSpent
                  ? `Você usou as ${quota} gerações deste mês.`
                  : `${Math.max(quota - used, 0)} de ${quota} gerações restantes neste mês.`}
              </p>
            </form>
          )}
        </div>

        {/* Resultado */}
        <div className="min-w-0">
          {error && <ErrorPanel message={error.message} code={error.code} />}
          {!error && !result && !pending && (
            <div className="rounded-2xl border border-dashed border-border bg-paper/60 p-10 text-center">
              <Sparkles className="mx-auto h-5 w-5 text-gold" aria-hidden />
              <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
                O que você gerar aparece aqui. Toda referência bíblica é verificada antes de a resposta ser exibida —
                se alguma não existir, a geração inteira é descartada.
              </p>
            </div>
          )}
          {pending && <GeneratingPanel />}
          {result && <ResultPanel result={result} />}
        </div>
      </div>
    </div>
  )
}

function GeneratingPanel() {
  return (
    <div className="selah-card space-y-4 p-8">
      <div className="skeleton h-7 w-2/3 rounded-lg" />
      <div className="skeleton h-4 w-1/3 rounded" />
      <div className="space-y-2.5 pt-4">
        <div className="skeleton h-4 w-full rounded" />
        <div className="skeleton h-4 w-full rounded" />
        <div className="skeleton h-4 w-5/6 rounded" />
        <div className="skeleton h-4 w-full rounded" />
        <div className="skeleton h-4 w-3/4 rounded" />
      </div>
    </div>
  )
}

function ErrorPanel({ message, code }: { message: string; code?: string }) {
  return (
    <div className="rounded-2xl border border-destructive/25 bg-destructive/[0.04] p-7">
      <AlertTriangle className="h-5 w-5 text-destructive" aria-hidden />
      <p className="mt-3 text-[15px] leading-relaxed text-forest">{message}</p>
      {code === 'invalid_reference' && (
        <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
          A resposta citou uma passagem que não passou na verificação do cânone, então foi descartada inteira em vez de
          ser mostrada a você. Tente de novo ou mude o tema.
        </p>
      )}
      {code === 'plan_required' && (
        <Button asChild variant="outline" size="sm" className="mt-4">
          <Link href="/app/assinatura">Ver planos</Link>
        </Button>
      )}
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
      <div className="mt-2 whitespace-pre-line text-[15px] leading-[1.75] text-forest/90">{children}</div>
    </div>
  )
}

function str(data: Record<string, unknown>, key: string) {
  const value = data[key]
  return typeof value === 'string' ? value : ''
}

function ResultPanel({ result }: { result: GenerationResult }) {
  const data = result.data
  const [copied, setCopied] = React.useState(false)

  const plainText = React.useMemo(() => JSON.stringify(data, null, 2), [data])

  async function copy() {
    try {
      await navigator.clipboard.writeText(plainText)
      setCopied(true)
      toast.success('Conteúdo copiado.')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Não foi possível copiar.')
    }
  }

  const steps = Array.isArray(data.steps) ? (data.steps as Record<string, unknown>[]) : []
  const questions = Array.isArray(data.questions) ? (data.questions as unknown[]) : []
  const readings = Array.isArray(data.readings) ? (data.readings as Record<string, unknown>[]) : []

  return (
    <article className="selah-card overflow-hidden">
      <div className="border-b border-border/70 px-7 py-5">
        <Badge variant="gold">
          <Sparkles aria-hidden />
          Gerado com IA
        </Badge>
      </div>

      <div className="space-y-7 px-7 py-7">
        {str(data, 'title') && <h2 className="font-serif text-[27px] leading-[1.2] text-forest">{str(data, 'title')}</h2>}
        {str(data, 'subtitle') && <p className="-mt-4 text-[15px] text-muted-foreground">{str(data, 'subtitle')}</p>}

        {str(data, 'scriptureReference') && (
          <p className="rule-gold pt-5 font-serif text-lg text-forest">{str(data, 'scriptureReference')}</p>
        )}

        {str(data, 'summary') && <Field label="Resumo">{str(data, 'summary')}</Field>}
        {str(data, 'description') && <Field label="Sobre">{str(data, 'description')}</Field>}
        {str(data, 'objective') && <Field label="Objetivo">{str(data, 'objective')}</Field>}
        {str(data, 'context') && <Field label="Contexto">{str(data, 'context')}</Field>}
        {str(data, 'reflection') && <Field label="Reflexão">{str(data, 'reflection')}</Field>}
        {str(data, 'body') && <Field label="História">{str(data, 'body')}</Field>}
        {str(data, 'adapted') && <Field label="Texto adaptado">{str(data, 'adapted')}</Field>}
        {str(data, 'guardianNote') && <Field label="Para quem conduz">{str(data, 'guardianNote')}</Field>}
        {str(data, 'practicalApplication') && <Field label="Para hoje">{str(data, 'practicalApplication')}</Field>}
        {str(data, 'reflectionQuestion') && <Field label="Pergunta">{str(data, 'reflectionQuestion')}</Field>}
        {str(data, 'activity') && <Field label="Atividade">{str(data, 'activity')}</Field>}

        {questions.length > 0 && (
          <Field label="Perguntas">
            <ol className="space-y-3">
              {questions.map((question, index) => {
                if (typeof question === 'string') {
                  return (
                    <li key={index} className="flex gap-3">
                      <span className="font-serif text-gold">{index + 1}</span>
                      <span>{question}</span>
                    </li>
                  )
                }
                const q = question as Record<string, unknown>
                const options = Array.isArray(q.options) ? (q.options as string[]) : []
                const answerIndex = typeof q.answerIndex === 'number' ? q.answerIndex : -1
                return (
                  <li key={index} className="rounded-xl border border-border/70 bg-paper/60 p-4">
                    <p className="text-forest">{String(q.prompt ?? '')}</p>
                    <ul className="mt-2.5 space-y-1.5 text-[14px]">
                      {options.map((option, optionIndex) => (
                        <li
                          key={optionIndex}
                          className={cn(optionIndex === answerIndex ? 'text-forest' : 'text-muted-foreground')}
                        >
                          {optionIndex === answerIndex ? '• ' : '◦ '}
                          {option}
                        </li>
                      ))}
                    </ul>
                    {typeof q.explanation === 'string' && (
                      <p className="mt-2.5 text-[13px] text-muted-foreground">{q.explanation}</p>
                    )}
                  </li>
                )
              })}
            </ol>
          </Field>
        )}

        {steps.length > 0 && (
          <Field label={`${steps.length} etapas`}>
            <ol className="space-y-5">
              {steps.map((step, index) => (
                <li key={index} className="rounded-xl border border-border/70 bg-paper/60 p-5">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-gold-600">Dia {String(step.dayNumber ?? index + 1)}</p>
                  <p className="mt-1.5 font-serif text-lg text-forest">{String(step.title ?? '')}</p>
                  {typeof step.scriptureReference === 'string' && (
                    <p className="mt-1 text-[13px] text-muted-foreground">{step.scriptureReference}</p>
                  )}
                  {typeof step.content === 'string' && (
                    <p className="mt-3 whitespace-pre-line text-[14px] leading-[1.7] text-forest/85">{step.content}</p>
                  )}
                  {typeof step.activity === 'string' && (
                    <p className="mt-3 text-[13px] text-muted-foreground">Atividade: {step.activity}</p>
                  )}
                </li>
              ))}
            </ol>
          </Field>
        )}

        {readings.length > 0 && (
          <Field label="Leituras">
            <ol className="divide-y divide-border/70 overflow-hidden rounded-xl border border-border/70">
              {readings.map((reading, index) => (
                <li key={index} className="flex items-baseline gap-4 bg-paper/60 px-4 py-3">
                  <span className="w-12 shrink-0 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                    Dia {String(reading.day ?? index + 1)}
                  </span>
                  <span className="font-serif text-forest">{String(reading.reference ?? '')}</span>
                  {typeof reading.note === 'string' && (
                    <span className="text-[13px] text-muted-foreground">{reading.note}</span>
                  )}
                </li>
              ))}
            </ol>
          </Field>
        )}

        {str(data, 'suggestedPrayer') && (
          <div className="rounded-xl bg-forest/[0.04] p-5">
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Oração sugerida</p>
            <p className="mt-2 font-serif text-[17px] leading-[1.7] text-forest">{str(data, 'suggestedPrayer')}</p>
          </div>
        )}
      </div>

      <footer className="flex flex-col gap-4 border-t border-border/70 px-7 py-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-md text-[12px] leading-relaxed text-muted-foreground">{result.disclaimer}</p>
        <Button type="button" variant="subtle" size="sm" onClick={copy} className="shrink-0">
          {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
          {copied ? 'Copiado' : 'Copiar'}
        </Button>
      </footer>
    </article>
  )
}
