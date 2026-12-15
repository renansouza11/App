'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Shield, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { addFamilyMemberAction, removeFamilyMemberAction, updateMemberAccessAction } from '@/lib/actions/family'
import { AGE_RANGES } from '@/lib/onboarding'
import { initials } from '@/lib/utils'
import type { FamilyMember } from '@/types/database'

const ROLE_LABEL: Record<string, string> = {
  owner: 'Responsável principal',
  guardian: 'Responsável',
  member: 'Integrante',
  child: 'Criança',
}

export function FamilyMembers({ members, canManage }: { members: FamilyMember[]; canManage: boolean }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()

  const [displayName, setDisplayName] = useState('')
  const [role, setRole] = useState<'guardian' | 'member' | 'child'>('child')
  const [ageRange, setAgeRange] = useState<string>('6-9')
  const [kidsAccess, setKidsAccess] = useState(true)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const result = await addFamilyMemberAction({
        displayName,
        role,
        ageRange: ageRange as never,
        kidsAccessEnabled: kidsAccess,
      })
      if (result.error) { toast.error(result.error); return }
      toast.success(result.success!)
      setDisplayName(''); setOpen(false)
      router.refresh()
    })
  }

  function toggleAccess(member: FamilyMember, value: boolean) {
    startTransition(async () => {
      const result = await updateMemberAccessAction({ memberId: member.id, kidsAccessEnabled: value })
      if (result.error) toast.error(result.error)
      else { toast.success(result.success!); router.refresh() }
    })
  }

  function remove(member: FamilyMember) {
    startTransition(async () => {
      const result = await removeFamilyMemberAction({ memberId: member.id })
      if (result.error) toast.error(result.error)
      else { toast.success(result.success!); router.refresh() }
    })
  }

  return (
    <section className="rounded-2xl border border-border/70 bg-card p-6">
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="font-serif text-base text-forest">Integrantes</h2>
          <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
            Para crianças guardamos apenas apelido e faixa etária.
          </p>
        </div>
        {canManage && (
          <Button size="sm" variant="subtle" onClick={() => setOpen(true)} className="w-full shrink-0 sm:w-auto">
            <Plus className="h-4 w-4" /> Adicionar
          </Button>
        )}
      </div>

      <ul className="divide-y divide-border/70">
        {members.map((member) => (
          <li key={member.id} className="flex items-center justify-between gap-4 py-4 first:pt-0">
            <div className="flex min-w-0 items-center gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest/[0.08] text-xs font-medium text-forest">
                {initials(member.display_name)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[15px] font-medium text-forest">{member.display_name}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
                  <span>{ROLE_LABEL[member.role]}</span>
                  {member.age_range && (<><span aria-hidden>·</span><span>{member.age_range} anos</span></>)}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              {member.role === 'child' && canManage && (
                <div className="flex items-center gap-2">
                  <Label htmlFor={`kids-${member.id}`} className="hidden text-[12px] text-muted-foreground sm:block">
                    SELAH Kids
                  </Label>
                  <Switch
                    id={`kids-${member.id}`}
                    checked={member.kids_access_enabled}
                    onCheckedChange={(v) => toggleAccess(member, v)}
                    disabled={pending}
                  />
                </div>
              )}
              {member.role === 'owner' ? (
                <Badge variant="muted"><Shield /> Você</Badge>
              ) : canManage ? (
                <button
                  type="button"
                  onClick={() => remove(member)}
                  disabled={pending}
                  aria-label={`Remover ${member.display_name}`}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-forest/40 transition-colors hover:border-destructive/40 hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adicionar integrante</DialogTitle>
            <DialogDescription>
              Informe apenas um apelido e a faixa etária. Não pedimos data de nascimento nem documentos.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={submit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="member-name">Nome ou apelido</Label>
              <Input
                id="member-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Lucas"
                required
                maxLength={40}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="member-role">Papel na família</Label>
              <Select value={role} onValueChange={(v) => setRole(v as typeof role)}>
                <SelectTrigger id="member-role"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="guardian">Responsável</SelectItem>
                  <SelectItem value="member">Integrante</SelectItem>
                  <SelectItem value="child">Criança</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="member-age">Faixa etária</Label>
              <Select value={ageRange} onValueChange={setAgeRange}>
                <SelectTrigger id="member-age"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {AGE_RANGES.map((a) => (
                    <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {role === 'child' && (
              <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-border p-4">
                <span>
                  <span className="block text-sm font-medium text-forest">Liberar o SELAH Kids</span>
                  <span className="mt-0.5 block text-[13px] text-muted-foreground">Você pode mudar isso quando quiser.</span>
                </span>
                <Switch checked={kidsAccess} onCheckedChange={setKidsAccess} />
              </label>
            )}

            <Button type="submit" loading={pending} className="w-full" size="lg">
              Adicionar integrante
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  )
}
