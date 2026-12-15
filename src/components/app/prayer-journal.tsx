'use client'

import { useEffect, useMemo, useState, useTransition } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Lock, Plus, Trash2, Users } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { CheckMark } from '@/components/motion/check-mark'
import { createPrayerAction, deletePrayerAction, toggleAnsweredAction } from '@/lib/actions/prayers'
import { CATEGORY_LABEL, PRAYER_CATEGORIES } from '@/lib/prayer-categories'
import { cn } from '@/lib/utils'
import { duration, ease, spring, stagger } from '@/lib/motion'
import type { PrayerCategory, PrayerEntry } from '@/types/database'

function EntryCard({ entry, onRefresh, index }: { entry: PrayerEntry; onRefresh: () => void; index: number }) {
  const [pending, startTransition] = useTransition()
  // Marca o estado logo no toque, para o check não esperar o servidor.
  const [justAnswered, setJustAnswered] = useState(false)

  function toggle() {
    if (!entry.is_answered) setJustAnswered(true)
    startTransition(async () => {
      const result = await toggleAnsweredAction({ id: entry.id, answered: !entry.is_answered })
      if (result.error) {
        setJustAnswered(false)
        toast.error(result.error)
      } else {
        toast.success(result.success!)
        onRefresh()
      }
    })
  }

  function remove() {
    startTransition(async () => {
      const result = await deletePrayerAction({ id: entry.id })
      if (result.error) toast.error(result.error)
      else { toast.success(result.success!); onRefresh() }
    })
  }

  const answered = entry.is_answered || justAnswered

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, transition: { duration: duration.fast } }}
      transition={{ duration: duration.slow, ease: ease.out, delay: Math.min(index, 6) * stagger.tight }}
      className={cn(
        'rounded-3xl bg-card p-5 shadow-subtle transition-colors duration-500',
        answered && 'bg-olive-50',
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="mb-2.5 flex flex-wrap items-center gap-2">
            <Badge variant={entry.kind === 'gratidao' ? 'sun' : 'muted'}>
              {entry.kind === 'gratidao' ? 'Gratidão' : 'Pedido'}
            </Badge>
            <Badge variant="outline">{CATEGORY_LABEL[entry.category]}</Badge>
            {entry.visibility === 'family' ? (
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <Users className="h-3 w-3" /> Família
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <Lock className="h-3 w-3" /> Privado
              </span>
            )}
          </div>

          <p
            className={cn(
              'font-display text-[17px] font-semibold leading-snug text-ink transition-colors duration-500',
              answered && 'text-ink/55 line-through decoration-olive/60',
            )}
          >
            {entry.title}
          </p>
          {entry.body && (
            <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-muted-foreground">{entry.body}</p>
          )}

          <p className="mt-3 text-[11px] text-muted-foreground">
            {new Date(entry.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
            {entry.is_answered && entry.answered_at && (
              <> · respondido em {new Date(entry.answered_at).toLocaleDateString('pt-BR')}</>
            )}
          </p>
        </div>

        <div className="flex shrink-0 gap-1.5">
          <motion.button
            type="button"
            onClick={toggle}
            disabled={pending}
            aria-label={entry.is_answered ? 'Desmarcar como respondido' : 'Marcar como respondido'}
            aria-pressed={answered}
            whileTap={{ scale: 0.88 }}
            animate={answered ? { scale: [1, 1.18, 1] } : { scale: 1 }}
            transition={answered ? { duration: 0.45, ease: ease.out } : spring.snappy}
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-full border transition-colors duration-300',
              answered
                ? 'border-olive bg-olive text-white'
                : 'border-border text-ink/40 hover:border-ink/30 hover:text-ink',
            )}
          >
            {answered ? <CheckMark size={18} /> : <Check className="h-[18px] w-[18px]" />}
          </motion.button>
          <motion.button
            type="button"
            onClick={remove}
            disabled={pending}
            aria-label="Excluir registro"
            whileTap={{ scale: 0.88 }}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border text-ink/35 transition-colors duration-300 hover:border-destructive/40 hover:text-destructive"
          >
            <Trash2 className="h-[17px] w-[17px]" />
          </motion.button>
        </div>
      </div>
    </motion.li>
  )
}

