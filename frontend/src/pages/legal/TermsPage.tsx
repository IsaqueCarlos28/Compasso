import { Notice } from '../../components/ui'

export function TermsPage() {
  return (
    <article className="card p-6 sm:p-8">
      <header className="space-y-3">
        <p className="text-xs font-bold tracking-[0.16em] text-[var(--muted)] uppercase">
          Documento legal
        </p>
        <h1 className="text-3xl">Compasso — Termos de Uso</h1>
        <p className="text-sm text-[var(--muted)]">
          Versão 1.0 (rascunho) · Elaborado em 23/11/2026 · Vigência: [PREENCHER]
        </p>
      </header>

      <Notice variant="warning" title="Rascunho para revisão" className="mt-6">
        Texto montado a partir das Atividades 8, 9 e 10, das decisões D-009 e D-016 e da atualização
        de retenção de 23/11/2026. Trechos em [PREENCHER] dependem de definições que a equipe ainda
        não fechou (responsável legal pelo Compasso, hospedagem, e-mail de contato, foro). A revisão
        por advogado é condição para o lançamento (RL05). Apague este aviso na versão final.
      </Notice>

      <div className="mt-8 space-y-8 text-sm leading-7 text-[var(--text)]">
        <section className="space-y-3">
          <h2 className="text-xl">1. Quem somos e o que é o Compasso</h2>
          <p>
            O Compasso é uma plataforma web de apoio à rotina de professores particulares de música.
            Ele reúne cadastro de alunos, agenda de aulas, controle financeiro administrativo e uma
            página pública de divulgação do professor, com botão de contato por WhatsApp.
          </p>
          <p>Nestes Termos:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong>Compasso</strong> é [NOME OU RAZÃO SOCIAL DO RESPONSÁVEL LEGAL], inscrito no
              CNPJ sob o nº [CNPJ, SE HOUVER], que opera o sistema. Contato: [E-MAIL DE CONTATO].
            </li>
            <li>
              <strong>Professor</strong> é a pessoa que cria uma conta e usa a área administrativa.
            </li>
            <li>
              <strong>Aluno</strong> é a pessoa cujos dados o Professor cadastra para dar aulas.
              Alunos não têm conta, login nem área própria no Compasso.
            </li>
            <li>
              <strong>Responsável</strong> é o responsável legal de um Aluno menor de 18 anos.
            </li>
            <li>
              <strong>Visitante</strong> é quem acessa a página pública de um Professor.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl">2. Aceite destes Termos</h2>
          <p>
            <strong>2.1.</strong> Ao criar a conta, você declara que leu e aceita estes Termos e a
            Política de Privacidade. No primeiro acesso, o sistema pede o aceite e registra a versão,
            a data e a hora dele. Sem o aceite, você só pode ler os documentos, sair da conta ou
            escolher “Não aceito: encerrar conta”, que leva ao encerramento com exportação dos seus
            dados (cláusula 10).
          </p>
          <p>
            <strong>2.2.</strong> Estes Termos e a Política de Privacidade ficam em páginas públicas,
            com links nas telas de login, cadastro e aceite e no rodapé da página pública, e podem ser
            lidos antes de você informar e-mail e senha.
          </p>
          <p>
            <strong>2.3.</strong> O Compasso é destinado a pessoas maiores de 18 anos, capazes de
            contratar. [CONFIRMAR COM A EQUIPE E O ADVOGADO]
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl">3. Conta do Professor</h2>
          <p>
            <strong>3.1.</strong> Cada conta tem um único usuário, o Professor. A conta é individual e
            não pode ser compartilhada.
          </p>
          <p>
            <strong>3.2.</strong> O cadastro exige e-mail e senha. O acesso só é liberado depois que
            você confirma o e-mail pelo link enviado. O e-mail cadastrado é o canal oficial de avisos
            do Compasso para você, inclusive avisos de incidente de segurança. Mantenha-o atualizado.
          </p>
          <p>
            <strong>3.3.</strong> Por segurança, após 5 tentativas seguidas de login inválidas o
            acesso fica bloqueado por 15 minutos, e a sessão expira após 30 minutos de inatividade.
            Operações críticas (exportar dados de aluno, excluir ou anonimizar aluno e encerrar a
            conta) pedem a senha de novo.
          </p>
          <p>
            <strong>3.4.</strong> Você é responsável por guardar sua senha, por não a compartilhar e
            pelas ações feitas na sua conta. Avise o Compasso sem demora se suspeitar de uso indevido.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl">4. Uso aceitável</h2>
          <p>Ao usar o Compasso, você se compromete a:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              usar os dados dos Alunos somente para as aulas (agendar, cobrar e contatar), e não para
              outras finalidades;
            </li>
            <li>
              coletar dos Alunos apenas o necessário e não registrar dados pessoais sensíveis (como
              saúde ou religião) nas observações, salvo quando houver necessidade e base legal
              adequada;
            </li>
            <li>
              cadastrar, para todo Aluno menor de 18 anos, o nome e o contato do Responsável;
            </li>
            <li>
              publicar na página pública apenas conteúdo verdadeiro, seu ou que você tenha autorização
              para usar;
            </li>
            <li>
              não tentar acessar dados de outro Professor, burlar controles de segurança, sobrecarregar
              o sistema ou usá-lo para fins ilícitos.
            </li>
          </ul>
          <p>
            O Compasso pode suspender o acesso em caso de uso que viole estes Termos ou a lei, avisando
            você pelo e-mail da conta sempre que possível.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl">5. Papéis na proteção de dados (LGPD)</h2>
          <p>
            <strong>5.1. Dados dos Alunos e Responsáveis.</strong> O Professor é o controlador: decide
            por que e como esses dados são usados. O Compasso é o operador: trata os dados apenas
            conforme as instruções do Professor, por meio das funções do sistema, e não usa nem
            compartilha dados de Alunos para finalidades próprias.
          </p>
          <p>
            <strong>5.2. Dados da conta do Professor.</strong> O Compasso é o controlador, e a Política
            de Privacidade informa quais dados trata e para quê.
          </p>
          <p>
            <strong>5.3.</strong> Os pedidos de Alunos e Responsáveis sobre seus dados (acesso,
            correção, exclusão etc.) chegam ao Professor, que os atende pelas funções de exportação,
            edição e anonimização do sistema. O Compasso não cobra por essas funções.
          </p>
          <p>
            <strong>5.4.</strong> Cabe ao Professor confirmar a identidade de quem pede os dados antes
            de exportá-los e informar o Responsável de Aluno menor sobre o tratamento dos dados.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl">6. Financeiro: controle administrativo</h2>
          <p>
            <strong>6.1.</strong> O Compasso não processa pagamentos nem transações. O Professor define
            o plano do Aluno, o sistema cria as cobranças e calcula os atrasos, e o Professor registra
            a baixa ou o cancelamento. Cada ação apenas muda a situação da cobrança no sistema. O
            sistema não guarda dados de cartão nem de conta bancária.
          </p>
          <p>
            <strong>6.2.</strong> O Compasso não emite nota fiscal. Continuam sendo do Professor, e não
            do Compasso, o registro das receitas, a emissão de documento fiscal quando a regra exigir e
            a guarda dos documentos fiscais pelo prazo legal. O sistema permite exportar o registro
            mensal de recebimentos para apoiar esse controle, sem substituir o contador.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl">7. Página pública e conteúdo do Professor</h2>
          <p>
            <strong>7.1.</strong> A página pública é aberta e não exige cadastro do Visitante. O
            Professor escolhe o que publicar e só publica depois de ver a prévia e aprovar as
            alterações.
          </p>
          <p>
            <strong>7.2.</strong> O Professor é o único responsável pelo conteúdo que publica: texto,
            valores, contatos, modalidades e ofertas. Ao ligar a chave “mostrar valores na página”, ele
            declara que as informações são verdadeiras e está ciente de que ofertas feitas na página o
            obrigam (por exemplo, uma aula experimental).
          </p>
          <p>
            <strong>7.3.</strong> A página mostra nome ou razão social, CNPJ e contato do Professor.
            Dados de Alunos, inclusive menores, nunca aparecem nela.
          </p>
          <p>
            <strong>7.4.</strong> O Compasso hospeda a página que o Professor escreve, sem recomendar,
            ordenar ou impulsionar conteúdo e sem veicular anúncios. Conteúdo ilícito é removido
            mediante ordem judicial, sem prejuízo da remoção por notificação extrajudicial nos casos em
            que a lei a admite (por exemplo, ofensas à honra e imagens íntimas).
          </p>
          <p>
            <strong>7.5.</strong> Nesta versão não há envio de fotos nem de vídeos para a página
            pública. Se o recurso for criado, estes Termos serão atualizados com as regras de
            autorização de imagem e de direitos autorais.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl">8. Retenção e eliminação de dados (cláusula em destaque)</h2>
          <p>Os prazos abaixo são política do produto para esta versão, e não prazos legais universais.</p>
          <p>
            <strong>8.1. Registros de pagamento:</strong> 5 anos, sem identificação do Aluno depois da
            anonimização. O prazo conta da confirmação efetiva do pagamento (cobranças pagas) ou do
            cancelamento (cobranças canceladas, quando ainda houver justificativa para guardar).
            Cobrança pendente não inicia o prazo enquanto estiver pendente: guarda-se apenas o
            necessário para representar a obrigação. Ao final do prazo, os registros são excluídos.
          </p>
          <p>
            <strong>8.2. Dados cadastrais e histórico dos Alunos:</strong> no máximo 2 anos depois da
            inativação do Aluno, como limite máximo. Os dados podem ser anonimizados antes, inclusive a
            pedido do Professor.
          </p>
          <p>
            <strong>8.3. Anonimização de Aluno:</strong> o Professor pode anonimizar ou excluir os
            dados de um Aluno a pedido. A anonimização esvazia nome, telefone, e-mail, data de
            nascimento, observações e dados do Responsável e apaga textos livres de aulas e cobranças.
            Permanecem, sem identificação, o histórico de aulas, os planos e as cobranças (datas,
            valores e situação), para preservar os registros de pagamento de guarda obrigatória. A
            anonimização não pode ser desfeita. Antes dela, o Professor pode exportar os dados do
            Aluno.
          </p>
          <p>
            <strong>8.4. Cópias de segurança:</strong> dados excluídos podem permanecer nas cópias de
            segurança por até 30 dias, até a rotação delas. [CONFIRMAR: a rotina de backup ainda não
            está definida no repositório; o prazo de 30 dias vem da Atividade 10 e depende do
            provedor.]
          </p>
          <p>
            <strong>8.5. Aceites:</strong> guardamos apenas a versão do documento aceito e a data e a
            hora do aceite.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl">9. Segurança e incidentes</h2>
          <p>
            <strong>9.1.</strong> O Compasso adota medidas técnicas e administrativas de segurança,
            entre elas senhas armazenadas com hash, comunicação por HTTPS, isolamento dos dados de cada
            Professor e validação de entradas. Nenhum sistema é totalmente imune a falhas.
          </p>
          <p>
            <strong>9.2.</strong> Se o Compasso tomar conhecimento de um incidente de segurança que
            envolva dados de Alunos, avisará o Professor por e-mail em até 24 horas ([confirmar a
            redação do prazo com o advogado]), para que ele possa cumprir o prazo de 3 dias úteis
            perante a ANPD e os titulares. O sistema permite exportar a lista de Alunos afetados. Nos
            incidentes com dados da conta do Professor, o Compasso comunica a ANPD e o Professor nos
            prazos da regulamentação.
          </p>
          <p>
            <strong>9.3.</strong> Registros técnicos de acesso só são disponibilizados a terceiros
            mediante ordem judicial.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl">10. Encerramento da conta</h2>
          <p>
            <strong>10.1.</strong> Você pode encerrar a conta a qualquer momento, confirmando com a
            senha. Antes da confirmação, o sistema oferece a exportação dos dados em CSV (alunos
            ativos, inativos e anonimizados, planos e cobranças; a exportação não inclui a agenda como
            arquivo à parte, a página pública nem os registros de aceite).
          </p>
          <p>
            <strong>10.2.</strong> Ao concluir o encerramento: todos os Alunos ainda identificáveis,
            ativos ou inativos, são anonimizados imediatamente; seus dados pessoais de cadastro (nome
            ou razão social, CNPJ, telefone etc.) são anonimizados ou removidos; o e-mail é mantido
            apenas até a tentativa de envio da confirmação e removido em seguida; o hash da senha e
            demais credenciais são removidos; a página pública sai do ar; todas as sessões são
            encerradas. Ficam somente os registros financeiros mínimos, sem identificação, pelo prazo
            da cláusula 8.1, e o registro do aceite (cláusula 8.5), além de um registro técnico mínimo
            da conta, sem dados pessoais e definitivamente bloqueado para login.
          </p>
          <p>
            <strong>10.3.</strong> A anonimização do encerramento não pode ser desfeita. A exportação
            não a reverte.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl">11. Responsabilidade (cláusula em destaque)</h2>
          <p>
            <strong>11.1.</strong> O Compasso é uma ferramenta de apoio. O Professor é responsável pelo
            conteúdo que publica, pelas ofertas que faz, pelos dados que cadastra, pela cobrança e pelo
            recebimento das aulas, pelas obrigações fiscais e pela relação com seus Alunos e
            Responsáveis, inclusive a contratação das aulas, que ocorre fora do sistema (WhatsApp ou
            presencialmente).
          </p>
          <p>
            <strong>11.2.</strong> O Compasso se esforça para manter o sistema disponível, mas pode
            haver indisponibilidade, por manutenção ou por falha de terceiros. [LIMITAÇÃO DE
            RESPONSABILIDADE E NÍVEL DE SERVIÇO: DEFINIR COM O ADVOGADO. Em relação de consumo,
            cláusulas que excluam responsabilidade podem ser inválidas.]
          </p>
          <p>
            <strong>11.3.</strong> Nada nestes Termos limita direitos que a lei garante a você ou aos
            titulares de dados.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl">12. Mudanças nestes Termos</h2>
          <p>
            O Compasso pode atualizar estes Termos. Cada versão tem número e data, e a versão vigente
            fica na página pública. O Compasso avisará o Professor por e-mail com [30] dias de
            antecedência sobre mudanças relevantes. Se você não concordar, pode encerrar a conta com
            exportação dos dados (cláusula 10). [ATENÇÃO: o MVP só implementa o aceite inicial; o aviso
            prévio e o novo aceite por versão são M3 (RF46). Decidir se o aviso será feito manualmente
            ou se a redação será ajustada.]
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl">13. Contato</h2>
          <p>
            Dúvidas, solicitações e relatos de privacidade ou segurança: [E-MAIL DE CONTATO DO
            RESPONSÁVEL DE PRIVACIDADE].
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl">14. Lei aplicável e foro</h2>
          <p>
            Estes Termos seguem as leis do Brasil. Fica eleito o foro da comarca de [PREENCHER],
            ressalvado o foro do consumidor quando a lei o assegurar.
          </p>
        </section>
      </div>
    </article>
  )
}
