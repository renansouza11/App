'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense, useActionState } from 'react'
import { AuthFormShell } from '@/components/app/auth-form-shell'
import { FormFeedback } from '@/components/app/form-feedback'
import { PasswordInput } from '@/components/app/password-input'
import { SubmitButton } from '@/components/app/submit-button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { signInAction, type ActionState } from '@/lib/actions/auth'

function SignInForm() {
  const [state, action] = useActionState<ActionState, FormData>(signInAction, {})
  const params = useSearchParams()
  const next = params.get('next') ?? '/app'

  return (
    <form action={action} className="space-y-5">
      <FormFeedback error={state.error} success={state.success} />
      <input type="hidden" name="next" value={next} />

      <div className="space-y-2">
        <Label htmlFor="email">E-mail</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required placeholder="voce@email.com" />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="password">Senha</Label>
          <Link href="/recuperar-senha" className="text-xs text-muted-foreground underline underline-offset-4 hover:text-forest">
            Esqueci minha senha
          </Link>
        </div>
        <PasswordInput id="password" name="password" autoComplete="current-password" required />
      </div>

      <SubmitButton className="w-full" size="lg">
        Entrar
      </SubmitButton>
    </form>
  )
}

export default function EntrarPage() {
  return (
    <AuthFormShell
      title="Bem-vindo de volta"
      description="Continue de onde você parou."
      footer={
        <>
          Ainda não tem conta?{' '}
          <Link href="/cadastro" className="font-medium text-forest underline underline-offset-4">
            Criar gratuitamente
          </Link>
        </>
      }
    >
      <Suspense fallback={<div className="h-72 skeleton rounded-xl" />}>
        <SignInForm />
      </Suspense>
    </AuthFormShell>
  )
}
