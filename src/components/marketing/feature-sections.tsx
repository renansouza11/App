import Image from 'next/image'
import { BookMarked, CalendarHeart, HandHeart, Sparkles, Baby, NotebookPen } from 'lucide-react'
import { SectionHeading } from '@/components/ui/section-heading'
import { Badge } from '@/components/ui/badge'
import { DashboardPreview, DevotionalPreview } from './product-preview'
import { Reveal, RevealGroup, RevealItem } from '@/components/motion'
import { cn } from '@/lib/utils'
import { EDITORIAL_IMAGES } from '@/lib/media'

function FeatureList({ items, tone = 'dark' }: { items: string[]; tone?: 'dark' | 'light' }) {
  return (
    <ul className="mt-7 space-y-3">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3">
          <span className={cn('mt-[9px] h-1 w-4 shrink-0 rounded-full', tone === 'light' ? 'bg-ink/35' : 'bg-sun')} aria-hidden />
          <span className={cn('text-[15px] leading-relaxed', tone === 'light' ? 'text-ink/75' : 'text-muted-foreground')}>
            {item}
          </span>
        </li>
      ))}
    </ul>
  )
}

/** Devocionais diários — com demonstração da interface real. */
export function DevotionalsSection() {
  return (
    <section id="experiencias" className="scroll-mt-20 bg-background py-24 md:py-32">
      <div className="selah-container">
        <div className="grid items-center gap-16 lg:grid-cols-2">
          <Reveal whenVisible>
            <Badge variant="gold" className="mb-5">
              <BookMarked /> Devocionais diários
            </Badge>
            <h2 className="text-display-md text-balance">
              Um encontro curto, todos os dias, que cabe na sua rotina.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground">
              Cada devocional traz contexto bíblico, reflexão, aplicação prática, uma pergunta honesta e uma oração
              sugerida. Escolha a versão individual, para casal, para a família ou para as crianças.
            </p>
            <FeatureList
              items={[
                'Referência bíblica com contexto — nunca um versículo solto.',
                'Reflexão escrita com cuidado editorial, sem clichê.',
                'Espaço para registrar a sua própria reflexão, em privado.',
                'Histórico completo e favoritos sempre à mão.',
              ]}
            />
          </Reveal>
          <Reveal whenVisible delay={0.1} className="order-first lg:order-last">
            <DevotionalPreview />
          </Reveal>
        </div>
      </div>
    </section>
  )
}

