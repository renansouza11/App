'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { spring } from '@/lib/motion'

const LINKS = [
  { href: '/admin', label: 'Visão geral', exact: true },
  { href: '/admin/usuarios', label: 'Usuários' },
  { href: '/admin/assinaturas', label: 'Assinaturas' },
  { href: '/admin/conteudo', label: 'Conteúdo' },
  { href: '/admin/ia', label: 'Uso de IA' },
]

export function AdminNav() {
  const pathname = usePathname()
  return (
    <nav className="no-scrollbar -mb-px flex gap-1 overflow-x-auto" aria-label="Seções administrativas">
      {LINKS.map((link) => {
        const active = link.exact ? pathname === link.href : pathname.startsWith(link.href)
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative shrink-0 px-4 py-3 text-sm transition-colors',
              active ? 'font-medium text-ink' : 'text-muted-foreground hover:text-ink',
            )}
          >
            {link.label}
            {active && (
              <motion.span
                layoutId="admin-nav-active"
                transition={spring.snappy}
                className="absolute inset-x-2 bottom-0 h-[3px] rounded-full bg-sun"
              />
            )}
          </Link>
        )
      })}
    </nav>
  )
}
