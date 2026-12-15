'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { updatePreferencesAction, updateProfileAction } from '@/lib/actions/profile'
import { DAILY_MINUTES, EXPERIENCE_MODES, GOALS } from '@/lib/onboarding'
import { cn } from '@/lib/utils'
import type { FamilyPreferences, Profile } from '@/types/database'

export function ProfileForm({ profile, preferences }: { profile: Profile; preferences: FamilyPreferences | null }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  const [fullName, setFullName] = useState(profile.full_name ?? '')
  const [reminderEnabled, setReminderEnabled] = useState(profile.reminder_enabled)
  const [reminderTime, setReminderTime] = useState(profile.reminder_time?.slice(0, 5) ?? '07:00')

  const [goals, setGoals] = useState<string[]>(preferences?.goals ?? [])
  const [dailyMinutes, setDailyMinutes] = useState(preferences?.daily_minutes ?? 10)
  const [experienceMode, setExperienceMode] = useState(preferences?.experience_mode ?? 'ambos')

  function saveProfile(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const result = await updateProfileAction({ fullName, reminderEnabled, reminderTime })
      if (result.error) toast.error(result.error)
      else { toast.success(result.success!); router.refresh() }
    })
  }

  function savePreferences(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const result = await updatePreferencesAction({
        goals,
        dailyMinutes,
        experienceMode,
        ageRanges: preferences?.age_ranges ?? [],
      })
      if (result.error) toast.error(result.error)
      else { toast.success(result.success!); router.refresh() }
    })
  }

  const toggleGoal = (value: string) =>
    setGoals((prev) => (prev.includes(value) ? prev.filter((g) => g !== value) : [...prev, value]))

  return (
    <div className="space-y-6">
      <form onSubmit={saveProfile} className="rounded-2xl border border-border/70 bg-card p-6">
        <h2 className="font-serif text-base text-forest">Dados da conta</h2>

        <div className="mt-5 space-y-5">
          <div className="space-y-2">
            <Label htmlFor="name">Nome</Label>
            <Input id="name" value={fullName} onChange={(e) => setFullName(e.target.value)} maxLength={80} required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" value={profile.email ?? ''} disabled readOnly />
            <p className="text-xs text-muted-foreground">
              Para trocar o e-mail da conta, fale com o suporte.
            </p>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-border p-4">
            <div>
              <p className="text-sm font-medium text-forest">Lembrete diário</p>
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                Um aviso discreto no horário que você escolher. Sem cobrança, sem culpa.
              </p>
            </div>
            <Switch checked={reminderEnabled} onCheckedChange={setReminderEnabled} />
          </div>

          {reminderEnabled && (
            <div className="space-y-2 animate-fade-in">
              <Label htmlFor="reminder-time">Horário</Label>
              <Input
                id="reminder-time"
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="max-w-[180px]"
              />
            </div>
          )}
        </div>

        <Button type="submit" loading={pending} className="mt-6">Salvar dados</Button>
      </form>

      <form id="preferencias" onSubmit={savePreferences} className="scroll-mt-24 rounded-2xl border border-border/70 bg-card p-6">
        <h2 className="font-serif text-base text-forest">Preferências espirituais</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Usamos estas respostas para escolher o conteúdo que aparece primeiro.
        </p>

        <div className="mt-6 space-y-6">
          <fieldset>
            <legend className="text-sm font-medium text-forest">Objetivos</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {GOALS.map((g) => (
                <button
                  key={g.value}
                  type="button"
                  onClick={() => toggleGoal(g.value)}
                  aria-pressed={goals.includes(g.value)}
                  className={cn(
                    'rounded-full border px-4 py-2 text-[13px] transition-colors',
                    goals.includes(g.value)
                      ? 'border-forest bg-forest text-cream'
                      : 'border-border bg-paper text-forest/70 hover:border-forest/30',
                  )}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-medium text-forest">Tempo diário</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {DAILY_MINUTES.map((d) => (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => setDailyMinutes(d.value)}
                  aria-pressed={dailyMinutes === d.value}
                  className={cn(
                    'rounded-full border px-4 py-2 text-[13px] transition-colors',
                    dailyMinutes === d.value
                      ? 'border-forest bg-forest text-cream'
                      : 'border-border bg-paper text-forest/70 hover:border-forest/30',
                  )}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-medium text-forest">Foco da experiência</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {EXPERIENCE_MODES.map((e) => (
                <button
                  key={e.value}
                  type="button"
                  onClick={() => setExperienceMode(e.value)}
                  aria-pressed={experienceMode === e.value}
                  className={cn(
                    'rounded-full border px-4 py-2 text-[13px] transition-colors',
                    experienceMode === e.value
                      ? 'border-forest bg-forest text-cream'
                      : 'border-border bg-paper text-forest/70 hover:border-forest/30',
                  )}
                >
                  {e.label}
                </button>
              ))}
            </div>
          </fieldset>
        </div>

        <Button type="submit" loading={pending} className="mt-6">Salvar preferências</Button>
      </form>
    </div>
  )
}
