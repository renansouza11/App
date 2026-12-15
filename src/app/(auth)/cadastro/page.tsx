'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { AuthFormShell } from '@/components/app/auth-form-shell'
import { FormFeedback } from '@/components/app/form-feedback'
import { PasswordInput } from '@/components/app/password-input'
import { SubmitButton } from '@/components/app/submit-button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { signUpAction, type ActionState } from '@/lib/actions/auth'

export default function CadastroPage() {
  const [state, action] = useActionState<ActionState, FormData>(signUpAction, {})

  return (
    <AuthFormShell
      title="Criar a sua conta"
      description="Dois minutos e o primeiro devocional já está esperando por você."
      footer={
        <>
          Já tem uma conta?{' '}
          <Link href="/entrar" className="font-medium text-forest underline underline-offset-4">
            Entrar
          </Link>
        </>
      }
    >
      <form action={action} className="space-y-5">
        <FormFeedback error={state.error} success={state.success} />

        <div className="space-y-2">
          <Label htmlFor="fullName">Nome completo</Label>
          <Input id="fullName" name="fullName" autoComplete="name" required placeholder="Maria Souza" />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">E-mail</Label>
          <Input id="email" name="email" type="email" autoComplete="email" required placeholder="voce@email.com" />
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Senha</Label>
          <PasswordInput id="password" name="password" autoComplete="new-password" required minLength={8} placeholder="Pelo menos 8 caracteres" />
          <p className="text-xs text-muted-foreground">Use ao menos 8 caracteres.</p>
        </div>

        <SubmitButton className="w-full" size="lg">
          Criar conta gratuitamente
        </SubmitButton>
      </form>
    </AuthFormShell>
  )
}
