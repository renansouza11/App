'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BookOpen, Compass, Home, NotebookPen, Sparkles, Users } from 'lucide-react'
import { cn } from '@/lib/utils'

export const NAV_ITEMS = [
  { href: '/app', label: 'Início', icon: Home, exact: true },
  { href: '/app/devocionais', label: 'Devocional', icon: BookOpen },
  { href: '/app/jornadas', label: 'Jornadas', icon: Compass },
  { href: '/app/familia', label: 'Família', icon: Users },
  { href: '/app/oracao', label: 'Oração', icon: NotebookPen },
  { href: '/app/criar', label: 'Criar', icon: Sparkles },
]

function isActive(pathname: string, href: string, exact?: boolean) {
  return exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)
}

/** Navegação lateral — desktop. */
export function SidebarNav() {
  const pathname = usePathname()
  return (
    <nav className="space-y-1" aria-label="Seções do aplicativo">
      {NAV_ITEMS.map((item) => {
        const active = isActive(pathname, item.href, item.exact)
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm transition-all duration-300 ease-selah',
              active ? 'bg-forest text-cream shadow-subtle' : 'text-forest/70 hover:bg-forest/[0.06] hover:text-forest',
            )}
          >
            <item.icon className="h-[18px] w-[18px]" aria-hidden />
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}

/** Navegação inferior — mobile. */
export function BottomNav() {
  const pathname = usePathname()
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden"
      aria-label="Seções do aplicativo"
    >
      <div className="grid grid-cols-6">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href, item.exact)
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className="flex flex-col items-center gap-1 py-2.5 transition-colors"
            >
              <span
                className={cn(
                  'flex h-8 w-12 items-center justify-center rounded-full transition-all duration-300 ease-selah',
                  active ? 'bg-forest text-cream' : 'text-forest/45',
                )}
              >
                <item.icon className="h-[18px] w-[18px]" aria-hidden />
              </span>
              <span className={cn('text-[10px] leading-none', active ? 'font-medium text-forest' : 'text-forest/45')}>
                {item.label}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
