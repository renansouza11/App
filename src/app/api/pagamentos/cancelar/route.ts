import { NextResponse } from 'next/server'
import { getSessionContext } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { MercadoPagoError, cancelSubscription, isMercadoPagoConfigured } from '@/lib/payments/mercadopago'

export const runtime = 'nodejs'

/**
 * Cancelamento feito pelo próprio assinante, em um clique, sem retenção.
 * O acesso continua até o fim do período já pago.
 */
export async function POST() {
  const ctx = await getSessionContext()
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

  const subscription = ctx.subscription
  if (!subscription || subscription.plan_id === 'free') {
    return NextResponse.json({ error: 'Não há assinatura paga ativa.' }, { status: 400 })
  }

  const admin = createAdminClient()

  if (subscription.provider_subscription_id && isMercadoPagoConfigured()) {
    try {
      await cancelSubscription(subscription.provider_subscription_id)
    } catch (error) {
      if (error instanceof MercadoPagoError && error.status !== 404) {
        return NextResponse.json(
          { error: 'Não foi possível cancelar junto ao provedor. Tente novamente ou fale com o suporte.' },
          { status: 502 },
        )
      }
      // 404 no provedor: a assinatura já não existe lá; seguimos com o cancelamento local.
    }
  }

  const { error } = await admin
    .from('subscriptions')
    .update({ status: 'canceled', canceled_at: new Date().toISOString() })
    .eq('id', subscription.id)

  if (error) return NextResponse.json({ error: 'Falha ao registrar o cancelamento.' }, { status: 500 })

  return NextResponse.json({
    canceled: true,
    accessUntil: subscription.current_period_end,
    message: 'Assinatura cancelada. Seu acesso continua até o fim do período já pago.',
  })
}
