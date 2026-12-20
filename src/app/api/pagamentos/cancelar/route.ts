import { NextResponse } from 'next/server'
import { getSessionContext } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { CaktoError, cancelSubscription, isCaktoConfigured } from '@/lib/payments/cakto'

export const runtime = 'nodejs'

/**
 * Cancelamento feito pelo próprio assinante, em um clique, sem retenção.
 *
 * Nada de "tem certeza que quer abandonar sua jornada espiritual?". Quem clica
 * em cancelar está cancelando.
 *
 * O acesso continua até o fim do período já pago — e isso não é só texto:
 * `getSessionContext` reconhece assinatura cancelada cujo `current_period_end`
 * ainda está no futuro, então o plano continua valendo de fato.
 */
export async function POST() {
  const ctx = await getSessionContext()
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

  const subscription = ctx.subscription
  if (!subscription || subscription.plan_id === 'free') {
    return NextResponse.json({ error: 'Não há assinatura paga ativa.' }, { status: 400 })
  }
  if (subscription.status === 'canceled') {
    return NextResponse.json({
      canceled: true,
      accessUntil: subscription.current_period_end,
      message: 'Esta assinatura já estava cancelada. Seu acesso continua até o fim do período já pago.',
    })
  }

  const admin = createAdminClient()

  /*
   * Primeiro a Cakto, depois o nosso banco. A ordem importa: se gravássemos o
   * cancelamento aqui e a chamada lá falhasse, a pessoa veria "cancelado" na
   * tela e continuaria sendo cobrada no mês seguinte.
   */
  if (subscription.provider_subscription_id && isCaktoConfigured()) {
    try {
      await cancelSubscription(subscription.provider_subscription_id)
    } catch (error) {
      // 404: a assinatura já não existe lá. Seguimos com o cancelamento local.
      if (error instanceof CaktoError && error.status !== 404) {
        return NextResponse.json(
          {
            error:
              'Não foi possível cancelar junto ao provedor de pagamento. Tente novamente em instantes ou fale com o suporte — não faremos nenhuma cobrança nova enquanto isso não se resolver.',
          },
          { status: 502 },
        )
      }
    }
  }

  const { error } = await admin
    .from('subscriptions')
    .update({ status: 'canceled', canceled_at: new Date().toISOString() })
    .eq('id', subscription.id)

  if (error) {
    return NextResponse.json({ error: 'Falha ao registrar o cancelamento.' }, { status: 500 })
  }

  return NextResponse.json({
    canceled: true,
    accessUntil: subscription.current_period_end,
    message: 'Assinatura cancelada. Seu acesso continua até o fim do período já pago.',
  })
}
