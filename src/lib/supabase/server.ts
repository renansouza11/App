import { cookies } from 'next/headers'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { requiredPublicEnv } from './env'

/**
 * Cliente Supabase para Server Components, Route Handlers e Server Actions.
 * Respeita RLS: age sempre no contexto do usuário autenticado.
 */
export async function createClient() {
  const cookieStore = await cookies()
  const { url, anonKey } = requiredPublicEnv()

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // Chamado de um Server Component: o middleware já renova a sessão.
        }
      },
    },
  })
}
