import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { SectionHeading } from '@/components/ui/section-heading'
import { Reveal } from '@/components/motion'

const FAQ = [
  {
    q: 'Preciso ter experiência com leitura bíblica para começar?',
    a: 'Não. O SELAH foi desenhado para quem está começando e para quem já tem uma rotina. No onboarding você indica o seu momento, e o conteúdo é ajustado a partir disso.',
  },
  {
    q: 'Quanto tempo preciso dedicar por dia?',
    a: 'Você escolhe entre 5 e 30 minutos. Um devocional SELAH leva em média 8 minutos. As experiências em família costumam levar de 15 a 20.',
  },
  {
    q: 'O conteúdo é adequado para crianças?',
    a: 'O SELAH Kids tem conteúdo específico por faixa etária, com histórias, quizzes e atividades sobre valores cristãos. Não há chat aberto, publicidade ou coleta de dados além do apelido e da faixa etária que o responsável informa.',
  },
  {
    q: 'Meus registros de oração são privados?',
    a: 'Sim, e isso é garantido no banco de dados, não apenas na interface. Cada registro é visível somente para quem escreveu, a menos que você escolha compartilhá-lo com a sua família. O painel administrativo do SELAH não tem acesso a essa tabela.',
  },
  {
    q: 'Como a inteligência artificial é usada?',
    a: 'Para adaptar reflexões a diferentes idades, sugerir planos de leitura e criar atividades. Ela nunca inventa passagens bíblicas, não apresenta opinião como verdade bíblica, não fala em nome de Deus e não substitui aconselhamento pastoral. Todo conteúdo gerado é identificado.',
  },
  {
    q: 'Posso usar em mais de um aparelho?',
    a: 'Sim. O SELAH funciona no celular, no tablet e no computador, com o progresso sincronizado.',
  },
  {
    q: 'Como funciona o cancelamento?',
    a: 'Pelo próprio aplicativo, em dois cliques, sem precisar falar com ninguém. O acesso continua até o fim do período já pago.',
  },
  {
    q: 'Qual tradução bíblica é usada?',
    a: 'Os trechos exibidos vêm de edições em domínio público da tradução de João Ferreira de Almeida, com a versão sempre identificada. Traduções protegidas só são utilizadas mediante licença.',
  },
]

export function Faq() {
  return (
    <section id="perguntas" className="scroll-mt-20 bg-surface py-24 md:py-32">
      <div className="selah-container">
        <div className="grid gap-14 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <Reveal whenVisible>
            <SectionHeading eyebrow="Perguntas frequentes" title="O que as famílias perguntam antes de começar." />
          </Reveal>
          <Accordion type="single" collapsible className="w-full border-t border-border/70">
            {FAQ.map((item, i) => (
              <AccordionItem key={i} value={`item-${i}`}>
                <AccordionTrigger>{item.q}</AccordionTrigger>
                <AccordionContent>{item.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  )
}
