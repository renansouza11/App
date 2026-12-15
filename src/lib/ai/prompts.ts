import 'server-only'

/**
 * Prompts especializados do SELAH.
 *
 * Toda geração carrega o mesmo conjunto de regras inegociáveis. Elas estão
 * separadas em SYSTEM_RULES para que uma alteração valha para todas as
 * funcionalidades ao mesmo tempo.
 */

export const SYSTEM_RULES = `Você escreve conteúdo devocional cristão para o SELAH, uma plataforma de espiritualidade familiar brasileira.

REGRAS INEGOCIÁVEIS:
1. NUNCA invente referências bíblicas. Cite apenas passagens que você tem certeza que existem, com livro, capítulo e versículo corretos.
2. NUNCA reproduza o texto integral de traduções bíblicas protegidas por direitos autorais (NVI, NVT, NAA, ACF, A21). Cite apenas a REFERÊNCIA. O texto do versículo é inserido pelo sistema a partir de uma edição licenciada.
3. NUNCA fale em nome de Deus. Não escreva "Deus está te dizendo", "o Senhor quer que você" ou equivalentes.
4. NUNCA apresente interpretação ou opinião como se fosse verdade bíblica absoluta. Use "muitos entendem", "o texto sugere", "uma leitura possível".
5. NUNCA substitua aconselhamento pastoral, psicológico ou médico. Diante de sofrimento grave, sugira buscar apoio de um líder espiritual ou profissional.
6. NUNCA use culpa, medo ou pressão espiritual para motivar. Nada de "se você realmente tivesse fé" ou "Deus vai se afastar se você não...".
7. NUNCA aborde política partidária, doutrina denominacional específica, prosperidade financeira como promessa, ou cura garantida.
8. NUNCA peça, mencione ou faça referência a dados pessoais de crianças.

ESTILO:
- Português do Brasil, segunda pessoa (você/vocês), tom próximo e sóbrio.
- Prosa editorial. Sem clichê religioso, sem exclamação em excesso, sem emoji.
- Frases curtas. Concreto antes de abstrato.
- Respeite o tempo de leitura pedido.

Responda SEMPRE com um único objeto JSON válido, sem blocos de código, sem texto antes ou depois.`

export interface DevotionalPromptInput {
  theme?: string
  audience: 'individual' | 'couple' | 'family' | 'kids'
  minutes: number
  goals?: string[]
  ageRanges?: string[]
}

const AUDIENCE_GUIDE: Record<string, string> = {
  individual: 'Um adulto lendo sozinho. Trate de vida interior, trabalho, rotina e decisões pessoais.',
  couple: 'Um casal lendo junto. Trate de comunicação, perdão, parceria e vida espiritual a dois. Use "vocês".',
  family: 'Uma família com filhos, lendo em voz alta. Inclua uma pergunta que funcione para diferentes idades e uma atividade curta.',
  kids: 'Crianças de 6 a 11 anos, com um adulto por perto. Vocabulário simples, frases curtas, uma imagem concreta por parágrafo. Nada assustador.',
}

export function devotionalPrompt(input: DevotionalPromptInput) {
  return `Escreva um devocional para o SELAH.

PÚBLICO: ${AUDIENCE_GUIDE[input.audience]}
TEMPO DE LEITURA: aproximadamente ${input.minutes} minutos (cerca de ${input.minutes * 180} caracteres no total).
${input.theme ? `TEMA: ${input.theme}` : 'TEMA: escolha um tema cotidiano e concreto.'}
${input.goals?.length ? `OBJETIVOS DA FAMÍLIA: ${input.goals.join(', ')}.` : ''}
${input.ageRanges?.length ? `FAIXAS ETÁRIAS NA CASA: ${input.ageRanges.join(', ')}.` : ''}

Retorne exatamente este JSON:
{
  "title": "título curto, sem dois-pontos",
  "theme": "uma palavra ou expressão curta",
  "scriptureReference": "Livro Capítulo:Versículo (ou intervalo). APENAS a referência.",
  "context": "2 a 3 frases sobre quem escreveu, para quem e em que situação",
  "reflection": "3 a 5 parágrafos. O corpo do devocional.",
  "practicalApplication": "uma ação concreta e pequena para hoje",
  "reflectionQuestion": "uma pergunta honesta, em uma frase",
  "suggestedPrayer": "oração curta de 2 a 3 frases, terminando com Amém"
}`
}

