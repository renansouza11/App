'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { CalendarPlus, Check } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { completeActivityAction, scheduleActivityAction } from '@/lib/actions/family'
import { toDateKey } from '@/lib/utils'

export function ActivityRunner({ activityId, alreadyDone }: { activityId: string; alreadyDone: boolean }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [open, setOpen] = useState(false)
  const [date, setDate] = useState(toDateKey())
  const [note, setNote] = useState('')

  function complete() {
    startTransition(async () => {
      const result = await completeActivityAction({ activityId, note: note.trim() || undefined })
      if (result.error) toast.error(result.error)
      else { toast.success(result.success!); router.refresh() }
    })
  }

  function schedule() {
    startTransition(async () => {
      const result = await scheduleActivityAction({ activityId, scheduledFor: date })
      if (result.error) { toast.error(result.error); return }
      toast.success(result.success!)
      setOpen(false)
      router.refresh()
    })
  }

  return (
    <div className="mt-10 border-t border-border/70 pt-8">
      <Label htmlFor="activity-note" className="text-[11px] uppercase tracking-[0.16em] text-gold-600">
        Registro da família (opcional)
      </Label>
      <Textarea
        id="activity-note"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Como foi? O que apareceu na conversa?"
        className="mt-3 min-h-[100px]"
        maxLength={1000}
      />

      <div className="mt-5 flex flex-wrap gap-3">
        <Button onClick={complete} loading={pending}>
          <Check className="h-4 w-4" /> {alreadyDone ? 'Registrar novamente' : 'Marcar como feita'}
        </Button>
        <Button variant="subtle" onClick={() => setOpen(true)}>
          <CalendarPlus className="h-4 w-4" /> Agendar
        </Button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Agendar atividade</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="activity-date">Data</Label>
            <Input id="activity-date" type="date" value={date} min={toDateKey()} onChange={(e) => setDate(e.target.value)} />
          </div>
          <Button onClick={schedule} loading={pending} className="w-full">
            Adicionar ao calendário
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  )
}
