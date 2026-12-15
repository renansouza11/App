/**
 * Leitura centralizada das variáveis de ambiente.
 * Falha cedo e com mensagem clara em vez de quebrar silenciosamente.
 */

export function requiredPublicEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !anonKey) {
    throw new Error(
      'Supabase não configurado. Defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY em .env.local (veja .env.example).',
    )
  }
  return { url, anonKey }
}

/** True quando as chaves públicas existem — permite renderizar a landing sem backend. */
export function hasSupabaseConfig() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
}

export function requiredServiceKey() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) throw new Error('SUPABASE_SERVICE_ROLE_KEY ausente. Necessária para webhooks e rotinas administrativas.')
  return key
}

export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
