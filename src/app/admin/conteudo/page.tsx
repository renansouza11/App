import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { listAllContent } from '@/lib/data/admin'
import { Badge } from '@/components/ui/badge'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Conteúdo' }

const AUDIENCE_LABEL: Record<string, string> = {
  individual: 'Individual',
  couple: 'Casal',
  family: 'Família',
  kids: 'Kids',
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'published') return <Badge variant="success">Publicado</Badge>
  if (status === 'scheduled') return <Badge variant="gold">Agendado</Badge>
  if (status === 'archived') return <Badge variant="muted">Arquivado</Badge>
  return <Badge variant="outline">Rascunho</Badge>
}

function Table({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border/70 bg-card">
      <table className="w-full min-w-[640px] text-left text-sm">{children}</table>
    </div>
  )
}

function Head({ cols }: { cols: string[] }) {
  return (
    <thead className="border-b border-border/70 text-[12px] uppercase tracking-wider text-muted-foreground">
      <tr>
        {cols.map((c) => (
          <th key={c} className="px-6 py-4 font-medium">
            {c}
          </th>
        ))}
      </tr>
    </thead>
  )
}

export default async function AdminContentPage() {
  await requireAdmin()
  const content = await listAllContent()

  return (
    <div className="space-y-12">
      <header>
        <h1 className="text-display-sm">Catálogo de conteúdo</h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
          O conteúdo é versionado nas migrations em <code className="font-mono text-[13px] text-forest">supabase/migrations</code>.
          Publicar, agendar ou arquivar um item é uma alteração de dados — não exige mudança de código.
        </p>
      </header>

      <section>
        <h2 className="mb-4 font-serif text-xl text-forest">Devocionais · {content.devotionals.length}</h2>
        <Table>
          <Head cols={['Título', 'Público', 'Acesso', 'Agendado', 'Status']} />
          <tbody className="divide-y divide-border/70">
            {content.devotionals.map((row) => (
              <tr key={row.id as string} className="transition-colors hover:bg-forest/[0.02]">
                <td className="px-6 py-4">
                  <Link href={`/app/devocionais/${row.slug as string}`} className="text-forest underline-offset-4 hover:underline">
                    {row.title as string}
                  </Link>
                  <p className="font-mono text-[11px] text-muted-foreground">{row.slug as string}</p>
                </td>
                <td className="px-6 py-4 text-muted-foreground">
                  {AUDIENCE_LABEL[row.audience as string] ?? (row.audience as string)}
                </td>
                <td className="px-6 py-4">
                  {row.is_premium ? <Badge variant="gold">Premium</Badge> : <Badge variant="muted">Aberto</Badge>}
                </td>
                <td className="px-6 py-4 text-muted-foreground">
                  {row.publish_on ? new Date(`${row.publish_on as string}T12:00:00`).toLocaleDateString('pt-BR') : '—'}
                </td>
                <td className="px-6 py-4"><StatusBadge status={row.status as string} /></td>
              </tr>
            ))}
          </tbody>
        </Table>
      </section>

      <section>
        <h2 className="mb-4 font-serif text-xl text-forest">Jornadas · {content.journeys.length}</h2>
        <Table>
          <Head cols={['Título', 'Público', 'Duração', 'Acesso', 'Status']} />
          <tbody className="divide-y divide-border/70">
            {content.journeys.map((row) => (
              <tr key={row.id as string} className="transition-colors hover:bg-forest/[0.02]">
                <td className="px-6 py-4">
                  <Link href={`/app/jornadas/${row.slug as string}`} className="text-forest underline-offset-4 hover:underline">
                    {row.title as string}
                  </Link>
                  <p className="font-mono text-[11px] text-muted-foreground">{row.slug as string}</p>
                </td>
                <td className="px-6 py-4 text-muted-foreground">
                  {AUDIENCE_LABEL[row.audience as string] ?? (row.audience as string)}
                </td>
                <td className="px-6 py-4 text-muted-foreground">{row.duration_days as number} dias</td>
                <td className="px-6 py-4">
                  {row.is_premium ? <Badge variant="gold">Premium</Badge> : <Badge variant="muted">Aberto</Badge>}
                </td>
                <td className="px-6 py-4"><StatusBadge status={row.status as string} /></td>
              </tr>
            ))}
          </tbody>
        </Table>
      </section>

      <section>
        <h2 className="mb-4 font-serif text-xl text-forest">Atividades em família · {content.activities.length}</h2>
        <Table>
          <Head cols={['Título', 'Formato', 'Acesso', 'Status']} />
          <tbody className="divide-y divide-border/70">
            {content.activities.map((row) => (
              <tr key={row.id as string} className="transition-colors hover:bg-forest/[0.02]">
                <td className="px-6 py-4">
                  <Link href={`/app/familia/${row.slug as string}`} className="text-forest underline-offset-4 hover:underline">
                    {row.title as string}
                  </Link>
                  <p className="font-mono text-[11px] text-muted-foreground">{row.slug as string}</p>
                </td>
                <td className="px-6 py-4 text-muted-foreground">{row.kind as string}</td>
                <td className="px-6 py-4">
                  {row.is_premium ? <Badge variant="gold">Premium</Badge> : <Badge variant="muted">Aberto</Badge>}
                </td>
                <td className="px-6 py-4"><StatusBadge status={row.status as string} /></td>
              </tr>
            ))}
          </tbody>
        </Table>
      </section>

      <section>
        <h2 className="mb-4 font-serif text-xl text-forest">SELAH Kids · {content.kids.length}</h2>
        <Table>
          <Head cols={['Título', 'Formato', 'Faixa etária', 'Acesso', 'Status']} />
          <tbody className="divide-y divide-border/70">
            {content.kids.map((row) => (
              <tr key={row.id as string} className="transition-colors hover:bg-forest/[0.02]">
                <td className="px-6 py-4">
                  <Link href={`/app/familia/kids/${row.slug as string}`} className="text-forest underline-offset-4 hover:underline">
                    {row.title as string}
                  </Link>
                  <p className="font-mono text-[11px] text-muted-foreground">{row.slug as string}</p>
                </td>
                <td className="px-6 py-4 text-muted-foreground">{row.kind as string}</td>
                <td className="px-6 py-4 text-muted-foreground">{(row.age_range as string) || '—'}</td>
                <td className="px-6 py-4">
                  {row.is_premium ? <Badge variant="gold">Premium</Badge> : <Badge variant="muted">Aberto</Badge>}
                </td>
                <td className="px-6 py-4"><StatusBadge status={row.status as string} /></td>
              </tr>
            ))}
          </tbody>
        </Table>
      </section>
    </div>
  )
}