/** Jornadas espirituais. */
export function JourneysSection() {
  const journeys = [
    { title: '7 dias de oração em família', days: '7 dias', tag: 'Família' },
    { title: '21 dias de gratidão', days: '21 dias', tag: 'Individual' },
    { title: '14 dias de união no casamento', days: '14 dias', tag: 'Casal' },
    { title: '30 dias fortalecendo a fé', days: '30 dias', tag: 'Individual' },
  ]

  return (
    <section className="bg-sun-100 py-24 md:py-32">
      <div className="selah-container">
        <div className="grid gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <Reveal whenVisible>
            <Badge variant="sun" className="mb-5">
              <Sparkles /> Jornadas espirituais
            </Badge>
            <h2 className="text-display-md text-balance text-ink">
              Caminhos com início, meio e fim.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-ink/70">
              Jornadas de 7 a 30 dias com etapas diárias, perguntas e atividades. Você sabe exatamente onde está e
              quanto falta — a constância deixa de depender de memória.
            </p>
            <FeatureList
              tone="light"
              items={[
                'Progresso visual e retomada de onde parou.',
                'Etapas curtas, pensadas para dias comuns.',
                'Jornadas para o indivíduo, o casal e a casa inteira.',
              ]}
            />
          </Reveal>

          <RevealGroup whenVisible className="grid gap-3 sm:grid-cols-2">
            {journeys.map((j, i) => (
              <RevealItem
                key={j.title}
                className="rounded-3xl bg-surface p-6 shadow-subtle transition-shadow duration-500 hover:shadow-soft"
              >
                <div className="mb-10 flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-[0.14em] text-sun-600">{j.tag}</span>
                  <span className="font-display text-xs text-ink/35">{String(i + 1).padStart(2, '0')}</span>
                </div>
                <h3 className="font-display text-lg font-semibold leading-snug text-ink">{j.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{j.days}</p>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </div>
    </section>
  )
}

/** Experiência familiar. */
export function FamilySection() {
  return (
    <section className="bg-surface py-24 md:py-32">
      <div className="selah-container">
        <div className="grid items-center gap-16 lg:grid-cols-2">
          <Reveal whenVisible className="relative">
            <div className="relative aspect-[5/4] overflow-hidden rounded-[2.5rem] bg-sand-300 shadow-soft">
              <Image
                src={EDITORIAL_IMAGES.familyTable.src}
                alt={EDITORIAL_IMAGES.familyTable.alt}
                fill
                sizes="(max-width: 1024px) 100vw, 46vw"
                className="object-cover"
              />
            </div>
            <div className="absolute -bottom-7 right-4 w-[15rem] rounded-3xl bg-surface p-5 shadow-lifted">
              <p className="text-[11px] uppercase tracking-[0.14em] text-sun-600">Para conversar</p>
              <p className="mt-2 font-display text-[15px] font-semibold leading-snug text-ink">
                “Existe algo pequeno que ficou guardado entre nós nesta semana?”
              </p>
            </div>
          </Reveal>

          <Reveal whenVisible delay={0.1}>
            <Badge variant="gold" className="mb-5">
              <CalendarHeart /> SELAH Família
            </Badge>
            <h2 className="text-display-md text-balance">
              Experiências para fazer juntos, não para assistir sozinho.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground">
              Um tema por vez — perdão, gratidão, confiança — com passagem bíblica, reflexão para os responsáveis,
              pergunta para conversar e uma atividade concreta.
            </p>
            <FeatureList
              items={[
                'Devocionais e desafios semanais em família.',
                'Perguntas que destravam conversas difíceis.',
                'Calendário familiar e planos de leitura compartilhados.',
                'Os responsáveis gerenciam integrantes e permissões.',
              ]}
            />
          </Reveal>
        </div>
      </div>
    </section>
  )
}

/** SELAH Kids. */
export function KidsSection() {
  const values = ['Amor', 'Respeito', 'Perdão', 'Honestidade', 'Gratidão', 'Generosidade', 'Fé']
  return (
    <section className="bg-background py-24 md:py-32">
      <div className="selah-container">
        <div className="grid items-center gap-16 lg:grid-cols-2">
          <Reveal whenVisible>
            <Badge variant="gold" className="mb-5">
              <Baby /> SELAH Kids
            </Badge>
            <h2 className="text-display-md text-balance">Um espaço pensado para quem ainda está começando.</h2>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground">
              Histórias bíblicas ilustradas, quizzes e atividades sobre valores cristãos, adequados à faixa etária.
              O acesso é inteiramente controlado pelos responsáveis.
            </p>

            <div className="mt-8 flex flex-wrap gap-2">
              {values.map((v) => (
                <span key={v} className="rounded-full bg-sun-100 px-4 py-1.5 text-sm text-ink">
                  {v}
                </span>
              ))}
            </div>

            <div className="mt-9 rounded-3xl bg-surface p-6 shadow-subtle">
              <p className="font-display text-[15px] font-semibold text-ink">O que o SELAH Kids não faz</p>
              <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                Sem chat aberto para crianças. Sem publicidade comportamental. Sem coleta de dados infantis além do
                apelido e da faixa etária que você informa.
              </p>
            </div>
          </Reveal>

          <Reveal whenVisible delay={0.1} className="relative aspect-[4/5] overflow-hidden rounded-[2.5rem] bg-sand-300 shadow-soft">
            <Image
              src={EDITORIAL_IMAGES.childReading.src}
              alt={EDITORIAL_IMAGES.childReading.alt}
              fill
              sizes="(max-width: 1024px) 100vw, 46vw"
              className="object-cover"
            />
          </Reveal>
        </div>
      </div>
    </section>
  )
}

/** Diário de oração. */
export function PrayerSection() {
  return (
    <section className="bg-surface py-24 md:py-32">
      <div className="selah-container">
        <div className="grid items-center gap-16 lg:grid-cols-2">
          <Reveal whenVisible className="order-last lg:order-first">
            <DashboardPreview />
          </Reveal>
          <Reveal whenVisible delay={0.1}>
            <Badge variant="gold" className="mb-5">
              <NotebookPen /> Diário de oração
            </Badge>
            <h2 className="text-display-md text-balance">
              Um lugar privado para o que você só diria a Deus.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground">
              Registre pedidos e agradecimentos, organize por categoria e marque o que foi respondido. Com o tempo, a
              retrospectiva mostra um caminho que a memória não guardaria sozinha.
            </p>
            <FeatureList
              items={[
                'Privado por padrão. Você decide o que compartilhar com a família.',
                'Categorias: família, saúde, trabalho, relacionamentos, vida espiritual.',
                'Marque pedidos como respondidos e veja a retrospectiva mensal.',
                'Nem a equipe do SELAH acessa seus registros — é uma regra do banco de dados, não uma promessa.',
              ]}
            />
          </Reveal>
        </div>
      </div>
    </section>
  )
}

/** Faixa de reforço sobre IA. */
export function AiSection() {
  return (
    <section className="bg-background py-20">
      <div className="selah-container">
        <Reveal whenVisible className="rounded-[2.5rem] bg-lilac-100 p-10 md:p-14">
          <div className="grid items-center gap-10 md:grid-cols-[1fr_auto]">
            <div className="max-w-2xl">
              <Badge variant="gold" className="mb-5">
                <HandHeart /> Personalização responsável
              </Badge>
              <h2 className="text-display-sm text-balance">
                A tecnologia adapta o conteúdo. Ela não fala em nome de Deus.
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
                O SELAH usa inteligência artificial para adaptar reflexões a diferentes idades, sugerir planos de
                leitura e criar atividades familiares. Toda referência bíblica é verificada, o conteúdo autoral é
                sempre identificado como tal, e nada substitui aconselhamento pastoral.
              </p>
            </div>
            <div className="shrink-0">
              <div className="rounded-3xl bg-surface p-6 text-center shadow-subtle">
                <p className="font-display text-3xl font-bold text-ink">0</p>
                <p className="mt-1 max-w-[9rem] text-xs leading-relaxed text-muted-foreground">
                  referências bíblicas inventadas — a geração é bloqueada quando não há verificação
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
