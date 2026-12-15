import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

/**
 * Troca o código do link de e-mail por uma sessão.
 * Usado na confirmação de cadastro e na redefinição de senha.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const rawNext = searchParams.get('next') ?? '/app'
  // Apenas caminhos internos — bloqueia open redirect.
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/app'

  if (!code) {
    return NextResponse.redirect(`${origin}/entrar?erro=link_invalido`)
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.exchangeCodeForSession(code)
  if (error) {
    return NextResponse.redirect(`${origin}/entrar?erro=link_expirado`)
  }

  return NextResponse.redirect(`${origin}${next}`)
}
