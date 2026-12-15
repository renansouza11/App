'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { AuthFormShell } from '@/components/app/auth-form-shell'
import { FormFeedback } from '@/components/app/form-feedback'
import { SubmitButton } from '@/components/app/submit-button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { requestPasswordResetAction, type ActionState } from '@/lib/actions/auth'

export default function RecuperarSenhaPage() {
  const [state, action] = useActionState<ActionState, FormData>(requestPasswordResetAction, {})

  return (
    <AuthFormShell
      title="Recuperar senha"
      description="Informe o e-mail da sua conta e enviaremos um link para criar uma nova senha."
      footer={
        <Link href="/entrar" className="font-medium text-forest underline underline-offset-4">
          Voltar para o login
        </Link>
      }
    >
      <form action={action} className="space-y-5">
        <FormFeedback error={state.error} success={state.success} />
        <div className="space-y-2">
          <Label htmlFor="email">E-mail</Label>
          <Input id="email" name="email" type="email" autoComplete="email" required placeholder="voce@email.com" />
        </div>
        <SubmitButton className="w-full" size="lg">
          Enviar link de redefinição
        </SubmitButton>
      </form>
    </AuthFormShell>
  )
}
