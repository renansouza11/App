import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { getSessionContext } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import {
  AsaasError,
  createSubscription,
  ensureCustomer,
  isAsaasConfigured,
  listSubscriptionPayments,
  nextDueDate,
} from '@/lib/payments/asaas'

export const runtime = 'nodejs'
export const maxDuration = 30

const schema = z.object({
  planId: z.enum(['individual', 'family', 'premium']),
  billingType: z.enum(['PIX', 'CREDIT_CARD']).default('PIX'),
  cpfCnpj: z.string().trim().regex(/^\d{11}$|^\d{14}$/, 'Informe um CPF ou CNPJ válido, apenas números.'),
})

export async function POST(request: NextRequest) {
  const ctx = await getSessionContext()
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

  if (!isAsaasConfigured()) {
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

  try {
    const customer = await ensureCustomer({
      name: ctx.profile.full_name || 'Assinante SELAH',
      email: ctx.email!,
      cpfCnpj: parsed.data.cpfCnpj,
      externalReference: ctx.userId,
    })

    const subscription = await createSubscription({
      customerId: customer.id,
      value: plan.price_cents / 100,
      billingType: parsed.data.billingType,
      nextDueDate: nextDueDate(0),
      description: `${plan.name} — assinatura mensal`,
      // A referência externa é o que liga o webhook à família no nosso banco.
      externalReference: `${ctx.profile.family_id}:${plan.id}`,
    })

    const payments = await listSubscriptionPayments(subscription.id)
    const checkoutUrl = payments[0]?.invoiceUrl ?? null

    /*
     * Gravamos como 'pending'. O acesso só é liberado quando o webhook
     * confirmar o pagamento — nunca com base no retorno do frontend.
     */
    const admin = createAdminClient()
    await admin
      .from('subscriptions')
      .update({ status: 'canceled', canceled_at: new Date().toISOString() })
      .eq('family_id', ctx.profile.family_id)
      .in('status', ['pending', 'past_due'])

    const { error: upsertError } = await admin.from('subscriptions').insert({
      family_id: ctx.profile.family_id,
      user_id: ctx.userId,
      plan_id: plan.id,
      status: 'pending',
      provider: 'asaas',
      provider_customer_id: customer.id,
      provider_subscription_id: subscription.id,
      billing_type: parsed.data.billingType,
      checkout_url: checkoutUrl,
    })

    if (upsertError) {
      return NextResponse.json(
        { error: 'A cobrança foi criada, mas houve falha ao registrar a assinatura. Fale com o suporte.' },
        { status: 500 },
      )
    }

    return NextResponse.json({
      checkoutUrl,
      subscriptionId: subscription.id,
      message: 'Assinatura criada. O acesso é liberado assim que o pagamento for confirmado.',
    })
  } catch (error) {
    if (error instanceof AsaasError) {
      return NextResponse.json({ error: error.message }, { status: error.status >= 500 ? 502 : 400 })
    }
    return NextResponse.json({ error: 'Não foi possível iniciar o checkout. Tente novamente.' }, { status: 500 })
  }
}
