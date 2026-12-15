import Link from 'next/link'
import { Logo } from '@/components/brand/logo'

const COLUMNS = [
  {
    title: 'Produto',
    links: [
      { label: 'Como funciona', href: '#como-funciona' },
      { label: 'Experiências', href: '#experiencias' },
      { label: 'Planos', href: '#planos' },
      { label: 'Perguntas', href: '#perguntas' },
    ],
  },
  {
    title: 'Conta',
    links: [
      { label: 'Entrar', href: '/entrar' },
      { label: 'Criar conta', href: '/cadastro' },
      { label: 'Recuperar senha', href: '/recuperar-senha' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Termos de uso', href: '/termos' },
      { label: 'Privacidade', href: '/privacidade' },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="border-t border-border/70 bg-cream py-16">
      <div className="selah-container">
        <div className="grid gap-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Cultive sua fé. Fortaleça sua família.
            </p>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-gold-600">{col.title}</p>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-forest/70 transition-colors hover:text-forest">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-border/70 pt-7 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} SELAH. Todos os direitos reservados.
          </p>
          <p className="text-xs text-muted-foreground">
            Trechos bíblicos de edições em domínio público, com versão identificada.
          </p>
        </div>
      </div>
    </footer>
  )
}
