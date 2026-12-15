/** Opções do onboarding. Mantidas fora do componente para reuso no servidor. */

export const COMPOSITIONS = [
  { value: 'solo', label: 'Moro sozinho(a)', hint: 'Uma rotina pessoal de fé' },
  { value: 'casal', label: 'Casal sem filhos', hint: 'Devocionais e jornadas a dois' },
  { value: 'familia_com_filhos', label: 'Casal com filhos', hint: 'Experiências para a casa inteira' },
  { value: 'monoparental', label: 'Pai ou mãe com filhos', hint: 'Conteúdo adaptado à sua realidade' },
  { value: 'outro', label: 'Outra composição', hint: 'Ajustamos ao longo do caminho' },
] as const

export const AGE_RANGES = [
  { value: '0-5', label: '0 a 5 anos' },
  { value: '6-9', label: '6 a 9 anos' },
  { value: '10-12', label: '10 a 12 anos' },
  { value: '13-17', label: '13 a 17 anos' },
  { value: '18+', label: '18 anos ou mais' },
] as const

export const GOALS = [
  { value: 'habito_oracao', label: 'Desenvolver o hábito de oração' },
  { value: 'estudar_biblia', label: 'Estudar a Bíblia com constância' },
  { value: 'fortalecer_casamento', label: 'Fortalecer o casamento' },
  { value: 'ensinar_filhos', label: 'Ensinar princípios cristãos aos filhos' },
  { value: 'momentos_familia', label: 'Criar momentos espirituais em família' },
  { value: 'gratidao', label: 'Desenvolver gratidão' },
  { value: 'fortalecer_fe', label: 'Fortalecer a minha fé' },
] as const

export const DAILY_MINUTES = [
  { value: 5, label: '5 minutos', hint: 'Uma leitura curta' },
  { value: 10, label: '10 minutos', hint: 'O ritmo mais comum' },
  { value: 20, label: '20 minutos', hint: 'Leitura e reflexão com calma' },
  { value: 30, label: '30 minutos', hint: 'Um momento mais longo' },
] as const

export const EXPERIENCE_MODES = [
  { value: 'individual', label: 'Mais individual', hint: 'O foco é a minha caminhada' },
  { value: 'familia', label: 'Mais em família', hint: 'O foco é fazer junto' },
  { value: 'ambos', label: 'Os dois', hint: 'Equilibrar as duas coisas' },
] as const

export type GoalValue = (typeof GOALS)[number]['value']

export const GOAL_LABEL: Record<string, string> = Object.fromEntries(GOALS.map((g) => [g.value, g.label]))
