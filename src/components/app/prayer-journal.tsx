'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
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
import { createPrayerAction, deletePrayerAction, toggleAnsweredAction } from '@/lib/actions/prayers'
import { CATEGORY_LABEL, PRAYER_CATEGORIES } from '@/lib/prayer-categories'
import { cn } from '@/lib/utils'
import type { PrayerCategory, PrayerEntry } from '@/types/database'

function EntryCard({ entry, onRefresh }: { entry: PrayerEntry; onRefresh: () => void }) {
  const [pending, startTransition] = useTransition()

  function toggle() {
    startTransition(async () => {
      const result = await toggleAnsweredAction({ id: entry.id, answered: !entry.is_answered })
      if (result.error) toast.error(result.error)
      else { toast.success(result.success!); onRefresh() }
    })
  }

  function remove() {
    startTransition(async () => {
      const result = await deletePrayerAction({ id: entry.id })
      if (result.error) toast.error(result.error)
      else { toast.success(result.success!); onRefresh() }
    })
  }

  return (
    <li
      className={cn(
        'rounded-2xl border border-border/70 bg-card p-5 transition-colors',
        entry.is_answered && 'border-forest/20 bg-forest/[0.03]',
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant={entry.kind === 'gratidao' ? 'gold' : 'muted'}>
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

          <p className={cn('font-serif text-[17px] leading-snug text-forest', entry.is_answered && 'line-through decoration-gold/50')}>
            {entry.title}
          </p>
          {entry.body && <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-muted-foreground">{entry.body}</p>}

          <p className="mt-3 text-[11px] text-muted-foreground">
            {new Date(entry.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
            {entry.is_answered && entry.answered_at && (
              <> · respondido em {new Date(entry.answered_at).toLocaleDateString('pt-BR')}</>
            )}
          </p>
        </div>

        <div className="flex shrink-0 gap-1">
          <button
            type="button"
            onClick={toggle}
            disabled={pending}
            aria-label={entry.is_answered ? 'Desmarcar como respondido' : 'Marcar como respondido'}
            className={cn(
              'flex h-9 w-9 items-center justify-center rounded-full border transition-colors',
              entry.is_answered ? 'border-forest bg-forest text-cream' : 'border-border text-forest/50 hover:border-forest/30',
            )}
          >
            <Check className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={remove}
            disabled={pending}
            aria-label="Excluir registro"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-forest/40 transition-colors hover:border-destructive/40 hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </li>
  )
}

export function PrayerJournal({ entries }: { entries: PrayerEntry[] }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const [filter, setFilter] = useState<PrayerCategory | 'todas'>('todas')

  const [kind, setKind] = useState<'pedido' | 'gratidao'>('pedido')
  const [category, setCategory] = useState<PrayerCategory>('familia')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [shareWithFamily, setShareWithFamily] = useState(false)

  const filtered = useMemo(
    () => (filter === 'todas' ? entries : entries.filter((e) => e.category === filter)),
    [entries, filter],
  )
  const open_ = filtered.filter((e) => !e.is_answered)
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

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setFilter('todas')}
            className={cn(
              'shrink-0 rounded-full px-4 py-2 text-sm transition-colors',
              filter === 'todas' ? 'bg-forest text-cream' : 'bg-forest/[0.06] text-forest/70 hover:bg-forest/10',
            )}
          >
            Todas
          </button>
          {PRAYER_CATEGORIES.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => setFilter(c.value)}
              className={cn(
                'shrink-0 rounded-full px-4 py-2 text-sm transition-colors',
                filter === c.value ? 'bg-forest text-cream' : 'bg-forest/[0.06] text-forest/70 hover:bg-forest/10',
              )}
            >
              {c.label}
            </button>
          ))}
        </div>

        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> Novo registro
        </Button>
      </div>

      <Tabs defaultValue="abertos">
        <TabsList>
          <TabsTrigger value="abertos">Em oração ({open_.length})</TabsTrigger>
          <TabsTrigger value="respondidos">Respondidos ({answered.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="abertos">
          {open_.length === 0 ? (
            <EmptyState
              icon={<Plus className="h-5 w-5" />}
              title="Nenhum registro aberto"
              description="Escreva um pedido ou um agradecimento. Fica guardado em privado."
              action={<Button onClick={() => setOpen(true)} variant="subtle" size="sm">Registrar</Button>}
            />
          ) : (
            <ul className="space-y-3">
              {open_.map((entry) => <EntryCard key={entry.id} entry={entry} onRefresh={() => router.refresh()} />)}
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
              {answered.map((entry) => <EntryCard key={entry.id} entry={entry} onRefresh={() => router.refresh()} />)}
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
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className={cn(
                    'rounded-xl border px-4 py-3 text-sm transition-colors',
                    kind === k ? 'border-forest bg-forest/[0.05] font-medium text-forest' : 'border-border text-muted-foreground hover:border-forest/25',
                  )}
                >
                  {k === 'pedido' ? 'Pedido' : 'Gratidão'}
                </button>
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

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-4">
              <input
                type="checkbox"
                checked={shareWithFamily}
                onChange={(e) => setShareWithFamily(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#233D32]"
              />
              <span>
                <span className="block text-sm font-medium text-forest">Compartilhar com a minha família</span>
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
