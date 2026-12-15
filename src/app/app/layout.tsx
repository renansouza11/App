import Link from 'next/link'
import { Logo } from '@/components/brand/logo'
import { BottomNav, SidebarNav } from '@/components/app/app-nav'
import { UserMenu } from '@/components/app/user-menu'
import { PageTransition } from '@/components/motion/page-transition'
import { requireOnboarded } from '@/lib/auth'
import { PLAN_LABEL } from '@/lib/plans'
import type { PlanTier } from '@/types/database'
import { formatLongDate, greeting, firstName } from '@/lib/utils'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireOnboarded()
  const tier = (ctx.subscription?.plan?.tier ?? 'free') as PlanTier
  const name = firstName(ctx.profile.full_name)

  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto flex w-full max-w-[1320px]">
        {/* Lateral — desktop */}
        <aside className="sticky top-0 hidden h-dvh w-[260px] shrink-0 flex-col px-6 py-7 lg:flex">
          <Link href="/app" className="w-fit rounded-lg">
            <Logo />
          </Link>

          <div className="mt-10 flex-1">
            <SidebarNav />
          </div>

          {tier === 'free' && (
            <div className="rounded-3xl bg-sun/25 p-5">
              <p className="font-display text-[15px] font-bold text-ink">Desbloqueie tudo</p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-ink/60">
                Devocionais diários, todas as jornadas e o SELAH Kids.
              </p>
              <Link
                href="/app/assinatura"
                className="mt-4 inline-flex rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-surface transition-transform duration-200 hover:bg-ink-600 active:scale-[0.96]"
              >
                Ver planos
              </Link>
            </div>
          )}
        </aside>

        {/* Conteúdo */}
        <div className="min-w-0 flex-1 pb-28 lg:pb-0">
          <header className="glass sticky top-0 z-30 lg:bg-transparent lg:backdrop-blur-none">
            <div className="flex items-center justify-between gap-4 px-5 py-4 lg:px-10 lg:pt-8">
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  {formatLongDate()}
                </p>
                <h1 className="mt-1 truncate font-display text-[26px] font-bold leading-tight text-ink lg:text-[28px]">
                  {greeting()}
                  {name ? `, ${name}` : ''}
                </h1>
              </div>

              <div className="flex items-center gap-3">
                <UserMenu
                  name={ctx.profile.full_name}
                  email={ctx.email}
                  avatarUrl={ctx.profile.avatar_url}
                  planLabel={PLAN_LABEL[tier]}
                  isAdmin={ctx.isAdmin}
                />
              </div>
            </div>
          </header>

          <main id="conteudo" className="px-5 py-6 lg:px-10 lg:py-8">
            <PageTransition>{children}</PageTransition>
          </main>
        </div>
      </div>

      <BottomNav />
    </div>
  )
}
