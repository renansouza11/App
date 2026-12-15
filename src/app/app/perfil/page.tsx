import { ProfileForm } from '@/components/app/profile-form'
import { Reveal } from '@/components/motion'
import { requireOnboarded } from '@/lib/auth'

export const metadata = { title: 'Perfil' }
export const dynamic = 'force-dynamic'

export default async function PerfilPage() {
  const ctx = await requireOnboarded()

  return (
    <div className="mx-auto max-w-[700px]">
      <Reveal>
        <header className="mb-8">
          <h1 className="text-display-sm">Meu perfil</h1>
          <p className="mt-2.5 text-[15px] text-muted-foreground">
            Seus dados e o que define o conteúdo que você recebe.
          </p>
        </header>
      </Reveal>

      <ProfileForm profile={ctx.profile} preferences={ctx.preferences} />
    </div>
  )
}
