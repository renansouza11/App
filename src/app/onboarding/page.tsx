import { redirect } from 'next/navigation'
import { Logo } from '@/components/brand/logo'
import { OnboardingWizard } from '@/components/app/onboarding-wizard'
import { requireSession } from '@/lib/auth'
import { firstName } from '@/lib/utils'

export const metadata = { title: 'Boas-vindas' }

export default async function OnboardingPage() {
  const ctx = await requireSession()
  if (ctx.profile.onboarding_completed) redirect('/app')

  const name = firstName(ctx.profile.full_name)

  return (
    <main className="min-h-dvh bg-background">
      <div className="mx-auto w-full max-w-[640px] px-5 py-10 sm:py-14">
        <Logo />
        <p className="mt-10 text-sm text-muted-foreground">
          {name ? `Olá, ${name}.` : 'Olá.'} Seis perguntas rápidas para montar a sua experiência.
        </p>
        <div className="mt-6">
          <OnboardingWizard defaultFamilyName={ctx.family?.name ?? ''} />
        </div>
      </div>
    </main>
  )
}
