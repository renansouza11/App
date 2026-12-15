import 'server-only'

/**
 * Verificação de referências bíblicas.
 *
 * Objetivo: impedir que a IA invente passagens. Validamos três coisas:
 *   1. o livro existe no cânon;
 *   2. o capítulo existe naquele livro;
 *   3. o versículo citado está dentro do intervalo do capítulo não é checado
 *      aqui (exigiria a contagem de versículos de todos os 1.189 capítulos);
 *      por isso o produto nunca afirma o texto de um versículo gerado pela IA —
 *      o texto bíblico vem sempre do banco, nunca do modelo.
 *
 * Qualquer referência que não passe nesta checagem bloqueia a resposta inteira.
 */

/** Livro → número de capítulos. */
const CANON: Record<string, number> = {
  'gênesis': 50, 'êxodo': 40, 'levítico': 27, 'números': 36, 'deuteronômio': 34,
  'josué': 24, 'juízes': 21, 'rute': 4, '1 samuel': 31, '2 samuel': 24,
  '1 reis': 22, '2 reis': 25, '1 crônicas': 29, '2 crônicas': 36, 'esdras': 10,
  'neemias': 13, 'ester': 10, 'jó': 42, 'salmos': 150, 'provérbios': 31,
  'eclesiastes': 12, 'cantares': 8, 'isaías': 66, 'jeremias': 52, 'lamentações': 5,
  'ezequiel': 48, 'daniel': 12, 'oseias': 14, 'joel': 3, 'amós': 9,
  'obadias': 1, 'jonas': 4, 'miqueias': 7, 'naum': 3, 'habacuque': 3,
  'sofonias': 3, 'ageu': 2, 'zacarias': 14, 'malaquias': 4,
  'mateus': 28, 'marcos': 16, 'lucas': 24, 'joão': 21, 'atos': 28,
  'romanos': 16, '1 coríntios': 16, '2 coríntios': 13, 'gálatas': 6, 'efésios': 6,
  'filipenses': 4, 'colossenses': 4, '1 tessalonicenses': 5, '2 tessalonicenses': 3,
  '1 timóteo': 6, '2 timóteo': 4, 'tito': 3, 'filemom': 1, 'hebreus': 13,
  'tiago': 5, '1 pedro': 5, '2 pedro': 3, '1 joão': 5, '2 joão': 1,
  '3 joão': 1, 'judas': 1, 'apocalipse': 22,
}

/** Variações aceitas de nome de livro. */
const ALIASES: Record<string, string> = {
  'genesis': 'gênesis', 'exodo': 'êxodo', 'levitico': 'levítico', 'numeros': 'números',
  'deuteronomio': 'deuteronômio', 'josue': 'josué', 'juizes': 'juízes',
  'cronicas': '1 crônicas', '1 cronicas': '1 crônicas', '2 cronicas': '2 crônicas',
  'job': 'jó', 'salmo': 'salmos', 'sl': 'salmos', 'proverbios': 'provérbios',
  'cantico dos canticos': 'cantares', 'cânticos': 'cantares', 'canticos': 'cantares',
  'cantares de salomão': 'cantares', 'isaias': 'isaías', 'lamentacoes': 'lamentações',
  'oséias': 'oseias', 'amos': 'amós', 'miquéias': 'miqueias', 'joao': 'joão',
  'jo': 'joão', 'atos dos apóstolos': 'atos', 'romanos': 'romanos',
  '1 corintios': '1 coríntios', '2 corintios': '2 coríntios', 'galatas': 'gálatas',
  'efesios': 'efésios', '1 timoteo': '1 timóteo', '2 timoteo': '2 timóteo',
  'filemon': 'filemom', 'tg': 'tiago',
}

function normalizeBook(raw: string): string | null {
  const key = raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/^([123])º?\s*/, '$1 ')
    .replace(/^(primeiro|primeira)\s+/, '1 ')
    .replace(/^(segundo|segunda)\s+/, '2 ')
    .replace(/^(terceiro|terceira)\s+/, '3 ')

  if (CANON[key]) return key
  if (ALIASES[key] && CANON[ALIASES[key]]) return ALIASES[key]
  return null
}

export interface ReferenceCheck {
  reference: string
  valid: boolean
  reason?: string
}

/** Extrai referências no formato "Livro 12:3" ou "Livro 12:3-5" de um texto. */
export function extractReferences(text: string): string[] {
  const pattern = /((?:[123]\s*º?\s*)?[A-Za-zÀ-ÿ]+(?:\s+[A-Za-zÀ-ÿ]+)?)\s+(\d{1,3})(?::\s*\d{1,3}(?:\s*-\s*\d{1,3})?)?/g
  const found = new Set<string>()
  for (const match of text.matchAll(pattern)) {
    const book = normalizeBook(match[1])
    if (book) found.add(match[0].trim())
  }
  return [...found]
}

/** Valida uma referência isolada. */
export function validateReference(reference: string): ReferenceCheck {
  const match = reference.trim().match(/^((?:[123]\s*º?\s*)?[A-Za-zÀ-ÿ]+(?:\s+[A-Za-zÀ-ÿ]+)?)\s+(\d{1,3})(?::\s*(\d{1,3})(?:\s*-\s*(\d{1,3}))?)?$/)
  if (!match) return { reference, valid: false, reason: 'Formato de referência não reconhecido.' }

  const book = normalizeBook(match[1])
  if (!book) return { reference, valid: false, reason: `Livro "${match[1].trim()}" não existe no cânon.` }

  const chapter = Number(match[2])
  const maxChapter = CANON[book]
  if (chapter < 1 || chapter > maxChapter) {
    return { reference, valid: false, reason: `${book} tem ${maxChapter} capítulos; "${chapter}" é inválido.` }
  }

  const verseStart = match[3] ? Number(match[3]) : null
  const verseEnd = match[4] ? Number(match[4]) : null
  if (verseStart !== null && verseStart < 1) {
    return { reference, valid: false, reason: 'Número de versículo inválido.' }
  }
  if (verseStart !== null && verseEnd !== null && verseEnd < verseStart) {
    return { reference, valid: false, reason: 'Intervalo de versículos invertido.' }
  }

  return { reference, valid: true }
}

/** Valida todas as referências de um texto. Retorna as inválidas. */
export function findInvalidReferences(text: string): ReferenceCheck[] {
  return extractReferences(text).map(validateReference).filter((r) => !r.valid)
}
