import 'server-only'
import { GoogleGenerativeAI, HarmBlockThreshold, HarmCategory } from '@google/generative-ai'
import { SYSTEM_RULES } from './prompts'
import { findInvalidReferences } from './bible'

/** Preço por 1M de tokens, em USD. Ajuste se trocar de modelo. */
const PRICING: Record<string, { input: number; output: number }> = {
  'gemini-2.0-flash': { input: 0.1, output: 0.4 },
  'gemini-2.0-flash-lite': { input: 0.075, output: 0.3 },
  'gemini-1.5-flash': { input: 0.075, output: 0.3 },
  'gemini-1.5-pro': { input: 1.25, output: 5.0 },
}

export const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-2.0-flash'

export function isAiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY)
}

export interface GenerationResult<T> {
  ok: boolean
  data?: T
  error?: string
  /** Código legível para tratamento na interface. */
  code?: 'not_configured' | 'invalid_reference' | 'invalid_json' | 'upstream_error' | 'empty'
  usage: { promptTokens: number; completionTokens: number; totalTokens: number; costUsd: number; model: string }
}

function estimateCost(model: string, promptTokens: number, completionTokens: number) {
  const price = PRICING[model] ?? PRICING['gemini-2.0-flash']
  return (promptTokens / 1_000_000) * price.input + (completionTokens / 1_000_000) * price.output
}

/** Remove cercas de código que o modelo às vezes adiciona apesar da instrução. */
function stripFences(text: string) {
  return text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim()
}

/**
 * Executa uma geração estruturada no Gemini.
 *
 * Fluxo:
 *   1. chama o modelo exigindo JSON;
 *   2. faz o parse;
 *   3. valida TODAS as referências bíblicas encontradas no resultado;
 *   4. bloqueia a resposta inteira se alguma referência não existir.
 *
 * Nunca lança: devolve sempre um resultado com `ok` e `usage`, para que o
 * chamador registre o consumo mesmo quando a geração falha.
 */
export async function generateStructured<T>(
  prompt: string,
  options: { model?: string; temperature?: number; maxOutputTokens?: number } = {},
): Promise<GenerationResult<T>> {
  const model = options.model ?? DEFAULT_MODEL
  const emptyUsage = { promptTokens: 0, completionTokens: 0, totalTokens: 0, costUsd: 0, model }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return {
      ok: false,
      code: 'not_configured',
      error: 'A geração por IA ainda não está configurada nesta instalação.',
      usage: emptyUsage,
    }
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey)
    const client = genAI.getGenerativeModel({
      model,
      systemInstruction: SYSTEM_RULES,
      generationConfig: {
        temperature: options.temperature ?? 0.85,
        maxOutputTokens: options.maxOutputTokens ?? 4096,
        responseMimeType: 'application/json',
      },
      safetySettings: [
        { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
        { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
        { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE },
        { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
      ],
    })

    const response = await client.generateContent(prompt)
    const meta = response.response.usageMetadata
    const promptTokens = meta?.promptTokenCount ?? 0
    const completionTokens = meta?.candidatesTokenCount ?? 0
    const usage = {
      promptTokens,
      completionTokens,
      totalTokens: meta?.totalTokenCount ?? promptTokens + completionTokens,
      costUsd: estimateCost(model, promptTokens, completionTokens),
      model,
    }

    const raw = response.response.text()
    if (!raw?.trim()) {
      return { ok: false, code: 'empty', error: 'O modelo não retornou conteúdo.', usage }
    }

    let parsed: T
    try {
      parsed = JSON.parse(stripFences(raw)) as T
    } catch {
      return { ok: false, code: 'invalid_json', error: 'A resposta do modelo veio em formato inesperado.', usage }
    }

    // Guardrail central: nenhuma referência inventada passa daqui.
    const invalid = findInvalidReferences(JSON.stringify(parsed))
    if (invalid.length > 0) {
      return {
        ok: false,
        code: 'invalid_reference',
        error: `Geração bloqueada: referência bíblica não verificada (${invalid.map((i) => i.reference).join(', ')}).`,
        usage,
      }
    }

    return { ok: true, data: parsed, usage }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'erro desconhecido'
    return {
      ok: false,
      code: 'upstream_error',
      error: `O serviço de IA está indisponível no momento. (${message.slice(0, 120)})`,
      usage: emptyUsage,
    }
  }
}
