'use client'

import * as React from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Logo } from '@/components/brand/logo'

/**
 * Error boundary da aplicação.
 *
 * Não expõe stack trace nem mensagem interna ao usuário — apenas o digest,
 * que serve para localizar o evento nos logs do servidor.
 */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  React.useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-surface px-6 text-center">
      <Logo />
      <p className="mt-12 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Algo falhou</p>
      <h1 className="mt-4 font-display text-display-sm text-ink">Não foi possível carregar esta tela</h1>
      <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted-foreground">
        A falha foi registrada. Você pode tentar de novo — seus dados não foram alterados.
      </p>
      {error.digest && (
        <p className="mt-4 font-mono text-[12px] text-muted-foreground">Referência: {error.digest}</p>
      )}
      <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
        <Button type="button" onClick={reset}>
          Tentar de novo
        </Button>
        <Button asChild variant="outline">
          <Link href="/app">Voltar ao início</Link>
        </Button>
      </div>
    </main>
  )
}
