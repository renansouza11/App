'use client'

import { createBrowserClient } from '@supabase/ssr'
import { requiredPublicEnv } from './env'

/** Cliente Supabase para componentes do browser. Usa apenas a chave anônima. */
export function createClient() {
  const { url, anonKey } = requiredPublicEnv()
  return createBrowserClient(url, anonKey)
}
