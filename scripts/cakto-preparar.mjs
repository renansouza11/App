#!/usr/bin/env node
/**
 * Preparação da Cakto: cria um produto de assinatura por plano pago e grava o
 * id da oferta em `plans.provider_offer_id`.
 *
 *   node scripts/cakto-preparar.mjs            # ensaio: mostra o que faria
 *   node scripts/cakto-preparar.mjs --aplicar  # cria de verdade na Cakto
 *
 * Por que existe: a Cakto não tem endpoint de "criar checkout". O link de
 * pagamento é a oferta do produto — https://pay.cakto.com.br/{id_da_oferta} —
 * então cada plano do SELAH precisa de um produto lá e do id da oferta aqui.
 *
 * O ensaio é o padrão de propósito. Criar produtos mexe na conta real de
 * quem roda: não há sandbox na Cakto.
 *
 * Idempotente: um plano que já tem `provider_offer_id` é pulado. Para
 * refazer, apague o valor na coluna antes.
 *
 * AVISO HONESTO: este script nunca foi executado contra a API da Cakto. Ele
 * foi escrito a partir da documentação pública. Rode primeiro o ensaio, e na
 * primeira execução real confira no painel da Cakto se os produtos saíram com
 * o preço certo ANTES de divulgar qualquer link.
 */

import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

const API = 'https://api.cakto.com.br/public_api'
const aplicar = process.argv.includes('--aplicar')

// --- .env.local -------------------------------------------------------------
try {
  for (const linha of readFileSync(new URL('../.env.local', import.meta.url), 'utf8').split('\n')) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)$/.exec(linha)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '')
  }
} catch {
  // Sem .env.local: seguimos com o que já está no ambiente.
}

const {
  CAKTO_CLIENT_ID,
  CAKTO_CLIENT_SECRET,
  NEXT_PUBLIC_SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  NEXT_PUBLIC_SITE_URL,
} = process.env

function exigir(nome, valor) {
  if (!valor) {
    console.error(`Falta ${nome}. Preencha o .env.local antes de rodar.`)
    process.exit(1)
  }
  return valor
}

exigir('CAKTO_CLIENT_ID', CAKTO_CLIENT_ID)
exigir('CAKTO_CLIENT_SECRET', CAKTO_CLIENT_SECRET)
exigir('NEXT_PUBLIC_SUPABASE_URL', NEXT_PUBLIC_SUPABASE_URL)

/*
 * A chave de serviço só é necessária para GRAVAR o provider_offer_id. Para o
 * ensaio basta ler os planos, e `plans` é legível por `anon` de propósito — é
 * a tabela que alimenta a página pública de preços. Exigir a chave de serviço
 * aqui tornaria o ensaio inútil justamente para quem ainda está configurando.
 */
if (aplicar) exigir('SUPABASE_SERVICE_ROLE_KEY', SUPABASE_SERVICE_ROLE_KEY)
const chaveLeitura = SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
exigir('SUPABASE_SERVICE_ROLE_KEY ou NEXT_PUBLIC_SUPABASE_ANON_KEY', chaveLeitura)

const site = (NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '')

// --- Cakto ------------------------------------------------------------------
/**
 * Escopos que este script precisa.
 *
 * `write` é um NÍVEL à parte, somado aos escopos de recurso — não é um
 * guarda-chuva que os inclui, nem é incluído por eles. Verificado contra a API:
 * com `products` mas sem `write`, `POST /products/` responde
 * 403 `insufficient_scope` com `required_scopes: ["products","write"]`.
 */
const ESCOPOS_NECESSARIOS = ['products', 'offers', 'write']

