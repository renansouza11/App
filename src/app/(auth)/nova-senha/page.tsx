'use client'

import { useActionState } from 'react'
import { AuthFormShell } from '@/components/app/auth-form-shell'
import { FormFeedback } from '@/components/app/form-feedback'
import { PasswordInput } from '@/components/app/password-input'
import { SubmitButton } from '@/components/app/submit-button'
import { Label } from '@/components/ui/label'
import { updatePasswordAction, type ActionState } from '@/lib/actions/auth'

export default function NovaSenhaPage() {
  const [state, action] = useActionState<ActionState, FormData>(updatePasswordAction, {})

  return (
    <AuthFormShell title="Criar nova senha" description="Escolha uma senha com pelo menos 8 caracteres.">
      <form action={action} className="space-y-5">
        <FormFeedback error={state.error} success={state.success} />
        <div className="space-y-2">
          <Label htmlFor="password">Nova senha</Label>
          <PasswordInput id="password" name="password" autoComplete="new-password" required minLength={8} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Confirmar nova senha</Label>
          <PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" required minLength={8} />
        </div>
        <SubmitButton className="w-full" size="lg">
          Salvar nova senha
        </SubmitButton>
      </form>
    </AuthFormShell>
  )
}
