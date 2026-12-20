import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Política de privacidade',
  description: 'Como o SELAH trata dados pessoais, dados de crianças e registros de oração.',
}

const UPDATED_AT = '15 de dezembro de 2026'

export default function PrivacyPage() {
  return (
    <>
      <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Documento</p>
      <h1 className="mt-3">Política de privacidade</h1>
      <p className="mt-4 text-[13px] text-muted-foreground">Última atualização: {UPDATED_AT}</p>

      <div className="mt-10 rounded-xl border border-sun/30 bg-sun/[0.06] px-5 py-4">
        <p className="!mt-0 text-[13px] leading-relaxed text-ink">
          <strong>Minuta sujeita a revisão jurídica.</strong> O que está descrito aqui corresponde ao comportamento
          real do sistema. Os campos entre colchetes devem ser preenchidos com os dados do controlador antes do
          lançamento comercial.
        </p>
      </div>

      <h2>1. Controlador e encarregado</h2>
      <p>
        O controlador dos dados é <strong>[razão social]</strong>, CNPJ <strong>[CNPJ]</strong>. O encarregado pelo
        tratamento de dados pessoais (DPO) pode ser contatado em <strong>[e-mail do encarregado]</strong>.
      </p>

      <h2>2. Princípio que orienta o produto</h2>
      <p>
        O SELAH coleta o mínimo necessário para funcionar. Não há publicidade na plataforma, não há publicidade
        comportamental, não há venda de dados e não há perfilamento para anúncios. Em particular, não coletamos dados
        de crianças além do estritamente necessário para que um responsável organize o acesso em casa.
      </p>

      <h2>3. Dados que tratamos</h2>
      <h3>Dados de conta</h3>
      <ul>
        <li>nome, e-mail e senha (armazenada apenas como hash, nunca em texto);</li>
        <li>data de criação da conta e registros de acesso, por segurança.</li>
      </ul>

      <h3>Preferências declaradas no onboarding</h3>
      <ul>
        <li>composição da casa, objetivos espirituais, horário preferido de leitura e faixas etárias dos filhos;</li>
        <li>
          essas informações existem para personalizar as recomendações. Faixa etária é uma faixa, não uma data de
          nascimento.
        </li>
      </ul>

      <h3>Perfis de membros da família</h3>
      <ul>
        <li>
          apenas um nome ou apelido e uma faixa etária, informados pelo responsável. Não pedimos documento, data de
          nascimento, escola, endereço, foto obrigatória nem qualquer dado de contato de criança.
        </li>
      </ul>

      <h3>Uso do conteúdo</h3>
      <ul>
        <li>quais devocionais, jornadas e atividades foram concluídos, e quando;</li>
        <li>reflexões que você escreve ao concluir um devocional;</li>
        <li>registros de uso das gerações por IA (funcionalidade, modelo, contagem de tokens e custo estimado).</li>
      </ul>

      <h3>Dados de pagamento</h3>
      <ul>
        <li>
          são tratados pela Cakto, em página própria dela. O pagamento acontece fora do SELAH: cartão, CPF, telefone
          e endereço são informados por você diretamente à Cakto e não passam pelos nossos servidores. Não enviamos
          nenhum dado seu a ela — apenas o identificador do plano escolhido e um código aleatório, que serve só para
          ligar a compra à sua conta.
        </li>
        <li>
          De volta, recebemos a confirmação da cobrança. Guardamos dela os identificadores do pedido e da assinatura,
          o status, os valores, as datas e o meio de pagamento. Os dados pessoais do comprador que vêm nessa
          confirmação são descartados antes de qualquer gravação: eles ficam apenas no painel da Cakto.
        </li>
      </ul>

      <h2>4. Diário de oração</h2>
      <p>
        O diário de oração recebe tratamento diferente do resto da plataforma, porque é o registro mais sensível que
        você confia a ela.
      </p>
      <ul>
        <li>
          <strong>Todo registro nasce privado.</strong> Só você o vê. Compartilhar um pedido com a família é uma ação
          explícita, feita registro por registro.
        </li>
        <li>
          <strong>O painel administrativo não acessa o diário de oração.</strong> Essa restrição não é uma escolha de
          interface: o privilégio de leitura dessa tabela foi revogado do papel que o painel usa no banco de dados.
          Mesmo que a interface mudasse, o banco recusaria a consulta.
        </li>
        <li>Nenhum registro de oração é enviado para serviços de inteligência artificial.</li>
        <li>Excluir um registro o remove do banco de dados.</li>
      </ul>

      <h2>5. Inteligência artificial</h2>
      <p>
        Quando você solicita uma geração, enviamos ao provedor do modelo apenas o necessário: o tema que você digitou e
        as preferências gerais da família (objetivos e faixas etárias). <strong>Não enviamos</strong> seu nome, seu
        e-mail, os nomes dos membros da sua família, suas reflexões nem seus registros de oração.
      </p>
      <p>
        Guardamos o registro de que a geração aconteceu, para controle de cota e de custo. O provedor atualmente
        utilizado é o Google Gemini, sujeito às políticas de tratamento de dados do Google para a API utilizada.
      </p>

      <h2>6. Bases legais</h2>
      <ul>
        <li><strong>Execução de contrato</strong> (art. 7º, V da LGPD): conta, assinatura e entrega do conteúdo.</li>
        <li><strong>Consentimento</strong> (art. 7º, I): preferências de personalização e comunicações opcionais.</li>
        <li><strong>Obrigação legal</strong> (art. 7º, II): guarda de registros de acesso e documentos fiscais.</li>
        <li><strong>Legítimo interesse</strong> (art. 7º, IX): segurança da plataforma e prevenção a fraude.</li>
      </ul>

      <h2>7. Com quem compartilhamos</h2>
      <p>Apenas com operadores necessários ao funcionamento do serviço:</p>
      <ul>
        <li><strong>Supabase</strong> — banco de dados e autenticação;</li>
        <li><strong>Vercel</strong> — hospedagem da aplicação;</li>
        <li><strong>Cakto</strong> — processamento de pagamentos;</li>
        <li><strong>Google</strong> — API de inteligência artificial, nos limites descritos no item 5.</li>
      </ul>
      <p>
        Parte desses serviços processa dados fora do Brasil. A transferência internacional ocorre com base nas
        garantias previstas no art. 33 da LGPD.
      </p>

      <h2>8. Retenção</h2>
      <ul>
        <li>Dados de conta e conteúdo: enquanto a conta existir.</li>
        <li>Após a exclusão da conta: removidos em até 30 dias, salvo o que a lei obrigar a guardar.</li>
        <li>Registros de acesso: 6 meses, conforme o Marco Civil da Internet.</li>
        <li>Documentos fiscais: pelo prazo exigido pela legislação tributária.</li>
      </ul>

      <h2>9. Seus direitos</h2>
      <p>
        A LGPD garante a você confirmação do tratamento, acesso, correção, anonimização, portabilidade, eliminação,
        informação sobre compartilhamento e revogação do consentimento. Para exercer qualquer um deles, escreva para{' '}
        <strong>[e-mail do encarregado]</strong>. Respondemos em até 15 dias.
      </p>
      <p>
        Você também pode apagar seus registros de oração e editar seus dados de perfil diretamente no aplicativo, sem
        precisar falar com ninguém.
      </p>

      <h2>10. Segurança</h2>
      <ul>
        <li>Conexões cifradas em todo o tráfego.</li>
        <li>Senhas armazenadas apenas como hash.</li>
        <li>
          Isolamento entre famílias aplicado no banco de dados com Row Level Security: uma família não alcança os dados
          de outra, mesmo em caso de falha na aplicação.
        </li>
        <li>Chaves de serviço mantidas fora do código do cliente, somente no servidor.</li>
      </ul>
      <p>
        Nenhum sistema é imune. Em caso de incidente com risco relevante, comunicaremos os titulares afetados e a ANPD
        nos prazos previstos em lei.
      </p>

      <h2>11. Cookies</h2>
      <p>
        Usamos apenas cookies necessários: os que mantêm sua sessão autenticada. Não usamos cookies de publicidade nem
        de rastreamento entre sites.
      </p>

      <h2>12. Crianças e adolescentes</h2>
      <p>
        O acesso de crianças ocorre sempre sob a conta e a supervisão de um responsável, que define quais perfis
        existem e a que conteúdo cada um tem acesso. Não há chat aberto, não há mensagens entre usuários, não há
        publicidade e não há coleta de dados de contato de menores. A pontuação de quizzes infantis é apresentada na
        tela e não é enviada ao servidor.
      </p>

      <h2>13. Alterações</h2>
      <p>
        Alterações relevantes nesta política são comunicadas por e-mail e dentro do aplicativo, com antecedência
        razoável. A data no topo indica a última revisão.
      </p>
    </>
  )
}
