'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Check, Heart, Loader2, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Reveal, RevealGroup, RevealItem } from '@/components/motion/reveal'
import { CheckMark } from '@/components/motion/check-mark'
import { completeDevotionalAction, saveReflectionAction, toggleFavoriteAction } from '@/lib/actions/devotionals'
import { spring, stagger } from '@/lib/motion'
import { cn } from '@/lib/utils'
import type { Devotional } from '@/types/database'

interface Props {
  devotional: Devotional
  completed: boolean
  initialReflection: string
  initialFavorited: boolean
}

export function DevotionalReader({ devotional, completed, initialReflection, initialFavorited }: Props) {
  const router = useRouter()
  const [isDone, setIsDone] = useState(completed)
  const [reflection, setReflection] = useState(initialReflection)
  const [favorited, setFavorited] = useState(initialFavorited)
  const [pending, startTransition] = useTransition()
  const [shareOpen, setShareOpen] = useState(false)

  function handleComplete() {
    startTransition(async () => {
      const result = await completeDevotionalAction({
        devotionalId: devotional.id,
        personalReflection: reflection.trim() || undefined,
      })
      if (result.error) {
        toast.error(result.error)
        return
      }
      setIsDone(true)
      toast.success('Devocional concluído.', { description: 'Seu progresso foi registrado.' })
      router.refresh()
    })
  }

  function handleSaveReflection() {
    startTransition(async () => {
      const result = await saveReflectionAction({ devotionalId: devotional.id, personalReflection: reflection })
      if (result.error) toast.error(result.error)
      else toast.success('Reflexão salva.')
      router.refresh()
    })
  }

  function handleFavorite() {
    startTransition(async () => {
      const result = await toggleFavoriteAction({ contentType: 'devotional', contentId: devotional.id })
      if (result.error) { toast.error(result.error); return }
      setFavorited(Boolean(result.favorited))
      toast.success(result.favorited ? 'Adicionado aos favoritos.' : 'Removido dos favoritos.')
    })
  }

  // Frase original do devocional — nunca o texto bíblico, que tem licença própria.
  const shareQuote = devotional.reflection.split(/(?<=\.)\s+/).find((s) => s.length > 60 && s.length < 220)
    ?? devotional.reflection.slice(0, 180)

  async function copyShare() {
    const text = `${shareQuote}\n\n— ${devotional.title}, SELAH`
    try {
      await navigator.clipboard.writeText(text)
      toast.success('Texto copiado.')
    } catch {
      toast.error('Não foi possível copiar. Selecione o texto manualmente.')
    }
  }

  return (
    /* A leitura é o conteúdo: as seções aparecem uma vez, ao entrar em vista,
       e depois ficam paradas. Nada pisca nem se move durante a leitura. */
    <article className="mx-auto max-w-[680px]">
      <Reveal>
      <header>
        <div className="flex items-center gap-2.5">
          <span className="rule-gold" aria-hidden />
          {devotional.theme && (
            <span className="text-[11px] uppercase tracking-[0.16em] text-sun-600">{devotional.theme}</span>
          )}
        </div>
        <h1 className="mt-4 text-display-md text-balance">{devotional.title}</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          {devotional.scripture_reference} · {devotional.reading_minutes} min de leitura
        </p>
      </header>
      </Reveal>

      {/* Passagem bíblica */}
      {devotional.scripture_text && (
        <Reveal delay={0.1} className="mt-9">
        <blockquote className="rounded-3xl border-l-[3px] border-sun bg-surface p-6">
          <p className="font-display text-lg italic leading-relaxed text-ink">“{devotional.scripture_text}”</p>
          <footer className="mt-4 text-sm text-muted-foreground">
            {devotional.scripture_reference}
            {devotional.scripture_version && <> · {devotional.scripture_version}</>}
          </footer>
        </blockquote>
        </Reveal>
      )}

      <RevealGroup className="mt-10 space-y-8" step={stagger.loose} whenVisible>
        {devotional.context && (
          <RevealItem>
          <section>
            <h2 className="text-[11px] uppercase tracking-[0.16em] text-sun-600">Contexto</h2>
            <p className="mt-3 text-[17px] leading-[1.75] text-ink/85">{devotional.context}</p>
          </section>
          </RevealItem>
        )}

        <RevealItem>
        <section>
          <h2 className="text-[11px] uppercase tracking-[0.16em] text-sun-600">Reflexão</h2>
          <p className="mt-3 whitespace-pre-line text-[17px] leading-[1.75] text-ink/85">{devotional.reflection}</p>
        </section>
        </RevealItem>

        {devotional.practical_application && (
          <RevealItem>
          <section>
            <h2 className="text-[11px] uppercase tracking-[0.16em] text-sun-600">Aplicação prática</h2>
            <p className="mt-3 text-[17px] leading-[1.75] text-ink/85">{devotional.practical_application}</p>
          </section>
          </RevealItem>
        )}

        {devotional.reflection_question && (
          <RevealItem>
          <section className="rounded-3xl bg-lilac-100 p-6">
            <h2 className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Para refletir</h2>
            <p className="mt-3 font-display text-xl font-semibold leading-snug text-ink">{devotional.reflection_question}</p>
          </section>
          </RevealItem>
        )}

        {devotional.suggested_prayer && (
          <RevealItem>
          <section className="rounded-3xl bg-blush-100 p-6">
            <h2 className="text-[11px] uppercase tracking-[0.16em] text-sun-600">Oração sugerida</h2>
            <p className="mt-3 font-display text-[17px] italic leading-relaxed text-ink/90">
              {devotional.suggested_prayer}
            </p>
          </section>
          </RevealItem>
        )}
      </RevealGroup>

      {/* Reflexão pessoal */}
      <Reveal className="mt-10" whenVisible>
      <section>
        <label htmlFor="reflexao" className="text-[11px] uppercase tracking-[0.16em] text-sun-600">
          Sua reflexão
        </label>
        <p className="mt-2 text-sm text-muted-foreground">
          Privado. Somente você tem acesso a este registro.
        </p>
        <Textarea
          id="reflexao"
          value={reflection}
          onChange={(e) => setReflection(e.target.value)}
          placeholder="O que ficou de hoje?"
          className="mt-3"
          maxLength={4000}
        />
        {isDone && (
          <Button variant="subtle" size="sm" onClick={handleSaveReflection} disabled={pending} className="mt-3">
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Salvar reflexão
          </Button>
        )}
      </section>
      </Reveal>

      {/* Ações */}
      <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-border pt-8">
        {isDone ? (
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={spring.snappy}
            className="inline-flex items-center gap-2 rounded-full bg-olive-100 px-5 py-3 text-sm font-semibold text-olive-600"
          >
            <CheckMark size={16} aria-hidden /> Concluído
          </motion.div>
        ) : (
          <Button onClick={handleComplete} loading={pending} size="lg">
            <Check className="h-4 w-4" /> Concluir devocional
          </Button>
        )}

        <motion.button
          type="button"
          onClick={handleFavorite}
          disabled={pending}
          aria-label={favorited ? 'Remover dos favoritos' : 'Favoritar'}
          aria-pressed={favorited}
          whileTap={{ scale: 0.85 }}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-ink shadow-subtle transition-colors duration-300 hover:border-ink/20"
        >
          <motion.span
            animate={favorited ? { scale: [1, 1.35, 1] } : { scale: 1 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          >
            <Heart className={cn('h-4 w-4 transition-colors duration-300', favorited && 'fill-sun text-sun-500')} />
          </motion.span>
        </motion.button>

        <motion.button
          type="button"
          onClick={() => setShareOpen(true)}
          aria-label="Compartilhar"
          whileTap={{ scale: 0.85 }}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-ink shadow-subtle transition-colors duration-300 hover:border-ink/20"
        >
          <Share2 className="h-4 w-4" />
        </motion.button>
      </div>

      {/* Compartilhamento */}
      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Compartilhar</DialogTitle>
            <DialogDescription>
              Um trecho autoral do devocional. O texto bíblico não é incluído por questão de licença.
            </DialogDescription>
          </DialogHeader>

          <div className="forest-surface rounded-2xl p-7 text-center">
            <span className="mx-auto mb-5 block h-px w-10 bg-sun" aria-hidden />
            <p className="font-display text-lg leading-snug text-surface">“{shareQuote}”</p>
            <p className="mt-5 text-xs uppercase tracking-[0.16em] text-sun-300">SELAH</p>
          </div>

          <Button onClick={copyShare} className="w-full">Copiar texto</Button>
        </DialogContent>
      </Dialog>
    </article>
  )
}
