'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { siteUrl } from '@/lib/supabase/env'

export interface ActionState {
  error?: string
  success?: string
}

const emailSchema = z.string().trim().toLowerCase().email('Informe um e-mail válido.')
const passwordSchema = z
  .string()
  .min(8, 'A senha precisa ter pelo menos 8 caracteres.')
  .max(72, 'A senha pode ter no máximo 72 caracteres.')

const signUpSchema = z.object({
  fullName: z.string().trim().min(2, 'Informe o seu nome.').max(80),
  email: emailSchema,
  password: passwordSchema,
})

const signInSchema = z.object({ email: emailSchema, password: z.string().min(1, 'Informe a sua senha.') })

/** Traduz erros do Supabase Auth para mensagens úteis em português. */
function translateAuthError(message: string): string {
  const m = message.toLowerCase()
  if (m.includes('invalid login credentials')) return 'E-mail ou senha incorretos.'
  if (m.includes('email not confirmed')) return 'Confirme o seu e-mail antes de entrar. Verifique a sua caixa de entrada.'
  if (m.includes('user already registered')) return 'Já existe uma conta com este e-mail. Tente entrar.'
  if (m.includes('rate limit') || m.includes('too many')) return 'Muitas tentativas. Aguarde alguns minutos e tente novamente.'
  if (m.includes('password')) return 'A senha não atende aos requisitos mínimos.'
  return 'Não foi possível completar a ação. Tente novamente em instantes.'
}

export async function signUpAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = signUpSchema.safeParse({
    fullName: formData.get('fullName'),
    email: formData.get('email'),
    password: formData.get('password'),
  })
  if (!parsed.success) return { error: parsed.error.errors[0].message }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${siteUrl}/auth/callback`,
    },
  })

  if (error) return { error: translateAuthError(error.message) }

  // Projeto com confirmação de e-mail obrigatória: ainda não há sessão.
  if (!data.session) {
    return { success: 'Enviamos um link de confirmação para o seu e-mail. Abra-o para ativar a sua conta.' }
  }

  revalidatePath('/', 'layout')
  redirect('/onboarding')
}

export async function signInAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = signInSchema.safeParse({ email: formData.get('email'), password: formData.get('password') })
  if (!parsed.success) return { error: parsed.error.errors[0].message }

  const next = String(formData.get('next') || '/app')
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword(parsed.data)
  if (error) return { error: translateAuthError(error.message) }

  revalidatePath('/', 'layout')
  // Só aceita caminhos internos — evita open redirect.
  redirect(next.startsWith('/') && !next.startsWith('//') ? next : '/app')
}

export async function requestPasswordResetAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = emailSchema.safeParse(formData.get('email'))
  if (!parsed.success) return { error: parsed.error.errors[0].message }

  const supabase = await createClient()
  await supabase.auth.resetPasswordForEmail(parsed.data, { redirectTo: `${siteUrl}/auth/callback?next=/nova-senha` })

  // Resposta idêntica exista ou não a conta — não revela quem está cadastrado.
  return { success: 'Se existir uma conta com este e-mail, o link de redefinição chegará em instantes.' }
}

export async function updatePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const password = formData.get('password')
  const confirm = formData.get('confirmPassword')

  const parsed = passwordSchema.safeParse(password)
  if (!parsed.success) return { error: parsed.error.errors[0].message }
  if (password !== confirm) return { error: 'As senhas não coincidem.' }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Link expirado. Solicite uma nova redefinição de senha.' }

  const { error } = await supabase.auth.updateUser({ password: parsed.data })
  if (error) return { error: translateAuthError(error.message) }

  revalidatePath('/', 'layout')
  redirect('/app')
}

export async function signOutAction() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/')
}
