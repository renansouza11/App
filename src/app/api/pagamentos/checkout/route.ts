import { randomBytes } from 'node:crypto'
import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { getSessionContext } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { CaktoError, checkoutUrl, isCaktoConfigured } from '@/lib/payments/cakto'

export const runtime = 'nodejs'
export const maxDuration = 30

/*
 * Início de assinatura pelo checkout hospedado da Cakto.
 *
 * O que esta rota NÃO faz, de propósito:
 *
 *   • não recebe dados de cartão. O comprador digita o cartão numa página da
 *     Cakto, não numa nossa. É isso que mantém o SELAH fora do escopo PCI-DSS;
 *
 *   • não pede CPF nem telefone. Quem precisa desses dados para a cobrança é a
 *     Cakto, que os coleta na própria página. Pedir aqui seria guardar dado
 *     pessoal sem necessidade;
 *
 *   • não escreve em `subscriptions`. Enquanto ninguém pagou, não há assinatura
 *     — nem `pending`. Quem cria ou promove a assinatura é o webhook, depois de
 *     a Cakto confirmar a cobrança. Um checkout abandonado não deixa rastro no
 *     estado do assinante, e nunca existe uma linha viva que não corresponda a
 *     dinheiro recebido.
 *
 * O que ela faz é registrar uma INTENÇÃO e devolver a URL do checkout. O
 * checkout hospedado da Cakto não tem campo de metadata: o único parâmetro
 * próprio que atravessa é `callback`, e é nele que vai o token da intenção.
 * Ver a migration 0012.
 */

const schema = z.object({
  planId: z.enum(['individual', 'family', 'premium']),
})

/** Token opaco para o `?callback=`. Aleatório: nunca derivado de ids nossos. */
function novoToken(): string {
  return randomBytes(24).toString('base64url')
}

export async function POST(request: NextRequest) {
  const ctx = await getSessionContext()
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

  if (!isCaktoConfigured()) {
    return NextResponse.json(
      {
        error: 'O provedor de pagamentos ainda não está configurado nesta instalação.',
        code: 'not_configured',
      },
      { status: 503 },
    )
  }

  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ error: 'Corpo da requisição inválido.' }, { status: 400 })
  }

  const parsed = schema.safeParse(payload)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 })
  }

  if (!ctx.profile.family_id) {
    return NextResponse.json({ error: 'Família não encontrada.' }, { status: 400 })
  }

  const familyId = ctx.profile.family_id
  const supabase = await createClient()

  const { data: plan, error: planError } = await supabase
    .from('plans')
    .select('id, name, price_cents, provider_offer_id, is_active')
    .eq('id', parsed.data.planId)
    .eq('is_active', true)
    .maybeSingle()

  if (planError) {
    return NextResponse.json(
      { error: 'Não foi possível consultar o plano. Tente novamente.' },
      { status: 502 },
    )
  }
  if (!plan) return NextResponse.json({ error: 'Plano indisponível.' }, { status: 400 })
  if (plan.price_cents <= 0) {
    return NextResponse.json({ error: 'Este plano não é cobrado.' }, { status: 400 })
  }

  /*
   * Sem o id da oferta não há para onde mandar o comprador. Falha aqui, antes
   * de qualquer redirecionamento, com uma mensagem que diz o que fazer — em vez
   * de levar alguém a uma URL quebrada da Cakto.
   */
  if (!plan.provider_offer_id) {
    return NextResponse.json(
      {
        error:
          'Este plano ainda não está ligado a uma oferta no provedor de pagamentos. ' +
          'Cadastre a oferta e grave o id em plans.provider_offer_id.',
        code: 'offer_not_linked',
      },
      { status: 503 },
    )
  }

  const admin = createAdminClient()

  // Já está nesse plano e ativo? Não faz sentido mandar pagar de novo.
  const { data: live, error: liveError } = await admin
    .from('subscriptions')
    .select('id, plan_id, status')
    .eq('family_id', familyId)
    .in('status', ['trialing', 'active'])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (liveError) {
    return NextResponse.json(
      { error: 'Não foi possível conferir sua assinatura atual. Tente novamente.' },
      { status: 502 },
    )
  }

  if (live && live.plan_id === plan.id) {
    return NextResponse.json(
      { error: 'Você já está neste plano.', code: 'already_subscribed' },
      { status: 409 },
    )
  }

  const token = novoToken()

  const { error: intentError } = await admin.from('checkout_intents').insert({
    token,
    family_id: familyId,
    user_id: ctx.userId,
    plan_id: plan.id,
  })

  if (intentError) {
    /*
     * Sem a intenção gravada, o webhook não teria como saber de quem é o
     * pagamento — e alguém pagaria sem receber acesso. Melhor não começar.
     */
    return NextResponse.json(
      { error: 'Não foi possível iniciar o checkout. Nada foi cobrado. Tente novamente.' },
      { status: 500 },
    )
  }

  try {
    const url = checkoutUrl(plan.provider_offer_id, token)
    return NextResponse.json({
      status: 'redirect',
      checkoutUrl: url,
      planName: plan.name,
      message:
        'Você será levado ao checkout seguro da Cakto. O acesso é liberado assim que o pagamento for confirmado.',
    })
  } catch (error) {
    if (error instanceof CaktoError) {
      return NextResponse.json({ error: error.message }, { status: 502 })
    }
    return NextResponse.json(
      { error: 'Não foi possível iniciar o checkout. Tente novamente.' },
      { status: 500 },
    )
  }
}