async function token() {
  const corpo = new URLSearchParams({
    client_id: CAKTO_CLIENT_ID,
    client_secret: CAKTO_CLIENT_SECRET,
  })
  const r = await fetch(`${API}/token/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: corpo,
  })
  const texto = await r.text()
  if (!r.ok) throw new Error(`token: HTTP ${r.status} — ${texto.slice(0, 300)}`)
  const json = JSON.parse(texto)
  if (!json.access_token) throw new Error(`token: resposta sem access_token — ${texto.slice(0, 300)}`)

  /*
   * Conferir os escopos AGORA, e não descobrir pelo 403 no meio do caminho: se
   * o primeiro produto é criado e o segundo falha, fica um produto solto numa
   * conta real — e a API pública não apaga produto (PUT/DELETE devolvem 405),
   * então a limpeza vira trabalho manual no painel.
   */
  const concedidos = String(json.scope ?? '').split(/\s+/).filter(Boolean)
  const faltando = ESCOPOS_NECESSARIOS.filter((e) => !concedidos.includes(e))
  if (faltando.length > 0) {
    console.error(
      `\nA aplicação da Cakto não tem os escopos necessários.\n` +
        `  concedidos: ${concedidos.join(' ') || '(nenhum)'}\n` +
        `  faltando:   ${faltando.join(' ')}\n\n` +
        'No painel da Cakto, edite a aplicação e marque também esses escopos.\n' +
        'Atenção: "write" é um nível separado — marcar "products" não o inclui.\n' +
        'Nada foi criado.',
    )
    process.exit(1)
  }

  return json.access_token
}

async function api(tk, caminho, init = {}) {
  const r = await fetch(`${API}${caminho}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${tk}`,
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
  })
  const texto = await r.text()
  if (!r.ok) throw new Error(`${caminho}: HTTP ${r.status} — ${texto.slice(0, 400)}`)
  return texto ? JSON.parse(texto) : null
}

/** Reais como string decimal — é assim que a Cakto espera o preço. */
const emReais = (centavos) => (centavos / 100).toFixed(2)

/**
 * Acha o id da oferta de um produto recém-criado. A resposta da criação pode
 * já trazer as ofertas; se não trouxer, consultamos /offers/.
 */
function ofertaDoProduto(produto) {
  const candidatos = [
    produto?.offers,
    produto?.offer ? [produto.offer] : null,
    produto?.defaultOffer ? [produto.defaultOffer] : null,
  ].filter(Boolean)
  for (const lista of candidatos) {
    const primeira = Array.isArray(lista) ? lista[0] : lista
    if (primeira?.id) return String(primeira.id)
  }
  return null
}

// --- Execução ---------------------------------------------------------------
const supabase = createClient(NEXT_PUBLIC_SUPABASE_URL, chaveLeitura, {
  auth: { persistSession: false },
})

const { data: planos, error } = await supabase
  .from('plans')
  .select('id, name, description, price_cents, provider_offer_id')
  .neq('id', 'free')
  .order('sort_order', { ascending: true })

if (error) {
  console.error('Não foi possível ler os planos:', error.message)
  process.exit(1)
}

console.log(aplicar ? '>> MODO REAL: criando na Cakto\n' : '>> ENSAIO (use --aplicar para valer)\n')

/*
 * O token é pedido nos dois modos. No ensaio ele não cria nada, mas é o que
 * prova que client_id, client_secret e escopos estão certos — que é a dúvida
 * que traz alguém ao ensaio.
 */
const tk = await token()
console.log('Credenciais e escopos conferidos.\n')

for (const plano of planos) {
  if (plano.provider_offer_id) {
    console.log(`· ${plano.id}: já ligado à oferta ${plano.provider_offer_id} — pulando`)
    continue
  }

  const payload = {
    name: `SELAH ${plano.name}`,
    description: plano.description ?? `Plano ${plano.name} do SELAH, assinatura mensal.`,
    price: emReais(plano.price_cents),
    type: 'subscription',
    salesPage: `${site}/planos`,
  }

  if (!aplicar) {
    console.log(`· ${plano.id}: criaria produto`, payload)
    continue
  }

  const produto = await api(tk, '/products/', { method: 'POST', body: payload })
  let ofertaId = ofertaDoProduto(produto)

  if (!ofertaId) {
    // A criação não devolveu a oferta: procuramos pelo produto.
    const ofertas = await api(tk, `/offers/?product=${encodeURIComponent(produto.id)}`)
    const lista = Array.isArray(ofertas) ? ofertas : (ofertas?.results ?? ofertas?.data ?? [])
    ofertaId = lista?.[0]?.id ? String(lista[0].id) : null
  }

  if (!ofertaId) {
    console.error(
      `! ${plano.id}: produto ${produto?.id} criado, mas não achei o id da oferta. ` +
        'Pegue no painel da Cakto e grave à mão em plans.provider_offer_id.',
    )
    continue
  }

  const { error: erroUpdate } = await supabase
    .from('plans')
    .update({ provider_offer_id: ofertaId })
    .eq('id', plano.id)

  if (erroUpdate) {
    console.error(
      `! ${plano.id}: oferta ${ofertaId} criada na Cakto, mas o banco não aceitou a gravação ` +
        `(${erroUpdate.message}). Grave à mão — NÃO rode de novo, senão cria um produto duplicado.`,
    )
    continue
  }

  console.log(`✓ ${plano.id}: produto ${produto.id}, oferta ${ofertaId} → https://pay.cakto.com.br/${ofertaId}`)
}

console.log(
  aplicar
    ? '\nPronto. Confira os preços no painel da Cakto antes de divulgar os links.'
    : '\nNada foi criado. Rode com --aplicar quando as credenciais estiverem certas.',
)
