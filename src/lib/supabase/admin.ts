import 'server-only'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { requiredPublicEnv, requiredServiceKey } from './env'

/**
 * Cliente com service_role — IGNORA RLS.
 *
 * Use exclusivamente em código de servidor que já validou a autorização:
 *   • webhooks de pagamento (não há usuário na requisição)
 *   • rotinas administrativas após checar is_admin()
 *   • registro de consumo de IA
 *
 * Nunca importe este módulo em componentes de cliente.
 */
export function createAdminClient() {
  const { url } = requiredPublicEnv()
  return createSupabaseClient(url, requiredServiceKey(), {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}
