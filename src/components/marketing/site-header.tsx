'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { Logo } from '@/components/brand/logo'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const LINKS = [
  { href: '#como-funciona', label: 'Como funciona' },
  { href: '#experiencias', label: 'Experiências' },
  { href: '#planos', label: 'Planos' },
  { href: '#perguntas', label: 'Perguntas' },
]

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-all duration-500 ease-selah',
        scrolled ? 'border-b border-forest/10 bg-cream/85 backdrop-blur-xl' : 'border-b border-transparent',
      )}
    >
      <nav className="selah-container flex h-[72px] items-center justify-between" aria-label="Principal">
        <Link href="/" className="rounded-lg" aria-label="SELAH — início">
          <Logo tone={scrolled ? 'dark' : 'light'} className="transition-colors duration-500" />
        </Link>

        <div className="hidden items-center gap-9 md:flex">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={cn(
                'text-sm transition-colors duration-300',
                scrolled ? 'text-forest/70 hover:text-forest' : 'text-cream/70 hover:text-cream',
              )}
            >
              {link.label}
            </a>
          ))}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <Button asChild variant="ghost" size="sm" className={cn(!scrolled && 'text-cream hover:bg-cream/10')}>
            <Link href="/entrar">Entrar</Link>
          </Button>
          <Button asChild variant={scrolled ? 'default' : 'gold'} size="sm">
            <Link href="/cadastro">Começar gratuitamente</Link>
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={cn('-mr-2 rounded-lg p-2 md:hidden', scrolled ? 'text-forest' : 'text-cream')}
          aria-label={open ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {open && (
        <div className="animate-fade-in border-t border-forest/10 bg-cream px-5 pb-8 pt-6 md:hidden">
          <div className="flex flex-col gap-1">
            {LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-3.5 font-serif text-lg text-forest transition-colors hover:bg-forest/[0.05]"
              >
                {link.label}
              </a>
            ))}
          </div>
          <div className="mt-6 flex flex-col gap-3">
            <Button asChild variant="outline" className="w-full">
              <Link href="/entrar">Entrar</Link>
            </Button>
            <Button asChild className="w-full">
              <Link href="/cadastro">Começar gratuitamente</Link>
            </Button>
          </div>
        </div>
      )}
    </header>
  )
}
