import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

/** Rotas que exigem sessão. */
const PROTECTED_PREFIXES = ['/app', '/admin', '/onboarding']
/** Rotas de autenticação — redirecionam quem já está logado. */
const AUTH_ROUTES = ['/entrar', '/cadastro']

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request })

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  // Sem backend configurado, só a área pública funciona.
  if (!url || !anonKey) {
    const needsAuth = PROTECTED_PREFIXES.some((p) => request.nextUrl.pathname.startsWith(p))
    if (needsAuth) {
      const redirect = request.nextUrl.clone()
      redirect.pathname = '/configuracao-necessaria'
      return NextResponse.redirect(redirect)
    }
    return response
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })

  // getUser() revalida o token no servidor — não confie apenas na sessão do cookie.
  const { data: { user } } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl
  const isProtected = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))
  const isAuthRoute = AUTH_ROUTES.some((p) => pathname.startsWith(p))

  if (isProtected && !user) {
    const redirect = request.nextUrl.clone()
    redirect.pathname = '/entrar'
    redirect.searchParams.set('next', pathname)
    return NextResponse.redirect(redirect)
  }

  if (isAuthRoute && user) {
    const redirect = request.nextUrl.clone()
    redirect.pathname = '/app'
    redirect.search = ''
    return NextResponse.redirect(redirect)
  }

  return response
}
