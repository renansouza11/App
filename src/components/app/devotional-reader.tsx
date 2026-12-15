'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Heart, Loader2, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { completeDevotionalAction, saveReflectionAction, toggleFavoriteAction } from '@/lib/actions/devotionals'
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
    <article className="mx-auto max-w-[680px]">
      <header>
        <div className="flex items-center gap-2.5">
          <span className="rule-gold" aria-hidden />
          {devotional.theme && (
            <span className="text-[11px] uppercase tracking-[0.16em] text-gold-600">{devotional.theme}</span>
          )}
        </div>
        <h1 className="mt-4 text-display-md text-balance">{devotional.title}</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          {devotional.scripture_reference} · {devotional.reading_minutes} min de leitura
        </p>
      </header>

      {/* Passagem bíblica */}
      {devotional.scripture_text && (
        <blockquote className="mt-9 rounded-2xl border-l-2 border-gold bg-paper p-6">
          <p className="font-serif text-lg italic leading-relaxed text-forest">“{devotional.scripture_text}”</p>
          <footer className="mt-4 text-sm text-muted-foreground">
            {devotional.scripture_reference}
            {devotional.scripture_version && <> · {devotional.scripture_version}</>}
          </footer>
        </blockquote>
      )}

      <div className="mt-10 space-y-8">
        {devotional.context && (
          <section>
            <h2 className="text-[11px] uppercase tracking-[0.16em] text-gold-600">Contexto</h2>
            <p className="mt-3 text-[17px] leading-[1.75] text-forest/85">{devotional.context}</p>
          </section>
        )}

        <section>
          <h2 className="text-[11px] uppercase tracking-[0.16em] text-gold-600">Reflexão</h2>
          <p className="mt-3 whitespace-pre-line text-[17px] leading-[1.75] text-forest/85">{devotional.reflection}</p>
        </section>

        {devotional.practical_application && (
          <section>
            <h2 className="text-[11px] uppercase tracking-[0.16em] text-gold-600">Aplicação prática</h2>
            <p className="mt-3 text-[17px] leading-[1.75] text-forest/85">{devotional.practical_application}</p>
          </section>
        )}

        {devotional.reflection_question && (
          <section className="rounded-2xl bg-forest/[0.05] p-6">
            <h2 className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Para refletir</h2>
            <p className="mt-3 font-serif text-xl leading-snug text-forest">{devotional.reflection_question}</p>
          </section>
        )}

        {devotional.suggested_prayer && (
          <section className="rounded-2xl border border-border/70 bg-paper p-6">
            <h2 className="text-[11px] uppercase tracking-[0.16em] text-gold-600">Oração sugerida</h2>
            <p className="mt-3 font-serif text-[17px] italic leading-relaxed text-forest/90">
              {devotional.suggested_prayer}
            </p>
          </section>
        )}
      </div>

      {/* Reflexão pessoal */}
      <section className="mt-10">
        <label htmlFor="reflexao" className="text-[11px] uppercase tracking-[0.16em] text-gold-600">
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

      {/* Ações */}
      <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-border/70 pt-8">
        {isDone ? (
          <div className="inline-flex items-center gap-2 rounded-full bg-forest/[0.07] px-5 py-3 text-sm font-medium text-forest">
            <Check className="h-4 w-4 text-gold-600" aria-hidden /> Concluído
          </div>
        ) : (
          <Button onClick={handleComplete} loading={pending} size="lg">
            <Check className="h-4 w-4" /> Concluir devocional
          </Button>
        )}

        <Button variant="subtle" size="icon" onClick={handleFavorite} disabled={pending} aria-label={favorited ? 'Remover dos favoritos' : 'Favoritar'}>
          <Heart className={cn('h-4 w-4', favorited && 'fill-gold text-gold')} />
        </Button>

        <Button variant="subtle" size="icon" onClick={() => setShareOpen(true)} aria-label="Compartilhar">
          <Share2 className="h-4 w-4" />
        </Button>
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
            <span className="mx-auto mb-5 block h-px w-10 bg-gold" aria-hidden />
            <p className="font-serif text-lg leading-snug text-cream">“{shareQuote}”</p>
            <p className="mt-5 text-xs uppercase tracking-[0.16em] text-gold-300">SELAH</p>
          </div>

          <Button onClick={copyShare} className="w-full">Copiar texto</Button>
        </DialogContent>
      </Dialog>
    </article>
  )
}
