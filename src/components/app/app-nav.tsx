'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BookOpen,
  Compass,
  Home,
  NotebookPen,
  Plus,
  Sparkles,
  User,
  Users,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { duration, ease, spring, stagger } from '@/lib/motion'

/** Navegação completa — barra lateral do desktop. */
export const NAV_ITEMS = [
  { href: '/app', label: 'Início', icon: Home, exact: true },
  { href: '/app/devocionais', label: 'Devocional', icon: BookOpen },
  { href: '/app/jornadas', label: 'Jornadas', icon: Compass },
  { href: '/app/familia', label: 'Família', icon: Users },
  { href: '/app/oracao', label: 'Oração', icon: NotebookPen },
  { href: '/app/criar', label: 'Criar', icon: Sparkles },
]

/** Barra inferior do celular: cinco posições, com o botão de ação no centro. */
const BOTTOM_ITEMS = [
  { href: '/app', label: 'Início', icon: Home, exact: true },
  { href: '/app/devocionais', label: 'Explorar', icon: Compass },
  { href: '/app/jornadas', label: 'Jornadas', icon: BookOpen },
  { href: '/app/perfil', label: 'Perfil', icon: User },
]

/** O que o botão central abre. Cada item leva a uma tela que existe. */
const QUICK_ACTIONS = [
  { href: '/app/oracao', label: 'Registrar oração', description: 'Um pedido novo no seu diário', icon: NotebookPen },
  { href: '/app/devocionais', label: 'Ler devocional', description: 'O conteúdo de hoje', icon: BookOpen },
  { href: '/app/criar', label: 'Criar com a IA', description: 'Devocional, perguntas, jornada', icon: Sparkles },
  { href: '/app/familia', label: 'Momento em família', description: 'Atividades para fazer juntos', icon: Users },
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
              'relative flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-medium transition-colors duration-300 ease-selah',
              active ? 'text-ink' : 'text-ink/55 hover:bg-ink/[0.04] hover:text-ink',
            )}
          >
            {/* O fundo do item ativo desliza entre as seções em vez de piscar. */}
            {active && (
              <motion.span
                layoutId="sidebar-active"
                className="absolute inset-0 rounded-2xl bg-sun"
                transition={spring.snappy}
              />
            )}
            <item.icon className="relative h-[18px] w-[18px]" aria-hidden />
            <span className="relative">{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

/** Navegação inferior — celular. */
export function BottomNav() {
  const pathname = usePathname()
  const [open, setOpen] = React.useState(false)

  // Trocar de tela fecha o menu de ações.
  React.useEffect(() => {
    setOpen(false)
  }, [pathname])

  // Esc fecha, como em qualquer camada sobreposta.
  React.useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const left = BOTTOM_ITEMS.slice(0, 2)
  const right = BOTTOM_ITEMS.slice(2)

  return (
    <>
      <AnimatePresence>
        {open && (
          <>
            <motion.button
              type="button"
              aria-label="Fechar menu de ações"
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-md lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: duration.base }}
            />
            <motion.div
              className="fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 px-4 lg:hidden"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12, transition: { duration: duration.fast } }}
              transition={{ duration: duration.base, ease: ease.out }}
              role="menu"
              aria-label="Ações rápidas"
            >
              <div className="overflow-hidden rounded-3xl bg-card p-2 shadow-lifted">
                {QUICK_ACTIONS.map((action, i) => (
                  <motion.div
                    key={action.href}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.04 + i * stagger.tight, duration: duration.base, ease: ease.out }}
                  >
                    <Link
                      href={action.href}
                      role="menuitem"
                      className="flex items-center gap-3.5 rounded-2xl px-3.5 py-3 transition-colors duration-200 hover:bg-ink/[0.04] active:bg-ink/[0.07]"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sun/25 text-ink">
                        <action.icon className="h-[18px] w-[18px]" aria-hidden />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[14px] font-semibold text-ink">{action.label}</span>
                        <span className="block truncate text-[12px] text-muted-foreground">{action.description}</span>
                      </span>
                    </Link>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <nav
        className="glass fixed inset-x-0 bottom-0 z-50 border-t border-border/60 pb-[env(safe-area-inset-bottom)] lg:hidden"
        aria-label="Seções do aplicativo"
      >
        <div className="grid grid-cols-5 items-end px-1 pb-1.5 pt-2">
          {left.map((item) => (
            <BottomItem key={item.href} item={item} pathname={pathname} />
          ))}

          {/* Botão central de ação. */}
          <div className="flex justify-center">
            <motion.button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-haspopup="menu"
              aria-label={open ? 'Fechar ações rápidas' : 'Abrir ações rápidas'}
              className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-sun text-ink shadow-fab"
              whileTap={{ scale: 0.92 }}
              whileHover={{ scale: 1.04 }}
              transition={spring.snappy}
            >
              <motion.span
                animate={{ rotate: open ? 135 : 0 }}
                transition={spring.snappy}
                className="flex items-center justify-center"
              >
                <Plus className="h-6 w-6" strokeWidth={2.5} aria-hidden />
              </motion.span>
            </motion.button>
          </div>

          {right.map((item) => (
            <BottomItem key={item.href} item={item} pathname={pathname} />
          ))}
        </div>
      </nav>
    </>
  )
}

function BottomItem({
  item,
  pathname,
}: {
  item: (typeof BOTTOM_ITEMS)[number]
  pathname: string
}) {
  const active = isActive(pathname, item.href, item.exact)
  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      className="flex flex-col items-center gap-1 py-1"
    >
      <motion.span
        className={cn(
          'relative flex h-8 w-12 items-center justify-center rounded-full transition-colors duration-300',
          active ? 'text-ink' : 'text-ink/40',
        )}
        animate={{ scale: active ? 1.06 : 1 }}
        transition={spring.snappy}
        whileTap={{ scale: 0.9 }}
      >
        {active && (
          <motion.span
            layoutId="bottom-active"
            className="absolute inset-0 rounded-full bg-sun/35"
            transition={spring.snappy}
          />
        )}
        <item.icon className="relative h-[19px] w-[19px]" strokeWidth={active ? 2.4 : 2} aria-hidden />
      </motion.span>
      <span className={cn('text-[10px] leading-none', active ? 'font-semibold text-ink' : 'text-ink/45')}>
        {item.label}
      </span>
    </Link>
  )
}
