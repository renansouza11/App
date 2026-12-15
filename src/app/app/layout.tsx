import Link from 'next/link'
import { Logo } from '@/components/brand/logo'
import { BottomNav, SidebarNav } from '@/components/app/app-nav'
import { UserMenu } from '@/components/app/user-menu'
import { requireOnboarded } from '@/lib/auth'
import { PLAN_LABEL } from '@/lib/plans'
import type { PlanTier } from '@/types/database'
import { formatLongDate, greeting, firstName } from '@/lib/utils'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireOnboarded()
  const tier = (ctx.subscription?.plan?.tier ?? 'free') as PlanTier

  return (
    <div className="min-h-dvh bg-cream">
      <div className="mx-auto flex w-full max-w-[1320px]">
        {/* Lateral — desktop */}
        <aside className="sticky top-0 hidden h-dvh w-[252px] shrink-0 flex-col border-r border-border/70 px-6 py-7 lg:flex">
          <Link href="/app" className="w-fit rounded-lg">
            <Logo />
          </Link>

          <div className="mt-10 flex-1">
            <SidebarNav />
          </div>

          {tier === 'free' && (
            <div className="rounded-2xl border border-gold/25 bg-gold/[0.07] p-5">
              <p className="font-serif text-[15px] text-forest">Desbloqueie tudo</p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                Devocionais diários, todas as jornadas e o SELAH Kids.
              </p>
              <Link
                href="/app/assinatura"
                className="mt-3.5 inline-flex rounded-full bg-forest px-4 py-2 text-[13px] font-medium text-cream transition-colors hover:bg-forest-600"
              >
                Ver planos
              </Link>
            </div>
          )}
        </aside>

        {/* Conteúdo */}
        <div className="min-w-0 flex-1 pb-24 lg:pb-0">
          <header className="sticky top-0 z-30 border-b border-border/70 bg-cream/85 backdrop-blur-xl">
            <div className="flex items-center justify-between gap-4 px-5 py-4 lg:px-10">
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  {formatLongDate()}
                </p>
                <h1 className="mt-0.5 truncate font-serif text-xl text-forest">
                  {greeting()}
                  {firstName(ctx.profile.full_name) ? `, ${firstName(ctx.profile.full_name)}` : ''}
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

          <main className="px-5 py-7 lg:px-10 lg:py-9">{children}</main>
        </div>
      </div>

      <BottomNav />
    </div>
  )
}
