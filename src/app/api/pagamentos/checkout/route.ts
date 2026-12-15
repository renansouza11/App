import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { getSessionContext } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { siteUrl } from '@/lib/supabase/env'
import {
  MercadoPagoError,
  createSubscription,
  isMercadoPagoConfigured,
} from '@/lib/payments/mercadopago'

export const runtime = 'nodejs'
export const maxDuration = 30

/*
 * Não pedimos CPF nem meio de pagamento aqui. Quem coleta esses dados é o
 * checkout do Mercado Pago, no `init_point` — é o que mantém dado de cartão
 * fora do SELAH. E assinatura no Mercado Pago é cartão de crédito (ou saldo em
 * conta): não há PIX recorrente a oferecer.
 */
const schema = z.object({
  planId: z.enum(['individual', 'family', 'premium']),
})

export async function POST(request: NextRequest) {
  const ctx = await getSessionContext()
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

  if (!isMercadoPagoConfigured()) {
    return NextResponse.json(
      { error: 'O provedor de pagamentos ainda não está configurado nesta instalação.', code: 'not_configured' },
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
  if (!parsed.success) return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 })

  const supabase = await createClient()
  const { data: plan } = await supabase
    .from('plans')
    .select('*')
    .eq('id', parsed.data.planId)
    .eq('is_active', true)
    .maybeSingle()

  if (!plan) return NextResponse.json({ error: 'Plano indisponível.' }, { status: 400 })
  if (!ctx.profile.family_id) return NextResponse.json({ error: 'Família não encontrada.' }, { status: 400 })
  if (!ctx.email) return NextResponse.json({ error: 'Conta sem e-mail para a cobrança.' }, { status: 400 })

  try {
    const preapproval = await createSubscription({
      payerEmail: ctx.email,
      reason: `SELAH ${plan.name}`,
      amountCents: plan.price_cents,
      // A referência externa é o que liga o webhook à família no nosso banco.
      externalReference: `${ctx.profile.family_id}:${plan.id}`,
      backUrl: `${siteUrl}/app/assinatura?retorno=mercadopago`,
    })

    const checkoutUrl = preapproval.init_point ?? null
    if (!checkoutUrl) {
      return NextResponse.json(
        { error: 'O provedor não devolveu a URL de checkout. Tente novamente.' },
        { status: 502 },
      )
    }

    /*
     * Gravamos como 'pending'. O acesso só é liberado quando o webhook
     * confirmar o pagamento — nunca com base no retorno do frontend. É por isso
     * que a assinatura nasce `pending` também no Mercado Pago: só o pagador
     * pode autorizá-la, no checkout.
     */
    const admin = createAdminClient()
    await admin
      .from('subscriptions')
      .update({ status: 'canceled', canceled_at: new Date().toISOString() })
      .eq('family_id', ctx.profile.family_id)
      .in('status', ['pending', 'past_due'])

    const { error: insertError } = await admin.from('subscriptions').insert({
      family_id: ctx.profile.family_id,
      user_id: ctx.userId,
      plan_id: plan.id,
      status: 'pending',
      provider: 'mercadopago',
      provider_subscription_id: preapproval.id,
      billing_type: 'CREDIT_CARD',
      checkout_url: checkoutUrl,
    })

    if (insertError) {
      return NextResponse.json(
        { error: 'A cobrança foi criada, mas houve falha ao registrar a assinatura. Fale com o suporte.' },
        { status: 500 },
      )
    }

    return NextResponse.json({
      checkoutUrl,
      subscriptionId: preapproval.id,
      message: 'Assinatura criada. O acesso é liberado assim que o pagamento for confirmado.',
    })
  } catch (error) {
    if (error instanceof MercadoPagoError) {
      return NextResponse.json({ error: error.message }, { status: error.status >= 500 ? 502 : 400 })
    }
    return NextResponse.json({ error: 'Não foi possível iniciar o checkout. Tente novamente.' }, { status: 500 })
  }
}
