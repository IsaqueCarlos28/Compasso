import { Notice } from '../../components/ui'
import { ScrollableRegion } from '../../components/ui/ScrollableRegion'

export function PrivacyPolicyPage() {
  return (
    <article className="card p-6 sm:p-8">
      <header className="space-y-3">
        <p className="text-xs font-bold tracking-[0.16em] text-[var(--muted)] uppercase">
          Documento legal
        </p>
        <h1 className="text-3xl">Compasso — Política de Privacidade</h1>
        <p className="text-sm text-[var(--muted)]">
          Versão 1.0 (rascunho) · Elaborado em 23/11/2026 · Vigência: [PREENCHER]
        </p>
      </header>

      <Notice variant="warning" title="Rascunho para revisão" className="mt-6">
        Política única, com seções por público (Professor, Visitante, Alunos e Responsáveis), conforme
        a decisão D-009. Construída a partir das Atividades 8, 9 e 10 e da atualização de retenção de
        23/11/2026. Trechos em [PREENCHER] dependem de definições pendentes (responsável legal,
        fornecedores e país de hospedagem, e-mail de contato). A Política de Segurança da Informação
        ainda será incorporada antes do lançamento. Revisão por advogado é condição para o
        lançamento. Apague este aviso na versão final.
      </Notice>

      <div className="mt-8 space-y-8 text-sm leading-7 text-[var(--text)]">
        <section className="space-y-3">
          <h2 className="text-xl">1. Quem somos e como ler esta Política</h2>
          <p>
            O Compasso é uma plataforma web para professores particulares de música gerirem alunos,
            agenda e financeiro e terem uma página pública de divulgação. O responsável pelo Compasso é
            [NOME OU RAZÃO SOCIAL], CNPJ [CNPJ, SE HOUVER], contato [E-MAIL DE PRIVACIDADE]. Nesta
            Política, “Compasso” é quem opera o sistema.
          </p>
          <p>
            Esta Política explica quais dados pessoais são tratados, para quê, por quanto tempo e quais
            são os seus direitos, conforme a Lei Geral de Proteção de Dados (LGPD). Procure a seção do
            seu caso:
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li>Professor → seção 3</li>
            <li>Visitante da página pública → seção 4</li>
            <li>Aluno ou Responsável → seções 5 e 6</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl">2. Quem decide sobre os dados (controlador e operador)</h2>
          <p>Sobre os dados da conta do Professor, o Compasso é o controlador.</p>
          <p>
            Sobre os dados dos Alunos e Responsáveis, o Professor é o controlador e o Compasso é o
            operador: trata esses dados só para o Professor dar suas aulas, conforme as instruções
            dele, e não os usa nem os compartilha para finalidades próprias.
          </p>
          <p>A página pública é conteúdo escrito e publicado pelo Professor.</p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl">3. Para o Professor: dados da sua conta</h2>
          <p>
            <strong>Dados que tratamos:</strong> e-mail e senha (guardada só como hash, nunca em texto
            puro); dados cadastrais e profissionais que você informa, como nome ou razão social, CNPJ,
            telefone/WhatsApp e canais de contato; o conteúdo da sua página pública; e o registro do
            seu aceite dos Termos e desta Política (versão, data e hora).
          </p>
          <p>
            <strong>Para quê:</strong> criar e manter sua conta, autenticar você, recuperar a senha,
            enviar avisos do sistema (inclusive de segurança), publicar sua página e cumprir obrigações
            legais. Base legal: execução do contrato (LGPD, art. 7º, V) e cumprimento de obrigação
            legal quando aplicável.
          </p>
          <p>
            <strong>Seus dados de aluno:</strong> os dados que você cadastra sobre Alunos e
            Responsáveis são de sua responsabilidade como controlador. Veja as seções 5 e 6 e os Termos
            de Uso (cláusulas 4 e 5).
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl">4. Para o Visitante da página pública</h2>
          <p>
            Você acessa a página sem cadastro e sem login, e não usamos cookies de rastreamento nem de
            publicidade. O sistema pode usar cookies técnicos de segurança (como o de proteção contra
            falsificação de requisições, CSRF), que não identificam você e não entram nas estatísticas.
            [CONFIRMAR: a Atividade 9 diz &quot;sem cookies&quot;, mas a SPEC da página pública usa
            esse cookie técnico no registro de visitas.]
          </p>
          <p>
            Medimos visitas e cliques no botão de WhatsApp de forma anônima: guardamos apenas a data e
            a hora, sem cookies de rastreamento, sem identificar você e sem armazenar seu IP nos dados
            de estatística. Usamos isso só para o Professor saber quantas pessoas visitam e clicam.
          </p>
          <p>
            Como em qualquer site, o servidor pode manter registros técnicos de acesso (como IP, data e
            hora), separados das estatísticas e sem uso para fins de anúncio ou perfil. [CONFIRMAR
            prazo e enquadramento com o advogado antes do lançamento (Marco Civil, art. 15).]
          </p>
          <p>
            Ao clicar no botão, abre-se uma conversa no WhatsApp com o número do Professor e uma
            mensagem pré-preenchida sem dados pessoais seus. A partir daí, o tratamento é do WhatsApp,
            conforme as políticas dele.
          </p>
          <p>
            A página não tem publicidade e não faz perfilamento de visitantes. Dados de alunos nunca
            aparecem nela.
          </p>
          <p>
            A página mostra nome ou razão social, CNPJ e contato do Professor, que são informações
            profissionais dele.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl">5. Para Alunos e Responsáveis</h2>
          <p>
            <strong>Quem trata seus dados:</strong> o seu professor, que os cadastrou para organizar as
            aulas. O Compasso apenas fornece o sistema. Você não tem conta no Compasso.
          </p>
          <p>
            <strong>Dados que podem ser cadastrados:</strong> do Aluno, nome, telefone/WhatsApp, data
            de nascimento, outros dados de contato, observações, histórico de aulas (com a observação
            de cada aula) (data e situação: dada, falta ou cancelada) e dados de pagamento (plano,
            valores, vencimentos, recebimentos e, se informada, a forma de pagamento); do Responsável
            de Aluno menor, nome, contato e, opcionalmente, a data em que foi informado sobre o
            tratamento dos dados.
          </p>
          <p>
            <strong>O que não pedimos:</strong> CPF, RG, dados de cartão ou de conta bancária. Os
            campos livres não devem receber dados sensíveis (saúde, religião etc.).
          </p>
          <p>
            <strong>Para quê:</strong> agendar aulas, cobrar, registrar pagamentos e entrar em contato.
            Base legal: execução do contrato entre Aluno (ou Responsável) e Professor (art. 7º, V), e
            cumprimento de obrigação legal na guarda dos registros de pagamento (art. 7º, II). Para
            menores, o tratamento observa o melhor interesse da criança e do adolescente (art. 14).
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl">6. Dados de menores, em linguagem simples</h2>
          <p>Se o aluno tem menos de 18 anos:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              o professor precisa anotar o nome e o contato do responsável, porque é com ele que a
              conversa sobre as aulas e os dados deve acontecer;
            </li>
            <li>guardamos só o que é necessário para as aulas e as cobranças;</li>
            <li>
              os dados do menor nunca aparecem na página pública e não são repassados a terceiros fora
              dessa finalidade;
            </li>
            <li>não há anúncios nem perfil de comportamento;</li>
            <li>
              o responsável pode pedir ao professor para ver, corrigir ou apagar os dados do menor
              (seção 9).
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl">7. Por quanto tempo guardamos os dados (retenção)</h2>
          <p>Os prazos abaixo são política do produto nesta versão, e não prazos legais universais.</p>
          <ScrollableRegion className="table-wrap" label="Prazos de retenção de dados">
            <table className="data-table">
              <caption className="sr-only">Prazos de retenção de dados</caption>
              <thead>
                <tr>
                  <th scope="col">Dado</th>
                  <th scope="col">Prazo</th>
                  <th scope="col">Como termina</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Dados cadastrais e histórico do Aluno</td>
                  <td>No máximo 2 anos após a inativação (limite máximo; pode ser antes)</td>
                  <td>Anonimização</td>
                </tr>
                <tr>
                  <td>Registros de pagamento (sem identificação após anonimização)</td>
                  <td>
                    5 anos: pagos, da confirmação do pagamento; cancelados, do cancelamento, quando
                    houver justificativa; pendentes não iniciam o prazo
                  </td>
                  <td>Exclusão</td>
                </tr>
                <tr>
                  <td>Conta do Professor, ao encerrar</td>
                  <td>
                    Anonimização ou remoção imediata; e-mail mantido só até a tentativa de envio da
                    confirmação
                  </td>
                  <td>Remoção</td>
                </tr>
                <tr>
                  <td>Alunos ao encerrar a conta</td>
                  <td>Anonimização imediata de todos os ainda identificáveis</td>
                  <td>Irreversível</td>
                </tr>
                <tr>
                  <td>Registro de aceite dos Termos</td>
                  <td>Apenas versão, data e hora</td>
                  <td>Conforme o registro mínimo</td>
                </tr>
                <tr>
                  <td>Cópias de segurança</td>
                  <td>Até 30 dias após a exclusão, até a rotação</td>
                  <td>Substituição das cópias</td>
                </tr>
              </tbody>
            </table>
          </ScrollableRegion>
          <p>
            A anonimização não pode ser desfeita. Ela remove nome, contatos, data de nascimento,
            observações, dados do responsável e textos livres, e mantém só registros históricos e
            financeiros mínimos, sem identificar a pessoa.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl">8. Com quem os dados são compartilhados e onde ficam</h2>
          <p>
            O Compasso não vende dados nem os repassa a terceiros fora das finalidades acima. Para
            funcionar, usa fornecedores que tratam dados em nosso nome:
          </p>
          <ScrollableRegion className="table-wrap" label="Fornecedores e tratamento de dados">
            <table className="data-table">
              <caption className="sr-only">Fornecedores e tratamento de dados</caption>
              <thead>
                <tr>
                  <th scope="col">Fornecedor</th>
                  <th scope="col">Para quê</th>
                  <th scope="col">País de hospedagem ou armazenamento</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>[BANCO DE DADOS, ex.: Supabase]</td>
                  <td>Banco de dados</td>
                  <td>[PREENCHER]</td>
                </tr>
                <tr>
                  <td>[HOSPEDAGEM DO BACK-END E DO FRONT-END]</td>
                  <td>Hospedagem da aplicação</td>
                  <td>[PREENCHER]</td>
                </tr>
                <tr>
                  <td>Resend (provedor de e-mail previsto no projeto)</td>
                  <td>Envio de e-mails do sistema (sem dados de alunos)</td>
                  <td>[PREENCHER]</td>
                </tr>
              </tbody>
            </table>
          </ScrollableRegion>
          <p>
            [Preencher conforme os fornecedores efetivamente usados no lançamento.] Se algum tratar
            dados fora do Brasil, a transferência internacional seguirá uma das hipóteses do art. 33 da
            LGPD, e o país será informado aqui. Dados também podem ser fornecidos a autoridades quando
            houver ordem judicial ou obrigação legal.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl">9. Seus direitos e como exercê-los</h2>
          <p>
            Você pode pedir confirmação do tratamento, acesso, correção, portabilidade, eliminação ou
            anonimização, informação sobre compartilhamento e revogação de consentimento, nos termos do
            art. 18 da LGPD. O atendimento é gratuito.
          </p>
          <p>
            <strong>Aluno ou Responsável:</strong> faça o pedido ao Professor, que é o controlador. Ele
            confirma sua identidade e usa o sistema para exportar (CSV), corrigir, excluir ou
            anonimizar. Registros de pagamento de guarda obrigatória são mantidos sem identificação,
            pelo prazo da seção 7.
          </p>
          <p>
            <strong>Professor:</strong> use as funções da conta (editar dados, exportar, encerrar a
            conta) ou escreva para [E-MAIL DE PRIVACIDADE].
          </p>
          <p>
            Dúvidas sobre o Compasso ou reclamações: o mesmo e-mail. Você também pode recorrer à
            Autoridade Nacional de Proteção de Dados (ANPD).
          </p>
          <p>
            Contato de privacidade do Compasso: [NOME DO RESPONSÁVEL DE PRIVACIDADE], [E-MAIL]. [Este
            é o responsável de privacidade do projeto, ponto de contato operacional, e não o encarregado
            formal da LGPD, que só será exigido se o Compasso perder o enquadramento como agente de
            pequeno porte.]
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl">10. Segurança e incidentes</h2>
          <p>
            Usamos medidas técnicas e administrativas para proteger os dados: comunicação por HTTPS,
            senhas com hash e salt, isolamento dos dados de cada Professor (um Professor nunca vê dados
            de outro), controle de acesso no servidor, validação das entradas e confirmação de senha em
            operações críticas. E-mails do sistema não contêm dados de alunos. [A Política de Segurança
            da Informação será incorporada antes do lançamento.]
          </p>
          <p>
            Em caso de incidente de segurança com risco ou dano relevante, o Compasso avisa o Professor
            por e-mail em até 24 horas após tomar conhecimento do fato, para que ele comunique a ANPD e
            os titulares no prazo de 3 dias úteis. Quando o incidente atingir os dados da conta do
            Professor, o Compasso comunica a ANPD e o Professor nos prazos da regulamentação.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl">11. Mudanças nesta Política</h2>
          <p>
            Esta Política tem número de versão e data. Mudanças relevantes serão comunicadas ao
            Professor por e-mail e publicadas nesta página. [Alinhar com a cláusula 12 dos Termos de
            Uso: o MVP implementa apenas o aceite inicial.]
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl">12. Contato</h2>
          <p>[NOME OU RAZÃO SOCIAL] · [CNPJ] · [E-MAIL DE PRIVACIDADE]</p>
        </section>
      </div>
    </article>
  )
}
