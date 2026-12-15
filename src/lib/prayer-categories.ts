import type { PrayerCategory } from '@/types/database'

/**
 * Categorias do diário de oração.
 *
 * Mora fora de `lib/data/prayers.ts` porque é consumida tanto no servidor
 * quanto em componentes de cliente — aquele módulo é `server-only`.
 */
export const PRAYER_CATEGORIES: { value: PrayerCategory; label: string }[] = [
  { value: 'familia', label: 'Família' },
  { value: 'saude', label: 'Saúde' },
  { value: 'trabalho', label: 'Trabalho' },
  { value: 'relacionamentos', label: 'Relacionamentos' },
  { value: 'vida_espiritual', label: 'Vida espiritual' },
  { value: 'outros', label: 'Outros' },
]

export const CATEGORY_LABEL: Record<PrayerCategory, string> = Object.fromEntries(
  PRAYER_CATEGORIES.map((c) => [c.value, c.label]),
) as Record<PrayerCategory, string>

/**
 * Rótulos curtos, para onde o espaço é estreito — o gráfico por categoria no
 * celular, onde "Relacionamentos" invade a coluna vizinha.
 */
export const CATEGORY_SHORT_LABEL: Record<PrayerCategory, string> = {
  familia: 'Família',
  saude: 'Saúde',
  trabalho: 'Trabalho',
  relacionamentos: 'Relações',
  vida_espiritual: 'Espiritual',
  outros: 'Outros',
}
