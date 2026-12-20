import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Termos de uso',
  description: 'Condições de uso da plataforma SELAH.',
}

const UPDATED_AT = '15 de dezembro de 2026'

export default function TermsPage() {
  return (
    <>
      <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Documento</p>
      <h1 className="mt-3">Termos de uso</h1>
      <p className="mt-4 text-[13px] text-muted-foreground">Última atualização: {UPDATED_AT}</p>

      <div className="mt-10 rounded-xl border border-sun/30 bg-sun/[0.06] px-5 py-4">
        <p className="!mt-0 text-[13px] leading-relaxed text-ink">
          <strong>Minuta sujeita a revisão jurídica.</strong> Este texto descreve com fidelidade o funcionamento da
          plataforma, mas precisa de validação por advogado antes do lançamento comercial. Os campos entre colchetes
          devem ser preenchidos com os dados da empresa responsável.
        </p>
      </div>

      <h2>1. Quem oferece o serviço</h2>
      <p>
        O SELAH é operado por <strong>[razão social]</strong>, inscrita no CNPJ sob o nº <strong>[CNPJ]</strong>, com
        sede em <strong>[endereço]</strong>. O contato oficial para assuntos relativos a estes termos é{' '}
        <strong>[e-mail de contato]</strong>.
      </p>

      <h2>2. O que o SELAH é</h2>
      <p>
        O SELAH é uma plataforma de conteúdo devocional cristão e de práticas espirituais em família, oferecida por
        assinatura. Reúne devocionais, jornadas de vários dias, atividades para fazer em casa, conteúdo infantil, um
        diário de oração privado e recursos de geração de conteúdo apoiados por inteligência artificial.
      </p>

      <h2>3. O que o SELAH não é</h2>
      <p>
        O conteúdo da plataforma é material de leitura e reflexão. Ele <strong>não substitui</strong> aconselhamento
        pastoral, acompanhamento psicológico, atendimento psiquiátrico ou qualquer forma de tratamento de saúde. Nada
        no SELAH é emitido como palavra em nome de Deus, nem como posição doutrinária de uma denominação específica.
      </p>
      <p>
        Se você está em sofrimento grave, procure um profissional de saúde ou uma liderança espiritual de sua
        confiança. Em situação de risco à vida, no Brasil, o CVV atende em 188, 24 horas por dia, gratuitamente.
      </p>

      <h2>4. Conta e elegibilidade</h2>
      <ul>
        <li>A conta é individual. Você é responsável por manter sua senha em sigilo.</li>
        <li>
          A conta deve ser criada por pessoa maior de 18 anos. Crianças e adolescentes usam a plataforma por meio da
          conta de um responsável, que decide o que fica acessível a cada perfil.
        </li>
        <li>
          Perfis infantis não têm login próprio, não recebem mensagens de outros usuários e não participam de nenhuma
          forma de chat aberto.
        </li>
      </ul>

      <h2>5. Planos, cobrança e cancelamento</h2>
      <ul>
        <li>
          Há um plano gratuito com acesso limitado e planos pagos com renovação mensal automática, nos valores
          informados na página de planos.
        </li>
        <li>
          O processamento dos pagamentos é feito pela Cakto, em página própria dela. Ao assinar, você é levado ao
          ambiente de pagamento da Cakto e informa ali os dados da compra. O SELAH não recebe, não processa e não
          armazena número de cartão, CPF ou telefone.
        </li>
        <li>
          O acesso ao plano pago é liberado somente após a confirmação do pagamento pelo provedor — e não a partir da
          tela de checkout.
        </li>
        <li>
          <strong>O cancelamento é feito em um clique</strong>, dentro do aplicativo, sem necessidade de contato com
          suporte, sem fluxo de retenção e sem perguntas obrigatórias. O acesso continua até o fim do período já pago.
        </li>
        <li>
          Em compras à distância, o Código de Defesa do Consumidor assegura o direito de arrependimento em até 7 dias
          corridos a partir da contratação, com devolução integral do valor.
        </li>
      </ul>

      <h2>6. Conteúdo gerado por inteligência artificial</h2>
      <p>
        Parte do conteúdo pode ser gerada sob demanda com apoio de inteligência artificial. Esse conteúdo é sempre
        identificado na interface. Antes de ser exibido, toda referência bíblica citada passa por verificação
        automática contra a lista de livros e capítulos do cânone; se alguma referência não for válida, a resposta
        inteira é descartada em vez de ser mostrada.
      </p>
      <p>
        Ainda assim, geração automática pode errar. O conteúdo gerado é material de apoio e deve ser lido com o mesmo
        senso crítico que você aplicaria a qualquer texto devocional. Se encontrar um erro, avise em{' '}
        <strong>[e-mail de contato]</strong>.
      </p>

      <h2>7. Texto bíblico e direitos autorais</h2>
      <p>
        Os textos bíblicos exibidos na plataforma provêm de edição em domínio público ou devidamente licenciada, com a
        atribuição indicada junto ao conteúdo. A plataforma não reproduz o texto integral de traduções protegidas sem
        licença. O conteúdo autoral do SELAH — devocionais, jornadas, atividades e roteiros — é protegido por direito
        autoral e licenciado a você para uso pessoal e familiar.
      </p>

      <h2>8. Uso aceitável</h2>
      <p>Ao usar o SELAH, você concorda em não:</p>
      <ul>
        <li>revender, redistribuir ou republicar o conteúdo da plataforma;</li>
        <li>compartilhar credenciais de acesso fora do seu núcleo familiar;</li>
        <li>tentar burlar limites de plano, cotas de geração ou controles de acesso;</li>
        <li>usar os recursos de geração para produzir conteúdo ilícito, abusivo ou enganoso.</li>
      </ul>

      <h2>9. Disponibilidade e alterações</h2>
      <p>
        O serviço é oferecido no estado em que se encontra, com esforço razoável de disponibilidade. Podemos alterar
        funcionalidades, conteúdo e preços; alterações de preço são comunicadas com antecedência mínima de 30 dias e
        só valem para os ciclos seguintes. Alterações relevantes nestes termos são comunicadas por e-mail e dentro do
        aplicativo.
      </p>

      <h2>10. Encerramento</h2>
      <p>
        Você pode encerrar a conta a qualquer momento. Podemos suspender ou encerrar contas em caso de violação destes
        termos, com aviso prévio sempre que possível. O tratamento dos seus dados após o encerramento está descrito na{' '}
        <a href="/privacidade">política de privacidade</a>.
      </p>

      <h2>11. Lei aplicável</h2>
      <p>
        Estes termos são regidos pela legislação brasileira. Fica eleito o foro do domicílio do consumidor para a
        solução de controvérsias, conforme o Código de Defesa do Consumidor.
      </p>
    </>
  )
}