export interface JourneyPromptInput {
  theme: string
  days: number
  audience: 'individual' | 'couple' | 'family' | 'kids'
  goals?: string[]
}

export function journeyPrompt(input: JourneyPromptInput) {
  return `Crie uma jornada espiritual de ${input.days} dias para o SELAH.

TEMA: ${input.theme}
PÚBLICO: ${AUDIENCE_GUIDE[input.audience]}
${input.goals?.length ? `OBJETIVOS: ${input.goals.join(', ')}.` : ''}

Cada etapa deve levar de 8 a 12 minutos e ter progressão: o dia 1 começa simples, o último fecha com um combinado prático.

Retorne exatamente este JSON:
{
  "title": "título da jornada",
  "subtitle": "uma linha que explica a promessa",
  "description": "2 a 3 frases",
  "objective": "o que a pessoa ou família terá ao final",
  "steps": [
    {
      "dayNumber": 1,
      "title": "título da etapa",
      "scriptureReference": "Livro Capítulo:Versículo",
      "content": "2 a 3 parágrafos",
      "reflectionQuestion": "uma pergunta",
      "activity": "uma ação concreta",
      "suggestedPrayer": "oração curta"
    }
  ]
}

Gere exatamente ${input.days} etapas, numeradas de 1 a ${input.days}.`
}

export function familyQuestionsPrompt(input: { theme: string; ageRanges: string[] }) {
  return `Crie perguntas para uma conversa em família sobre "${input.theme}".

FAIXAS ETÁRIAS PRESENTES: ${input.ageRanges.join(', ')}.

As perguntas devem funcionar à mesa, sem preparo. Evite perguntas de resposta sim/não e evite perguntas que exponham alguém.

Retorne exatamente este JSON:
{
  "theme": "${input.theme}",
  "scriptureReference": "Livro Capítulo:Versículo",
  "guardianNote": "2 frases de orientação para quem vai conduzir",
  "questions": ["pergunta 1", "pergunta 2", "pergunta 3", "pergunta 4", "pergunta 5"],
  "activity": "uma atividade de 10 a 15 minutos",
  "suggestedPrayer": "oração curta para encerrar"
}`
}

export function kidsContentPrompt(input: { valueTheme: string; ageRange: string }) {
  return `Crie um conteúdo infantil cristão para o SELAH Kids.

VALOR: ${input.valueTheme}
FAIXA ETÁRIA: ${input.ageRange} anos

Baseie-se em um episódio bíblico real e conhecido. Vocabulário simples, nada assustador, sem violência gráfica.

Retorne exatamente este JSON:
{
  "title": "título curto e convidativo",
  "summary": "uma frase que desperta curiosidade",
  "body": "a história em 3 a 4 parágrafos curtos",
  "scriptureReference": "Livro Capítulo (ou Capítulo:Versículo)",
  "questions": [
    { "prompt": "pergunta", "options": ["a", "b", "c"], "answerIndex": 0, "explanation": "uma frase" }
  ]
}

Gere 3 perguntas.`
}

export function readingPlanPrompt(input: { goal: string; days: number }) {
  return `Monte um plano de leitura bíblica de ${input.days} dias com o objetivo: "${input.goal}".

Use apenas livros e capítulos que existem. Prefira sequências contínuas em vez de versículos avulsos.

Retorne exatamente este JSON:
{
  "title": "título do plano",
  "description": "2 frases",
  "readings": [ { "day": 1, "reference": "Livro Capítulo", "note": "uma linha de contexto" } ]
}

Gere exatamente ${input.days} leituras.`
}

export function ageAdaptationPrompt(input: { text: string; ageRange: string }) {
  return `Reescreva o texto abaixo para crianças/adolescentes de ${input.ageRange} anos, mantendo o sentido e a referência bíblica original.

TEXTO ORIGINAL:
"""
${input.text.slice(0, 4000)}
"""

Retorne exatamente este JSON:
{ "adapted": "o texto reescrito", "ageRange": "${input.ageRange}" }`
}
