import { requireAdmin } from '@/lib/auth'
import { listRecentUsers } from '@/lib/data/admin'
import { Badge } from '@/components/ui/badge'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Usuários' }

export default async function AdminUsersPage() {
  await requireAdmin()
  const users = await listRecentUsers(50)

  return (
    <div>
      <header className="mb-7">
        <h1 className="text-display-sm">Usuários</h1>
        <p className="mt-2 text-[15px] text-muted-foreground">Os 50 cadastros mais recentes.</p>
      </header>

      <div className="overflow-x-auto rounded-2xl border border-border/70 bg-card">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-border/70 text-[12px] uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-6 py-4 font-medium">Nome</th>
              <th className="px-6 py-4 font-medium">E-mail</th>
              <th className="px-6 py-4 font-medium">Onboarding</th>
              <th className="px-6 py-4 font-medium">Cadastro</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {users.map((user) => (
              <tr key={user.id as string} className="transition-colors hover:bg-forest/[0.02]">
                <td className="px-6 py-4 text-forest">{(user.full_name as string) || '—'}</td>
                <td className="px-6 py-4 text-muted-foreground">{(user.email as string) || '—'}</td>
                <td className="px-6 py-4">
                  {user.onboarding_completed ? (
                    <Badge variant="success">Concluído</Badge>
                  ) : (
                    <Badge variant="muted">Pendente</Badge>
                  )}
                </td>
                <td className="px-6 py-4 text-muted-foreground">
                  {new Date(user.created_at as string).toLocaleDateString('pt-BR')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
