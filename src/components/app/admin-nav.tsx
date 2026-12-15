'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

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
              'shrink-0 border-b-2 px-4 py-3 text-sm transition-colors',
              active ? 'border-gold font-medium text-forest' : 'border-transparent text-muted-foreground hover:text-forest',
            )}
          >
            {link.label}
          </Link>
        )
      })}
    </nav>
  )
}