export function PrayerJournal({ entries }: { entries: PrayerEntry[] }) {
  const router = useRouter()
  const params = useSearchParams()
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const [filter, setFilter] = useState<PrayerCategory | 'todas'>('todas')

  const [kind, setKind] = useState<'pedido' | 'gratidao'>('pedido')
  const [category, setCategory] = useState<PrayerCategory>('familia')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [shareWithFamily, setShareWithFamily] = useState(false)

  /* Os atalhos do início chegam como ?novo=gratidao&categoria=saude e abrem o
     formulário já preparado — é o que faz daqueles cartões uma ação real. */
  useEffect(() => {
    const novo = params.get('novo')
    if (novo !== 'pedido' && novo !== 'gratidao') return
    setKind(novo)
    const cat = params.get('categoria')
    if (cat && PRAYER_CATEGORIES.some((c) => c.value === cat)) setCategory(cat as PrayerCategory)
    setOpen(true)
  }, [params])

  const filtered = useMemo(
    () => (filter === 'todas' ? entries : entries.filter((e) => e.category === filter)),
    [entries, filter],
  )
  const pendingEntries = filtered.filter((e) => !e.is_answered)
  const answered = filtered.filter((e) => e.is_answered)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const result = await createPrayerAction({
        kind,
        category,
        title,
        body: body.trim() || undefined,
        visibility: shareWithFamily ? 'family' : 'private',
      })
      if (result.error) { toast.error(result.error); return }
      toast.success(result.success!)
      setTitle(''); setBody(''); setShareWithFamily(false); setOpen(false)
      router.refresh()
    })
  }

  const chips: { value: PrayerCategory | 'todas'; label: string }[] = [
    { value: 'todas', label: 'Todas' },
    ...PRAYER_CATEGORIES.map((c) => ({ value: c.value as PrayerCategory | 'todas', label: c.label })),
  ]

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:px-0">
          {chips.map((c) => {
            const active = filter === c.value
            return (
              <motion.button
                key={String(c.value)}
                type="button"
                onClick={() => setFilter(c.value)}
                whileTap={{ scale: 0.95 }}
                aria-pressed={active}
                className={cn(
                  'relative shrink-0 rounded-full px-4 py-2 text-[13px] font-medium transition-colors duration-300',
                  active ? 'text-ink' : 'text-ink/55 hover:text-ink',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="prayer-filter"
                    className="absolute inset-0 rounded-full bg-sun"
                    transition={spring.snappy}
                  />
                )}
                <span className="relative">{c.label}</span>
              </motion.button>
            )
          })}
        </div>

        <Button onClick={() => setOpen(true)} className="w-full sm:w-auto">
          <Plus className="h-4 w-4" /> Novo registro
        </Button>
      </div>

      <Tabs defaultValue="abertos">
        <TabsList>
          <TabsTrigger value="abertos">Em oração ({pendingEntries.length})</TabsTrigger>
          <TabsTrigger value="respondidos">Respondidos ({answered.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="abertos">
          {pendingEntries.length === 0 ? (
            <EmptyState
              icon={<Plus className="h-5 w-5" />}
              title="Nenhum registro aberto"
              description="Escreva um pedido ou um agradecimento. Fica guardado em privado."
              action={<Button onClick={() => setOpen(true)} variant="subtle" size="sm">Registrar</Button>}
            />
          ) : (
            <ul className="space-y-3">
              <AnimatePresence initial={false}>
                {pendingEntries.map((entry, i) => (
                  <EntryCard key={entry.id} entry={entry} index={i} onRefresh={() => router.refresh()} />
                ))}
              </AnimatePresence>
            </ul>
          )}
        </TabsContent>

        <TabsContent value="respondidos">
          {answered.length === 0 ? (
            <EmptyState
              icon={<Check className="h-5 w-5" />}
              title="Ainda nada marcado como respondido"
              description="Quando um pedido for respondido, marque-o. A retrospectiva mostra o caminho."
            />
          ) : (
            <ul className="space-y-3">
              <AnimatePresence initial={false}>
                {answered.map((entry, i) => (
                  <EntryCard key={entry.id} entry={entry} index={i} onRefresh={() => router.refresh()} />
                ))}
              </AnimatePresence>
            </ul>
          )}
        </TabsContent>
      </Tabs>

      {/* Novo registro */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo registro</DialogTitle>
            <DialogDescription>Privado por padrão. Somente você verá este registro.</DialogDescription>
          </DialogHeader>

          <form onSubmit={submit} className="space-y-5">
            <div className="grid grid-cols-2 gap-2">
              {(['pedido', 'gratidao'] as const).map((k) => (
                <motion.button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  whileTap={{ scale: 0.97 }}
                  aria-pressed={kind === k}
                  className={cn(
                    'relative rounded-2xl px-4 py-3 text-sm font-medium transition-colors duration-300',
                    kind === k ? 'text-ink' : 'bg-muted text-muted-foreground hover:text-ink',
                  )}
                >
                  {kind === k && (
                    <motion.span
                      layoutId="prayer-kind"
                      className="absolute inset-0 rounded-2xl bg-sun"
                      transition={spring.snappy}
                    />
                  )}
                  <span className="relative">{k === 'pedido' ? 'Pedido' : 'Gratidão'}</span>
                </motion.button>
              ))}
            </div>

            <div className="space-y-2">
              <Label htmlFor="prayer-title">Título</Label>
              <Input
                id="prayer-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={kind === 'pedido' ? 'Pelo que você quer orar?' : 'Pelo que você é grato?'}
                required
                maxLength={160}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="prayer-category">Categoria</Label>
              <Select value={category} onValueChange={(v) => setCategory(v as PrayerCategory)}>
                <SelectTrigger id="prayer-category"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PRAYER_CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="prayer-body">Detalhes (opcional)</Label>
              <Textarea
                id="prayer-body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Escreva com as suas palavras."
                maxLength={4000}
              />
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border p-4 transition-colors duration-200 hover:border-ink/20">
              <input
                type="checkbox"
                checked={shareWithFamily}
                onChange={(e) => setShareWithFamily(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#FFC443]"
              />
              <span>
                <span className="block text-sm font-semibold text-ink">Compartilhar com a minha família</span>
                <span className="mt-0.5 block text-[13px] leading-relaxed text-muted-foreground">
                  Os integrantes do seu núcleo poderão ver este registro.
                </span>
              </span>
            </label>

            <Button type="submit" loading={pending} className="w-full" size="lg">
              Salvar registro
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
