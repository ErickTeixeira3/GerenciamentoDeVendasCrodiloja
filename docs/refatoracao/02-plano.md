# Plano de refatoração do Crodiloja

**Data:** 2026-12-07
**Base:** commit `e08771e`, em produção desde o registro R-0003
**Branch de trabalho:** `refactor/arquitetura`
**Atualizações:** R-0006 (contenção executada), R-0007 (respostas do usuário e multi-loja obrigatório) e R-0008 (segunda rodada de respostas e expansões futuras)

**Documentos relacionados**

| Documento | Conteúdo |
|---|---|
| [01-diagnostico.md](01-diagnostico.md) | Estado atual, bugs (A1–A10, M1–M21), checklist de regressão com 203 IDs (§9) e inspeção da produção (§10) |
| [REGISTRO.md](REGISTRO.md) | O que foi feito, passo a passo. Só recebe entradas novas |
| [MAPA.md](MAPA.md) | Para onde vai cada trecho do código antigo |
| [AGENTS.md](../../AGENTS.md) | Regras obrigatórias para qualquer IA que trabalhe no projeto |

---

## 0. Como ler e manter este plano

### 0.1 Identificadores

| Prefixo | Significado | Onde fica |
|---|---|---|
| `D-xx` | Decisão tomada | §2.1 |
| `S-xx` | Suposição | §2.3 |
| `Q-xx` | Pergunta para você | §2.4 (respondidas) e §2.5 (em aberto) |
| `E-xx` | Expansão futura | §2.6 |
| `DoD-xx` | Critério de pronto ("100%") | §1 |
| `Fx-Tyy` | Tarefa `yy` da fase `x` | §7 |
| `M0xx` | Migração de dados | §6 |
| `RSK-xx` | Risco | §11 |
| `R-nnnn` | Entrada do registro | REGISTRO.md |
| `SHELL-01`, `PDVVEN-12`… | Funcionalidade do checklist de regressão | diagnóstico §9 |
| `A1`, `M5`… | Bug do diagnóstico | diagnóstico §5 |

### 0.2 Status das tarefas

Toda tarefa tem uma linha de status:
- `planejada`
- `em andamento`
- `concluída (R-nnnn)`
- `cancelada (R-nnnn)`
- `bloqueada (motivo)`

Quem concluir a tarefa atualiza o status no mesmo commit da entrega.

### 0.3 Como o plano muda

- O plano pode ser alterado. Toda alteração gera uma entrada no REGISTRO dizendo o que mudou e por quê.
- Uma decisão nova recebe o próximo número `D-xx`.
- Decisões antigas nunca são apagadas. Elas passam a dizer "substituída por D-yy".

---

## 1. Objetivo e Definição de Pronto

**Objetivo:** reestruturar o sistema inteiro (código, dados, segurança e operação) sem perder nenhuma função. O resultado precisa ser correto, seguro, testado, rápido e fácil de manter, dentro do plano gratuito do Firebase (Spark).

**"100%"** significa que todos os critérios abaixo estão cumpridos e comprovados. A refatoração só termina (F10) quando cada critério tiver sua evidência registrada no REGISTRO.

### Funcional
- **DoD-01** Os 203 itens do checklist (diagnóstico §9) foram verificados. Cada item está em uma de duas situações:
  - continua igual; ou
  - mudou por causa de uma decisão `D-xx` ou da correção de um bug do diagnóstico.

  Em ambos os casos, o item está ligado a um teste automatizado ou a um passo de teste de aceitação (UAT) aprovado por você. A ligação fica na matriz `04-matriz-verificacao.md`, criada em F0-T12.

### Dados
- **DoD-02** 100% dos documentos de produção seguem o schema v2 (§5). O script `npm run audit:schema` precisa terminar com 0 erros.
- **DoD-03** As invariantes do §5.3 estão verificadas: `npm run audit:invariantes` precisa terminar com 0 violações. Isso inclui o estoque bater exatamente com o razão de movimentos.
- **DoD-04** O app não tem nenhum código de compatibilidade com o formato v1: os mappers v1 ficam só nos scripts de migração. As coleções da raiz (v1) ficam arquivadas como somente leitura, sem uso pelo app (M015).
- **DoD-05** Backup e restauração estão automatizados e foram ensaiados: houve pelo menos uma restauração completa no emulador a partir de um backup de produção.

### Segurança
- **DoD-06** As regras do Firestore:
  - negam tudo por padrão;
  - isolam as lojas: nenhum membro de uma loja lê, lista ou altera dados de outra;
  - validam o schema e o papel do usuário na loja;
  - garantem o autor e o horário de cada escrita;
  - não permitem exclusão definitiva;
  - têm 100% de cobertura de testes no emulador.
- **DoD-07** Nenhuma conta acessa uma loja sem ser membro ativo dela, com papel definido. O cadastro de contas segue o desenho escolhido na Q-15. Contas desconhecidas foram removidas.
- **DoD-08** O App Check está aplicado (modo obrigatório) no Firestore e no Auth.
- **DoD-09** O Hosting envia os cabeçalhos de segurança (CSP e outros). O repositório e o histórico do git não têm segredos: a varredura com gitleaks dá 0 ocorrências.
- **DoD-10** A auditoria de cada loja fica numa coleção só de inclusão, com autor e horário garantidos pelas regras. Toda escrita de entidade gera uma entrada de auditoria no mesmo lote.

### Multi-loja
- **DoD-25** Cada loja só vê e altera os próprios dados (D-25):
  - todo acesso a dados passa pelo construtor de caminhos com `lojaId`, e o `check:caminhos` encontra 0 caminhos montados fora dele;
  - as regras são testadas para cada coleção × papel × operação, inclusive com um membro de outra loja, sempre negado;
  - o E2E com duas lojas na semente mostra que nada de uma aparece na outra, inclusive no cache local depois de trocar de conta;
  - uma loja criada pelo script da F8-T09 começa vazia e funciona de ponta a ponta.
- **DoD-26** Cada expansão marcada com "Preparar" no §2.6 tem seu ponto de encaixe no código e um teste que o usa. Exemplo: um produto com duas variantes passa por venda, estoque, edição e cancelamento nos testes de domínio.

### Arquitetura e código
- **DoD-11** As camadas seguem as regras do §4.3. O dependency-cruiser roda no CI e precisa dar 0 violações.
- **DoD-12** 100% de `src/` está em TypeScript `strict`, com `allowJs` desligado e nenhum `any` implícito.
- **DoD-13** Limites de tamanho e estilo:
  - nenhum componente passa de 300 linhas e nenhum outro módulo passa de 400;
  - não existe `style={{}}` com valor fixo;
  - nenhuma cor fica fora dos tokens de design.
- **DoD-14** Lint com 0 erros e 0 avisos. Prettier aplicado. O knip não encontra código morto.

### Testes
- **DoD-15** Cobertura e testes:
  - `domain/` e `shared/lib/` têm pelo menos 95% de cobertura de branches;
  - todo caso de uso de `data/` tem teste de integração no emulador;
  - os testes E2E dos fluxos críticos passam, inclusive o de venda sem rede.

### Desempenho e operação
- **DoD-16** O JavaScript carregado na abertura tem no máximo 250 kB com gzip. Hoje são 299 kB, num único bloco.
- **DoD-17** No pico estimado da escala-alvo (D-06), o consumo diário fica em no máximo 40% da cota do Spark (§10). A medição é feita pelo monitor de cota (F9-T08). Com mais de uma loja, vale o plano escolhido na Q-19.
- **DoD-18** O app abre e registra vendas sem rede. As vendas sincronizam quando a conexão volta, sem duplicar. Isso é comprovado por um teste E2E.
- **DoD-19** O app é um PWA instalável e tira pelo menos 90 no Lighthouse em Desempenho, Acessibilidade e Boas práticas.
- **DoD-20** Acessibilidade:
  - o axe não aponta nenhuma violação séria ou crítica;
  - todas as telas podem ser usadas só com o teclado;
  - os fluxos principais atendem a WCAG 2.2 AA.

### Documentação e aceite
- **DoD-21** Todo commit do refactor tem uma entrada `R-nnnn` no REGISTRO. O script `check:registro` confere isso no CI.
- **DoD-22** O MAPA tem 100% das linhas com status final, e não sobra nenhum arquivo legado em `src/components/` ou `src/services/`.
- **DoD-23** O README e os runbooks estão atualizados: deploy, rollback, backup e restauração, migração, incidente, usuários e papéis, criação de loja, convites, exportação e encerramento de loja.
- **DoD-24** Você fez o teste de aceitação final nos tablets e aprovou.

---

## 2. Decisões, suposições e perguntas

### 2.1 Decisões

A coluna "Origem" indica quem decidiu:
- **Usuário:** você decidiu.
- **IA (técnica):** decisão técnica da IA; você pode revisar.
- **IA (proposta):** vale enquanto você não se opuser.

| ID | Decisão | Origem | Afeta |
|---|---|---|---|
| D-01 | Toda a refatoração e todos os testes acontecem em ambiente isolado (emulador e homologação). Para a IA, a produção é somente leitura. Qualquer escrita em produção exige sua confirmação explícita, para aquela ação específica | Usuário | Tudo |
| D-02 | Tudo o que a IA puder fazer é responsabilidade da IA. Você fica só com o que exige você (§8) | Usuário | §8 |
| D-03 | O código que não estava commitado virou o baseline `e08771e`, publicado em produção (R-0003). `main` corresponde ao que está em produção | Usuário | §12 |
| D-04 | A refatoração acontece em `refactor/arquitetura`. Hotfixes de produção saem de `main` e voltam para a branch de refatoração | Usuário | §12 |
| D-05 | O projeto fica no plano **Spark**. Nada pode depender de Cloud Functions, Storage, PITR ou exportação gerenciada. Muda para o Blaze quando entrar a segunda loja (D-50) | Usuário | §3.4, §5, §10 |
| D-06 | Escala-alvo, por loja: 5 a 10 usuários simultâneos e 5 a 10 depósitos, sem degradação. Hoje são cerca de 3 e 3 | Usuário | §10 |
| D-07 | Estoque negativo continua permitido. O PDV não valida nem mostra estoque, só dá baixa | Usuário | PDVVEN-02, PDVVEN-26 |
| D-08 | O estoque por depósito passa a ser a **única fonte da verdade**, e o total é derivado dele. O ponto de partida é a conferência física que você fará antes da migração | Usuário e IA | A1, A2, A3, A4, M3, EST-* |
| D-09 | Os descontos se acumulam. O manual **soma** aos automáticos, e as promoções continuam acumulando. Cada promoção vale no máximo o valor dos seus itens, e o total nunca fica negativo | Usuário | PDVVEN-11, PDVVEN-13, PDVVEN-14, M6, M17 |
| D-10 | O desconto padrão da regra de origem passa a ser **automático** | Usuário | PDVVEN-15, REGRA-12 |
| D-11 | Os descontos são aplicados **em cascata**: cada um incide sobre o que sobrou da etapa anterior. A ordem está na D-31 | Usuário | §5.6, M17 |
| D-12 | É possível **desligar** os descontos automáticos numa venda, um a um ou todos de uma vez | Usuário | §5.6 |
| D-13 | **O histórico é imutável.** Preços, promoções e descontos gravados numa venda não mudam sem ação manual. O histórico e os KPIs usam só o que foi gravado na venda | Usuário | M11, VENHIS-03, VENHIS-05, VENHIS-07, VENHIS-10 |
| D-14 | **Edição de venda com o contexto da época:**<br>• as promoções são recalculadas como funcionavam na data da venda, perdendo ou ganhando desconto conforme a condição;<br>• um item novo entra com o preço da época;<br>• a taxa e o desconto da forma de pagamento são os da época;<br>• a comissão é recalculada | Usuário | A9, VENEDI-* |
| D-15 | **Edição de venda com troca de origem:** o estoque é devolvido ao depósito antigo e baixado do novo, e a comissão segue a regra da nova origem | Usuário | A9, VENEDI-13 |
| D-16 | Toda mudança gera uma entrada no REGISTRO.md e uma atualização no MAPA.md, no mesmo commit | Usuário | AGENTS.md |
| D-17 | O critério de encerramento é a Definição de Pronto (§1) | Usuário | F10 |
| D-18 | Método: refatorar preservando o comportamento, com testes de caracterização escritos antes. Correções e mudanças de regra entram em tarefas separadas, cada uma ligada ao seu ID | IA (técnica) | §7 |
| D-19 | Stack:<br>• TypeScript strict, Zustand, React Router (modo history) e Zod;<br>• Vitest, Testing Library, Playwright e rules-unit-testing;<br>• CSS Modules com tokens;<br>• dinheiro em centavos inteiros | IA (técnica) | §4.5 |
| D-20 | **Offline primeiro:**<br>• o Firestore usa cache persistente;<br>• a venda funciona sem rede, com o id gerado no aparelho;<br>• edição e cancelamento exigem conexão e usam controle de concorrência otimista (`versao`), validado também pelas regras | IA (técnica) | A6, M1, M2, §4.6 |
| D-21 | Imagens no Spark:<br>• a foto fica num documento próprio (`FotosProdutos`) e o produto guarda só uma miniatura;<br>• um adapter permite trocar para o Storage se um dia houver Blaze | IA (técnica) | M18, PROD-17 |
| D-22 | **Substituída pela D-27.** Papéis por custom claim (`admin`, `vendedor`), atribuídos por script. O cadastro público fica desligado. A matriz de permissões depende de Q-03 | IA (técnica) e Usuário (matriz) | A10, §5.5 |
| D-23 | **Substituída pela D-32.** Os seeds (promoções padrão e produtos de teste) só existem fora de produção | IA (proposta) | A7, M21, PDVCAT-08, REGRA-20, REGRA-22 |
| D-24 | O estado das telas é preservado: carrinho, filtros e formulários sobrevivem à troca de aba, e o carrinho sobrevive ao recarregamento (rascunho local em cada aparelho) | IA (proposta), aceita pelo usuário (P-2) | M7, SHELL-10, VENHIS-13 |
| D-25 | **Multi-loja, obrigatório.** O sistema atende várias lojas, e cada uma só lê e altera os próprios dados: produtos, estoque, vendas, preços, configurações e equipe. O isolamento é garantido no servidor, pelas regras, e não só na tela. O código é preparado para isso desde a F3 | Usuário | Tudo, §4.7 |
| D-26 | **Como as lojas ficam separadas:**<br>• um único projeto Firebase, com os dados de cada loja em `Lojas/{lojaId}/…`;<br>• um único módulo monta os caminhos (`data/firebase/caminhos.ts`);<br>• nenhuma consulta atravessa lojas, a não ser a busca das participações da própria conta.<br>Confirmada pelo usuário (Q-13) | IA (técnica) e Usuário | §4.7, §5, F3-T08 |
| D-27 | **Substituída pela D-45.** **Papéis por loja:** `admin`, `gerente` e `vendedor`, gravados em `Lojas/{lojaId}/Membros/{uid}` e lidos pelas regras. Uma conta pode participar de mais de uma loja, com papéis diferentes. Substitui a D-22 | Usuário (papéis) e IA (mecanismo) | §5.5, F6-T06, F8 |
| D-28 | **Substituída pela D-46.** **O que o vendedor faz** (§5.5):<br>• registra vendas e edita ou cancela as que ele mesmo registrou;<br>• ajusta, repõe e transfere estoque;<br>• dá desconto manual e desliga descontos automáticos.<br>**O que ele não faz:**<br>• criar origens;<br>• ver custo ou lucro;<br>• mexer em produtos, depósitos, categorias, coleções, preços, promoções ou pagamentos.<br>O papel do gerente é a proposta da Q-14 | Usuário (Q-03) | §5.5, F8-T03 |
| D-29 | **Custo escondido de verdade** (Q-03 f, opção b):<br>• o custo fica em `ProdutosCustos`, que só gerente e admin leem;<br>• a venda não guarda custo;<br>• o lucro é calculado na leitura, por quem pode ver custo, com o custo vigente na data da venda | Usuário e IA | §5.2, §5.6, F7-T06 |
| D-30 | **Lucro**, em todo o sistema: `total − custo − taxa − comissão`. O total já desconta todos os descontos: promoções, regra da origem, forma de pagamento e manual. O "Lucro %" do card do produto continua sendo a margem do produto | Usuário (Q-02) | §5.6, F7-T06 |
| D-31 | **Ordem da cascata:** promoções → desconto padrão da regra da origem → desconto da forma de pagamento → desconto manual | Usuário (Q-01) | §5.6, F7-T01 |
| D-32 | **Seeds:**<br>• os botões "Carregar Produtos de Teste" e "Carregar Promoções Padrões" deixam de existir em todos os ambientes;<br>• dados de exemplo só entram por script, fora da produção.<br>Substitui a D-23 | Usuário (P-1) | F1-T02 |
| D-33 | O estoque só aceita números inteiros | Usuário (Q-10) | §5.1, §5.2 |
| D-34 | A coleção `Eventos` passa a se chamar `Origens`, com os mesmos IDs | Usuário (Q-06) | M004 |
| D-35 | **Dados de teste:** exclusão lógica na produção e cópia ativa na homologação.<br>• São a origem e a regra "evento teste", as 2 vendas de teste e o depósito "Testes".<br>• As 6 unidades do depósito "Testes" ficam zeradas na produção | Usuário (Q-05) | M008, M014, F0-T06 |
| D-36 | As 97 vendas antigas sem depósito recebem o depósito padrão na migração, sem mexer no estoque. Substitui a S-07 | Usuário | M012, F7-T04 |
| D-37 | As 3 promoções "Combo" são dados válidos e continuam valendo | Usuário (Q-09) | M010, F1-T02 |
| D-38 | **Contas:**<br>• as 3 contas da equipe são admin da loja Crodiloja;<br>• a conta `fir…` fica desabilitada até ser excluída na F8-T07;<br>• os ajustes de estoque de 28/11 ficam como estão.<br>Os papéis foram revistos pela D-45 (Q-24) | Usuário (Q-04, Q-07, Q-08) | R-0006, M002 |
| D-39 | A homologação `crodiloja-hml` fica no plano Spark, sem custo e sem tocar na produção | Usuário (Q-11) | F0-T08 |
| D-40 | **Repositório:**<br>• continua público por enquanto;<br>• a branch da refatoração pode ir para o GitHub;<br>• backups, sementes, segredos e e-mails completos nunca vão;<br>• uma revisão completa de segurança fecha o projeto (F10-T07) | Usuário (Q-12) | §12, F10-T07 |
| D-41 | **Sistema de contas melhor**, pedido junto com a C-1: convites, cadastro e recuperação de senha. Detalhado na D-48 | Usuário | F8-T11 |
| D-42 | **Migração por cópia:**<br>• os dados da raiz (v1) são copiados e transformados para `Lojas/crodiloja/…` (v2);<br>• a raiz fica congelada, como arquivo e como caminho de reversão;<br>• a partir da F6, o app só conhece o formato v2, sem leitura dupla | IA (técnica) | §6, F6 |
| D-43 | **Estoque num documento por depósito:**<br>• `Estoques/{depositoId}.porVariante` (D-51), com incrementos atômicos;<br>• a baixa de estoque fica dentro da própria venda;<br>• uma venda grava 3 documentos (venda, depósito e auditoria), qualquer que seja o número de itens.<br>Resultado: menos cota e menos verificações nas regras | IA (técnica) | §5.2, §10, RSK-15 |
| D-44 | **Configuração global separada da loja:**<br>• `Sistema/app` guarda o que vale para todos, como a versão mínima do app;<br>• `Lojas/{lojaId}` guarda o perfil da loja: nome, situação, fuso, moeda e marca | IA (técnica) | §5.2, F4-T03 |
| D-45 | **Papéis.** Substitui a D-27.<br>• `admin` é papel da plataforma: acessa todas as lojas, cria e suspende lojas e cria o primeiro gerente de cada uma;<br>• `gerente` administra tudo de uma loja, inclusive equipe, pagamentos, auditoria e exportação;<br>• `vendedor`, conforme a D-46.<br>Uma conta pode participar de várias lojas, com papéis diferentes | Usuário (Q-14, Q-17) e IA (mecanismo) | §5.5, F6-T06, F8 |
| D-46 | **Vendedor.** Substitui a D-28.<br>• registra vendas e edita ou cancela **qualquer** venda da loja, sem prazo;<br>• ajusta, repõe e transfere estoque;<br>• dá desconto manual e desliga descontos automáticos.<br>Não cria origens, não vê custo nem lucro e não mexe em produtos, depósitos, categorias, coleções, preços, promoções, pagamentos nem equipe | Usuário | §5.5, F7-T04 |
| D-47 | **Permissões por ação:** o código e as regras perguntam "pode fazer X?" (`venda.editar`, `estoque.ajustar`…), nunca "é gerente?". A tabela papel → ações fica num lugar só (`domain/acesso`) e é espelhada nas regras, com teste de paridade. Um papel novo ou personalizado vira só uma linha nova | IA (técnica) | §5.5, F2-T11, E-19 |
| D-48 | **Contas e convites:**<br>• nem toda pessoa precisa de conta própria; contas compartilhadas são aceitas, e a venda registra a conta que vendeu;<br>• admin e gerente convidam pelo e-mail para uma loja;<br>• existe "esqueci minha senha", enviado pelo próprio Firebase | Usuário (Q-15) | F8-T11 |
| D-49 | **Pronto para clientes pagantes** (Q-16): a parte técnica fica preparada para cobrar.<br>• situação da loja (`ativa`, `em_teste`, `suspensa`, `encerrada`), aplicada pelas regras;<br>• plano e recursos por loja, para ligar e desligar funções;<br>• exportação e encerramento de loja;<br>• aceite dos termos de uso e da política de privacidade registrado;<br>• backups e PITR no Blaze.<br>A cobrança em si fica para depois (E-16) | Usuário e IA | §5.2, F8-T10, F8-T12, F8-T13 |
| D-50 | **Blaze quando entrar a segunda loja** (Q-19). Até lá, nada depende de Cloud Functions. Os serviços externos ficam atrás de interfaces, para que convites, cobrança e nota fiscal possam rodar no servidor depois, sem mudar telas | Usuário e IA | §4.2, D-05 |
| D-51 | **Variações de produto** (Q-22):<br>• todo produto tem pelo menos uma variante;<br>• estoque, custo, código de barras e itens de venda apontam para a variante;<br>• o produto simples tem uma variante única, com o mesmo id do produto, e a tela não mostra variação até o recurso existir | Usuário e IA | §5.2, M006, M012 |
| D-52 | **Cliente e nota fiscal**, só preparados (Q-21): a venda ganha `clienteId` e `documentoFiscal` vazios; a coleção `Clientes` e a interface `EmissorFiscal` ficam reservadas. A emissão vai exigir o Blaze e um serviço de emissão | Usuário e IA | §5.2, E-01, E-02 |
| D-53 | **Marca e temas** (Q-23):<br>• o sistema tem um nome geral (Q-25);<br>• cada loja escolhe as cores entre opções básicas;<br>• todas as cores, espaçamentos e fontes são variáveis (tokens);<br>• o layout vai ser redesenhado em breve, então a refatoração não investe em design | Usuário | F5-T01, Q-26 |
| D-54 | **Um projeto, lojas independentes** (Q-13, Q-18): confirma a D-26. Lojas de clientes diferentes não compartilham nada | Usuário | §4.7 |
| D-55 | **Pagamento:** uma forma só por venda, como hoje (Q-20). O modelo guarda `pagamentos[]` com um item, para permitir divisão no futuro sem migração (E-03) | Usuário e IA | §5.2 |

### 2.2 Correção dos bugs do diagnóstico

**Política**
- Os itens classificados como bug no diagnóstico (§5) **serão corrigidos**.
- Cada correção é uma tarefa própria, com teste que reproduz o bug antes e prova a correção depois.
- O que era **[DECIDIR]** no checklist segue a decisão correspondente.

| Bug | Correção | Tarefa |
|---|---|---|
| A1, A2 | Estoque v2: o mapa por depósito completo é a fonte da verdade e o total é a soma dele | M008, F7-T07 |
| A3 | Depósito padrão guardado em um único campo de configuração. Trocar o padrão não move estoque. Excluir um depósito exige saldo zero ou transferência | M001, F7-T07 |
| A4 | O formulário de produto deixa de gravar estoque. O estoque fica em `Estoques` e só muda por incremento | F7-T08 |
| A5 | A origem atual é validada na store de sessão. Acaba a closure obsoleta | F1-T03 e F4-T01 |
| A6 | Venda offline: id gerado antes, um único lote e nenhuma leitura antes de gravar | F3-T04 e F9-T05 |
| A7 | O auto-seed e os botões de seed são removidos (D-32) | F1-T02 |
| A8 | Enter não envia mais o formulário de edição. Salvar só pelo botão | F1-T04 |
| A9 | Edição de venda recalculada com o contexto da época (D-14, D-15) | F7-T04 |
| A10 | Contenção feita no R-0006. Segurança completa nas regras v2 multi-loja e na F8 | F1-T01, F6-T06 e F8 |
| M1, M2 | O status da venda e a `versao` são verificados em transação. Botão travado durante a operação | F1-T06, F3-T04 e F7-T05 |
| M3 | Estoque só muda por incremento. "Definir estoque" roda em transação | F3-T04 e F7-T07 |
| M4 | O id da regra é o id da origem, então só pode existir uma regra por origem | M009 |
| M5 | O rótulo do desconto de pagamento passa a ler o formato atual | F1-T07 |
| M6 | O manual soma ao automático e nunca é sobrescrito | F7-T01 e F7-T02 |
| M7 | Router e stores. O estado das telas é preservado | F4-T01 e F4-T02 |
| M8 | Listeners passam a ter os estados carregando, pronto e erro. Erro vira aviso na tela | F1-T08 e F3-T03 |
| M9 | Corrigir os nomes das funções de "Limpar filtros" | F1-T05 |
| M10 | O carrinho fica travado enquanto a venda é gravada. O reducer descarta só a venda enviada | F5-T03 |
| M11 | Histórico e KPIs usam o que foi gravado na venda. Com filtro, somam só os itens que casam | F7-T06 |
| M12 | Os formulários são iniciados uma vez por entidade e não são reiniciados pelos snapshots | F5-T04 e F5-T06 |
| M13 | "Sem categoria" passa a ter um único significado. Produto novo começa sem categoria | F7-T09 |
| M14 | O depósito padrão fica em um único campo | M001 e F7-T07 |
| M15 | Ids guardados no aparelho são validados ao carregar | F4-T01 |
| M16 | A edição inline é cancelada ao trocar de depósito | F5-T05 |
| M17 | A cascata impede passar de 100%: dois descontos de 60% resultam em 84% | F7-T01 |
| M18 | Foto num documento separado e auditoria numa coleção própria | M007 e M013 |
| M19 | Na edição: preço da época, estoque do depósito certo e produto inativo sinalizado | F7-T04 |
| M20 | Diálogos de confirmação passam a usar fila | F4-T03 |
| M21 | O botão de seed é removido; dados de exemplo só entram por script (D-32) | F1-T02 |
| Baixa | Validações, moeda, rótulos, acessibilidade e lote acima de 500 | F2-T01, F3-T04, F5-T02, F7-T10 e F9-T07 |

### 2.3 Suposições

O usuário validou as suposições em 2026-12-07 ("o resto ok"), com uma exceção: a S-07 virou a D-36. As S-11 e S-12 são novas e ainda precisam de validação.

| ID | Suposição | Situação | O que muda se estiver errada |
|---|---|---|---|
| S-01 | Ninguém precisa excluir dados definitivamente pelo app; tudo é exclusão lógica. Conferido: o código não usa `deleteDoc` nem `batch.delete` | Confirmada; aplicada nas regras (R-0006) | As regras precisariam de exceções para `delete` |
| S-02 | O sistema não guarda dados pessoais de clientes, só os da equipe | Confirmada (pode mudar com a Q-21) | Seria preciso tratar a LGPD (anonimização e retenção) |
| S-03 | Ao trocar a origem numa edição, os preços dos itens continuam os mesmos. Um botão manual, "Reaplicar preços da nova origem", recalcula se você quiser | Confirmada | Os preços passariam a mudar sozinhos com a origem |
| S-04 | Vendas anteriores à v2 são editadas em **modo legado**:<br>• sem promoções, porque a versão que estava em produção não aplicava promoções;<br>• taxa e desconto da forma de pagamento: os gravados na venda, ou a configuração de quando a migração rodar, se a forma mudar;<br>• comissão pela versão 1 da regra | Confirmada | Seria preciso reconstruir o contexto antigo |
| S-05 | Para datas anteriores ao início do histórico de versões, o "preço da época" é a versão 1, gravada na migração. Quando os `historicoLogs` permitirem, a versão 1 é reconstruída a partir deles | Confirmada | Idem |
| S-06 | `ativo: null` quer dizer ativo, como o app já trata hoje | Confirmada | A migração mudaria o status de 11 produtos |
| S-07 | Nas 97 vendas antigas sem depósito, editar ou cancelar mexe no depósito padrão, com aviso na tela | **Substituída pela D-36** | — |
| S-08 | Os tablets têm internet pelo menos no começo do dia, para login e sincronização. Na feira, a venda precisa funcionar sem rede, mas edição e cancelamento podem exigir conexão | Confirmada | Edição e cancelamento teriam de funcionar offline |
| S-09 | Cada loja tem um só depósito padrão por vez. Origens sem depósito vinculado usam o padrão, como hoje | Confirmada | O modelo de depósito mudaria |
| S-10 | As promoções continuam sem vigência, prioridade ou exclusividade. A única novidade é a ordem da cascata (D-31) | Confirmada | Seriam necessários campos novos em `Promocoes` |
| S-11 | Todas as lojas ficam no Brasil e usam reais, português e o horário de Brasília. Mesmo assim, fuso e moeda ficam gravados no perfil de cada loja | A validar | Formatação, datas e relatórios teriam de variar por loja |
| S-12 | Nas vendas antigas, `criadoPor` (o e-mail de quem registrou) identifica o vendedor. A migração o converte em `vendedorUid`, usado na regra "o vendedor edita as próprias vendas". Hoje são 73 vendas da `mar…`, 42 da `cro…` e 3 da `eri…` | Não afeta mais permissões, porque o vendedor edita qualquer venda (D-46). Serve só para histórico e relatórios | — |

### 2.4 Perguntas respondidas

Respostas do usuário em 2026-12-07 (primeira rodada) e 2026-12-08 (segunda rodada). As citações são literais.

| ID | Assunto | Resposta | Virou |
|---|---|---|---|
| C-1 | Contenção de segurança | "pode fazer, mas depois vamos pensar em um sistema melhor de login e cadastro de contas" | R-0006 e D-41 |
| Q-01 | Ordem da cascata | "pode fazer como falou" | D-31 |
| Q-02 | Fórmula do lucro | "tem que sempre considerar todos os descontos pra calcular o lucro". Interpretado como a opção (a); falta confirmar | D-30 |
| Q-03 | Papéis | Respostas por item:<br>• a: admin, gerente e vendedor, "pois a ideia é que no futuro tenham mais ambientes";<br>• b: o vendedor pode editar e cancelar venda;<br>• c: pode mexer no estoque;<br>• d: não cria origem;<br>• e: dá desconto manual e desliga os automáticos;<br>• f: não vê custo, "igual b" (escondido de verdade).<br>Resumo do usuário: "vendedor registra vendas, e pode editá-las se registrar errado, mas não mexe em produtos, depósitos e etc" | D-27, D-28 e D-29. O gerente é a Q-14 |
| Q-04 | Contas da equipe | "pode dar admin pras 3" | D-38 |
| Q-05 | Dados de teste | "sim, exclui mas joga pro ambiente de treste" | D-35 |
| Q-06 | `Eventos` → `Origens` | "sim pode renomear" | D-34 |
| Q-07 | Conta `fir…` | "não reconheço" | D-38; conta desabilitada no R-0006 |
| Q-08 | Ajustes de estoque de 28/11 | "foi a equipe e pode manter tudo que ela alterou" | D-38 |
| Q-09 | Promoções "Combo" | "mantém as promoções, elas são válidas" | D-37 |
| Q-10 | Estoque fracionado | "só inteiros" | D-33 |
| Q-11 | Homologação | "sim pode criar, desde que não gere custo nem perca dados" | D-39 |
| Q-12 | Repositório público | "vou manter publico por ora mas pode mantar a refatoração pra lá, no final fazemos toda uma revisão de segurança do projeto" | D-40 |
| S-01 a S-10 | Suposições | "S7 - já migre para o depósito padrão, sem precisar editar, só não mexa no estoque". As outras: "o resto ok" | D-36; as demais estão confirmadas no §2.3 |
| P-1 a P-4 | Propostas | "p1 eu nem sabia que isso existia, mas sim esses botões nao devem existir". As outras: "o resto ok" | D-32. P-2 é a D-24; P-3 vai na F7-T09; P-4 vai na F9-T07 |
| — | Várias lojas | "no futuro terão outras lojas usando esse mesmo sistema, e cada loja só poderá acessar e mexer em seus próprios produtos, vendas e etc. Isso é estritamente importante e obrigatório e o código como um todo já deve ser preparado para isso" | D-25, D-26 e D-27; §4.7 |
| — | Equipe depois da contenção | "1 ok" | Nenhum problema relatado |
| — | Papéis | "admin tem que poder acessar todas as lojas, gerente é um admin de uma loja especifica" | D-45 |
| — | Interpretações da IA | Lucro como a opção (a): "sim". Vendedor só nas próprias vendas: "vendedor mexe em qualquer venda". Depósito "Testes": "sim". Dados de teste na migração: "sim" | D-30 e D-35 confirmadas; D-46 |
| Q-13 | Um projeto ou vários | "um só" | D-54 |
| Q-14 | Matriz de papéis | "nao tem prazo cara deixa o vendedor mexer na venda. gerente pode fazer tudo da loja que ele ta, admin acessa todas as lojas" | D-45 e D-46 |
| Q-15 | Contas | "nem todo mundo tem uma conta mas isso não é um problema, o ideal seria um convite do admin ou do gerente pra aquela loja e um botao de esquecer senha" | D-48 |
| Q-16 | Outras lojas | "as outras pessoas serão clientes. a parte técnica tem que estar impecável para recebê-las como pagantes por um produto" | D-49 |
| Q-17 | Acesso do dono | "sim, eu como admin tenho que poder acessar todas as lojas" | D-45 |
| Q-18 | Compartilhamento | "cada loja é independente" | D-54 |
| Q-19 | Plano do Firebase | "sim, vai migrar pro blaze quando entrar mais lojas" | D-50 |
| Q-20 | Pagamento dividido | "nao precisa mexer nisso por ora" | D-55 |
| Q-21 | Cliente e nota fiscal | "pode ser uma adição para o futuro, então importante preparar o código para isso, mas não é uma funcionalidade a ser feita por ora" | D-52 |
| Q-22 | Variações | "pode ter variação, importante preparar para caso algum cliente queira cadastrar assim no futuro" | D-51 |
| Q-23 | Nome e marca | "Terá um nome do sistema geral e cada pessoa pode personalizar cores entre algumas opções básicas, mas o sistema passará por uma refatoração de layout em um futuro breve, então só deixe preparado para que todas as cores sejam variáveis e etc, mas sem se preocupar tanto no design em si" | D-53 |
| — | Expansão | "não quero ter qeu refatorar esse código nunca mais, importante ele estar pronto para qualquer expansão no futuro, confirm possíveis expansoes que eu posso querer fazer para que o código já fique preparado para elas" | §2.6 e Q-28 |

### 2.5 Perguntas em aberto

| ID | Pergunta | Proposta da IA | Precisa até |
|---|---|---|---|
| Q-24 | Com a D-45, `admin` passa a ver as lojas de todos os clientes. Que papel fica com cada conta atual? | `eri…` (a sua conta, dona do projeto) vira admin da plataforma. `mar…` e `cro…` viram gerentes da Crodiloja: continuam podendo tudo na loja, mas não veem as lojas dos clientes | F6-T04 (M002) |
| Q-25 | Qual é o nome do sistema? | Até você escolher, o nome fica num só lugar da configuração (`shared/config/marca.ts`) | F5 |
| Q-26 | Quando acontece o redesenho do layout: antes, durante ou depois desta refatoração? | Se o design novo estiver pronto até a F5, a F5 já monta as telas nele, para não fazer as telas duas vezes. Se não, a F5 só reorganiza o código e mantém o visual atual. Depois, o redesenho fica mais barato, porque as telas já estarão em componentes e tokens | F5 |
| Q-27 | **Filiais:** um mesmo cliente pode ter várias lojas e querer um gerente para todas, relatórios somados ou transferência de estoque entre elas? A Q-18 tratou de clientes diferentes; esta pergunta é sobre o mesmo cliente | Preparar uma "conta do cliente" acima das lojas (`Lojas/{lojaId}.contaId`), sem tela agora. Lojas de clientes diferentes continuam sem compartilhar nada (D-54) | F6-T01 |
| Q-28 | Que expansões futuras devem ficar preparadas no código (§2.6)? | As marcadas com "Preparar" no §2.6 | F6-T01 |

A S-11 (lojas só no Brasil, em reais) também continua em aberto.

### 2.6 Expansões futuras

**Preparar** quer dizer deixar o ponto de encaixe pronto (um campo, um tipo ou uma interface), sem construir a função. Assim, a expansão vira um acréscimo, e não uma reescrita. As que mexem no modelo de dados precisam ser decididas até a F6-T01.

| ID | Expansão | O que fica pronto agora | Proposta |
|---|---|---|---|
| E-01 | Clientes: cadastro, histórico de compras, fidelidade e fiado | `clienteId` na venda e coleção `Clientes` reservada (D-52) | Preparar (decidido) |
| E-02 | Nota fiscal (NFC-e e NF-e) | `documentoFiscal` na venda e interface `EmissorFiscal` (D-52). Exige Blaze e um serviço de emissão | Preparar (decidido) |
| E-03 | Pagamento dividido e parcelado | `pagamentos[]` na venda (D-55) | Preparar (decidido) |
| E-04 | Pix com QR code e confirmação automática; maquininha integrada | Interface `ProvedorPagamento`. Exige Blaze | Preparar |
| E-05 | Caixa: abertura, fechamento, sangria, suprimento e conferência por dia ou origem | `caixaId` opcional na venda | Preparar |
| E-06 | Trocas e devoluções parciais, com vale-troca | Devolução como operação própria sobre a venda, com estoque pela diferença, o mesmo mecanismo da edição | Preparar |
| E-07 | Orçamentos, pedidos e encomendas | `status` da venda como máquina de estados que aceita estados novos. O estoque só baixa em `ativa` | Preparar |
| E-08 | Venda online: catálogo público, loja virtual e marketplaces | Campo `canal` na venda (hoje sempre `pdv`) | Preparar |
| E-09 | Comissão e metas por vendedor | A comissão vira uma lista (`comissoes[]`); hoje só tem a da origem | Preparar |
| E-10 | Fornecedores e compras (entrada de mercadoria com custo) | Tipo de movimento `ENTRADA_COMPRA`; o custo da compra entra no histórico de custos | Preparar |
| E-11 | Kits (um produto que baixa o estoque de vários) e produtos sem estoque (serviços) | `tipo` do produto (hoje sempre `simples`) e `controlaEstoque` | Preparar |
| E-12 | Venda por peso ou medida (kg, metro) | Quantidade inteira na menor unidade (por exemplo, gramas), com `unidade` e `casasDecimais` no produto. A Crodiloja continua só com unidades inteiras (D-33) | Preparar |
| E-13 | Lote e validade | Nada. Entraria como módulo novo | Não preparar |
| E-14 | Relatórios avançados, gráficos e exportação | Resumo diário por loja, atualizado na própria venda (1 escrita a mais por venda). Deixa relatórios rápidos e baratos | Preparar |
| E-15 | Financeiro: contas a pagar e a receber, fluxo de caixa | Nada. Entraria como módulo novo, sem mexer no resto | Não preparar |
| E-16 | Cobrança da assinatura: planos, teste grátis e inadimplência | Situação, plano e recursos por loja (D-49, F8-T12) | Preparar (decidido) |
| E-17 | Cadastro sozinho de loja nova, com teste grátis | "Criar loja" é um caso de uso único (F8-T09), hoje chamado por script | Preparar |
| E-18 | Filiais de um mesmo cliente | Ver Q-27 | Q-27 |
| E-19 | Papéis personalizados, como "caixa" ou "estoquista" | Permissões por ação (D-47) | Preparar (decidido) |
| E-20 | Notificações (e-mail, WhatsApp, push) e integrações (API, webhooks) | Toda escrita importante já gera registro na `Auditoria`; um servidor futuro lê dali | Preparar |
| E-21 | Impressora de cupom, leitor de código de barras e balança | Interface de periféricos; código de barras por variante (D-51) | Preparar |
| E-22 | Aplicativo instalado (Android e iOS) | PWA (F9-T04) e domínio sem dependência do navegador | Preparar |
| E-23 | Outros idiomas e moedas | Textos da tela num arquivo só (pt-BR) e formatação de moeda e data pela loja (S-11) | Preparar |
| E-24 | Verificação em duas etapas para admin e gerente | Nada no modelo. Exige Blaze | Preparar |

---

## 3. Ambientes e segurança dos dados reais

### 3.1 Ambientes

| Ambiente | O que é | Dados | Quem escreve |
|---|---|---|---|
| **E0, Produção** | Projeto `crodiloja-599eb` (Spark), em `southamerica-east1` | Reais | O app, pelos usuários. A IA **só com confirmação** (D-01) |
| **E1, Emulador** | Firebase Emulator Suite local (Auth e Firestore) | Cópia anonimizada do backup, com os mesmos IDs (F0-T06). Inclui os dados de teste da produção, ativos (D-35), e, a partir da F6, uma segunda loja fictícia | Livre. É onde todo o trabalho e todos os testes acontecem |
| **E2, Homologação** | Projeto separado `crodiloja-hml` (Spark, sem conta de faturamento: D-39), com hosting próprio | Mesma semente do emulador | Livre para a IA. É onde você testa nos tablets reais |

**Por que E2 existe:** o emulador roda só nesta máquina. Para testar nos tablets e em rede real, inclusive em modo offline, é preciso um projeto na nuvem que não seja a produção. Ele não tem custo no Spark.

### 3.2 Como os dados reais ficam protegidos

1. **Trava no código (F0-T04).** O modo de desenvolvimento não aceita a configuração de produção. `npm run dev` aponta sempre para o emulador.
2. **Trava nos scripts (F0-T03 e F0-T11).**
   - Scripts de produção são somente leitura por padrão: só aceitam GET e listagem.
   - Os que escrevem (deploy, migração, contas) exigem `--confirmar <código>` e fazem backup antes.
3. **Trava de processo (AGENTS.md).** Nenhuma escrita em produção acontece sem confirmação sua, na conversa, para aquela ação. Uma aprovação anterior não vale para outra ação.
4. **Trava no banco.**
   - As regras negam `delete` (F1-T01, em produção desde o R-0006).
   - A proteção contra exclusão do banco está ligada (F1-T10, R-0006).
   - Toda exclusão é lógica.
5. **Rastro.** Cada ação em produção fica no REGISTRO, com o backup usado e o caminho de reversão.

### 3.3 Protocolo para qualquer escrita em produção

1. A IA prepara a ação e a testa no emulador e, quando existir, na homologação.
2. A IA faz um backup completo da produção (somente leitura) e anota o caminho.
3. A IA envia o pedido de confirmação, no modelo do AGENTS.md §6: o quê, por quê, impacto, backup e como reverter.
4. Você responde confirmando.
5. A IA executa **exatamente** o que foi confirmado. Se algo fugir do esperado, ela **para** e pergunta de novo.
6. A IA verifica o resultado e registra no REGISTRO.

### 3.4 Backup e restauração no Spark

O Spark não tem PITR nem exportação gerenciada. Por isso:
- **Backup:** `scripts/ops/backup-prod.mjs`, derivado do script de inspeção do R-0002.
  - Lê todas as coleções e subcoleções, a configuração de Auth (sem hashes) e as regras.
  - Grava em `C:\Users\erick\crodiloja-backups\<data-hora>\`, fora do repositório e do OneDrive, com SHA-256 de cada arquivo.
  - Custo: cerca de 1 leitura por documento (hoje, cerca de 360).
  - Depois da F6, percorre `Lojas/*` e também pode rodar para uma loja só (`--loja`). A mesma rotina serve à exportação de uma loja (F8-T10).
- **Quando fazer backup:**
  - antes de qualquer escrita em produção (obrigatório);
  - antes de cada release;
  - semanalmente, durante a refatoração. A IA faz quando estiver trabalhando no projeto. Agendar uma tarefa no Windows é opcional (F9-T08).
- **Restauração:** `scripts/ops/restaurar.mjs`.
  - Restauração seletiva, por coleção ou por IDs, a partir de um backup ou de um arquivo de desfazer gerado pela migração.
  - É ensaiada no emulador (DoD-05) e só roda em produção com confirmação.
- **Cópia fora da máquina:** os backups ficam só neste computador. Guardar uma cópia num disco externo ou drive pessoal fica a seu critério, porque os backups contêm e-mails da equipe.

---

## 4. Arquitetura-alvo

### 4.1 Visão em camadas

```
┌────────────────────────────────────────────────────────────┐
│ app/       composição: providers, router, gates, layout    │
├────────────────────────────────────────────────────────────┤
│ features/  telas por funcionalidade (pdv, vendas, ...)     │
├───────────────────────────────┬────────────────────────────┤
│ state/     stores (Zustand)   │ shared/ui  componentes     │
├───────────────────────────────┤ shared/hooks               │
│ data/      firebase, schemas, │                            │
│            mappers, repos,    │                            │
│            casos de uso       │                            │
├───────────────────────────────┴────────────────────────────┤
│ domain/    regras de negócio puras (sem React, sem Firebase)│
├────────────────────────────────────────────────────────────┤
│ shared/lib e shared/config   utilitários puros e constantes │
└────────────────────────────────────────────────────────────┘
```

### 4.2 Estrutura de pastas

```
src/
  app/
    main.tsx  App.tsx  router.tsx
    providers/   AuthProvider, ThemeProvider, ToastProvider, ConfirmProvider, ConnectivityProvider
    gates/       AuthGate, LojaGate (loja atual e participação), RoleGate, VersionGate (versaoMinimaApp), ErrorBoundary
    layout/      AppShell, Navbar, LojaSelector, OrigemSelector
  shared/
    lib/         money.ts (Centavos, Bp, parse e formatação pt-BR), dates.ts, text.ts (busca sem acento),
                 sort.ts (collator pt-BR), ids.ts, result.ts, imagem/ (WebP e miniatura)
    config/      env.ts, storageKeys.ts (chaves por conta e loja), breakpoints.ts, formasPagamento.ts, sentinelas.ts,
                 marca.ts (nome do sistema, Q-25), temas.ts (opções de cor por loja, D-53)
    ui/          Button, Field, Modal, BottomSheet, Lightbox, Tabs, SegmentedControl, ToggleSwitch,
                 CurrencyInput, PercentInput, SearchInput, Badge, KpiCard, EmptyState, MultiSelect,
                 AdjustmentField, Spinner, Toast, ConfirmDialog
    hooks/       useMediaQuery, useEscapeKey, usePersistentState, useAsyncAction, useOnlineStatus
    styles/      tokens.css, base.css
  domain/
    common/      tipos Ajuste, Centavos, Bp; erros de domínio
    catalogo/    filtrar, agrupar, "sem categoria" (semântica única)
    estoque/     consultar, planejarMovimentos (venda, edição, cancelamento, transferência), reconciliar
    precificacao/ resolverRegraAtiva, resolverPrecoUnitario (cadeia produto → coleção → categoria → tabela)
    promocoes/   estratégias (lote|atingiu × valor|percentual), registro por versão do motor, descrever
    pagamentos/  normalizarConfig (legado → v2), calcularTaxa, calcularDesconto
    checkout/    motores checkout@1 (caracterização) e checkout@2 (cascata), alocarDescontos, lucro, comissão
    vendas/      planejarEdicao, planejarCancelamento, filtros e KPIs (só snapshot), invariantes
    acesso/      permissões por ação: tabela papel → ações, a mesma das regras (D-47)
  data/
    firebase/    client.ts (initializeFirestore, cache persistente, emuladores, App Check), errors.ts (código → PT),
                 caminhos.ts (ÚNICO lugar que monta caminhos: layouts "raiz" e "lojas")
    auth/        authService.ts
    schemas/     Zod por coleção (v1 tolerante e v2 estrito)
    mappers/     documento ↔ domínio; ÚNICO lugar que conhece o formato gravado e o legado
    repositories/ base (exclusão lógica, metadados, auditoria) + um por agregado, criados por loja (criarRepositorios(lojaId))
    use-cases/   registrarVenda, editarVenda, cancelarVenda, ajustarEstoque, definirEstoque, reporEstoque,
                 transferirEstoque, definirDepositoPadrao, excluirDeposito, salvarProduto, salvarRegra,
                 salvarPromocao, salvarFormasPagamento, ...
    sync/        sincronização incremental por atualizadoEm, verificação por contagem
    servicos/    serviços externos atrás de interfaces (EmissorFiscal, ProvedorPagamento, periféricos); vazios hoje (D-50, D-52)
  state/         sessao (conta, loja atual e papel), catalogo, precos, estoque, vendas, carrinho (persistido por conta e loja), ui
  features/
    auth/        LoginPage
    lojas/       escolha da loja (só aparece para quem participa de mais de uma)
    pdv/         PdvPage, catalogo/, carrinho/, checkout/, hooks/
    vendas/      VendasPage, filtros/, kpis/, VendaCard, editar/
    catalogo/    produtos/, estoque/, taxonomia/ (categorias e coleções), depositos/
    precos/      origens/, promocoes/, pagamentos/
    origens/     OrigensModal
    equipe/      membros e convites (gerente)
    gestao/      auditoria, exportação, perfil e tema da loja (gerente)
    plataforma/  lojas, erros do app e diagnóstico (admin da plataforma)
scripts/
  ops/         backup-prod (inteiro ou por loja), restaurar, contas (somente leitura), cota
  admin/       lojas (criar, suspender), membros, plataforma (claim plataformaAdmin), contas — exigem --confirmar
  migrations/  executor + M001…M015 + reverter-corte; os mappers v1 ficam só aqui
  seed/        backup → emulador/homologação (anonimizado), com uma segunda loja fictícia
  audit/       schema, invariantes, isolamento entre lojas, reconciliação de estoque
tests/
  rules/       @firebase/rules-unit-testing, com duas lojas
  e2e/         Playwright (com tag dos IDs do checklist)
firestore.rules · firestore.indexes.json · firebase.json · .env.* · .gitattributes · tsconfig.json
```

### 4.3 Regras de dependência

Verificadas no CI pelo dependency-cruiser (DoD-11).

| Camada | Pode importar | Não pode importar |
|---|---|---|
| `shared/lib`, `shared/config` | nada do app | React, Firebase, `domain`, `data`, `state`, `features` |
| `domain` | `shared/lib`, `shared/config` | React, Firebase, `data`, `state`, `features`, `shared/ui` |
| `data` | `domain`, `shared/lib`, `shared/config`, Firebase | React, `state`, `features`, `shared/ui` |
| `state` | `data`, `domain`, `shared/lib`, `shared/config` | `features`, `shared/ui` |
| `shared/ui`, `shared/hooks` | `shared/lib`, `shared/config`, React | `domain`, `data`, `state`, `features` |
| `features/x` | `state`, `domain`, `shared/*`, `data/use-cases` | `data/firebase`, `data/repositories`, o pacote `firebase/*`, outra `features/y` |
| `app` | tudo | — |

**Regra do multi-loja (D-26).**
- Só `data/firebase/caminhos.ts` monta caminhos do Firestore.
- O script `check:caminhos`, que roda no `verify`, falha se encontrar `collection(`, `doc(` ou `collectionGroup(` com nome de coleção fora dele.
- `collectionGroup` só é permitido em `Membros`.

### 4.4 Padrões de projeto

| Padrão | Onde | Por quê |
|---|---|---|
| Repository e Factory | `data/repositories` | Exclusão lógica, metadados e auditoria num lugar só (hoje o bloco de auditoria aparece 33×) |
| Mapper / Anti-Corruption Layer | `data/mappers` | O formato legado não vaza para o resto do app. A migração v1 → v2 mexe só aqui |
| Strategy, com registro por versão | `domain/promocoes`, `domain/checkout` | Cada tipo de promoção é uma estratégia. `versaoMotor` permite recalcular uma venda antiga com a regra de cálculo da época |
| Chain of Responsibility | `domain/precificacao` | Preço unitário: produto → coleção → categoria → tabela |
| Pipeline | `domain/checkout` | A cascata de descontos é uma sequência de etapas puras |
| Use Case / Unit of Work | `data/use-cases` | Cada operação de negócio é um lote ou uma transação atômica |
| Reducer / State Machine | carrinho, descontos e formulários | Transições explícitas e testáveis (hoje são refs lidas durante o render) |
| Observer com store e seletores | `state` | Um listener por coleção para o app todo, sem re-render global |
| Value Object | `Centavos`, `Bp`, `Ajuste` | Impossível misturar reais com centavos ou percentual com valor |
| Event Sourcing leve | `MovimentosEstoque` | O estoque é auditável e reconciliável pela soma dos movimentos |
| Optimistic Concurrency | campo `versao` + regras | Fim das atualizações perdidas sem precisar de servidor |
| Versioned Entity | subcoleções `Versoes` | "Como era na época" para preços, regras, promoções e pagamentos |
| Contexto de loja (multi-tenant por caminho) | `data/firebase/caminhos.ts`, `state/sessao` e `LojaGate` | A loja atual entra uma vez, na criação dos repositórios. O resto do código não sabe que existem outras lojas (D-25, D-26) |

### 4.5 Stack

| Área | Escolha |
|---|---|
| Base | React 19, Vite 8 e Firebase JS SDK (os mesmos de hoje), em TypeScript `strict` |
| Rotas | React Router (modo history; o Hosting já reescreve para `index.html`), com rotas lazy |
| Estado | Zustand (stores por domínio, seletores e `persist` para o carrinho) |
| Validação | Zod, com o mesmo schema validando o mapper e espelhado nas regras |
| Estilo | CSS Modules e tokens em CSS custom properties (temas claro e escuro) |
| Testes | Vitest, Testing Library, jsdom, fast-check (propriedades), Playwright (E2E e capturas de tela), `@firebase/rules-unit-testing` e axe |
| Qualidade | oxlint, Prettier, dependency-cruiser, knip, size-limit, gitleaks e lefthook (hooks do git) |
| PWA | vite-plugin-pwa (Workbox) e fonte Inter local (@fontsource) |
| Scripts | Node 24 e firebase-admin com a credencial do dono vinda do firebase-tools, mantida só em memória (sem chave de conta de serviço) |

As versões exatas são as estáveis no momento da instalação e ficam anotadas no REGISTRO.

### 4.6 Fluxos críticos

**Entrar e escolher a loja**

1. Login no Auth.
2. O app consulta as participações da conta: `collectionGroup('Membros').where('uid', '==', uid)`. As regras só devolvem os documentos da própria conta.
3. Com uma loja só, entra direto. Com mais de uma, mostra a escolha e lembra a última neste aparelho.
4. A loja fica na URL (`/l/{lojaId}/pdv`). O `LojaGate` confere se a participação está ativa; se não estiver, mostra "sem acesso".
5. Se a conta que entrou for diferente da anterior neste aparelho, o cache local do Firestore e os rascunhos são apagados antes de carregar qualquer dado.

**Registrar venda (funciona offline)**

1. O carrinho ganha um `vendaId`, gerado no aparelho, assim que recebe o primeiro item. O id fica no rascunho persistido no aparelho, separado por conta e loja.
2. `calcularCheckout` (domínio) produz os itens, os ajustes, os totais, o `contextoPreco` e o `estoqueAplicado`.
3. `registrarVenda` monta **um único `writeBatch`**, sem nenhuma leitura (D-43):
   - cria `Lojas/{lojaId}/Vendas/{vendaId}`;
   - incrementa `Lojas/{lojaId}/Estoques/{depositoId}`, um campo por variante (D-51);
   - cria `Lojas/{lojaId}/Auditoria/Venda-{vendaId}-1`, com o `estoqueDelta`.
4. O commit é aplicado no cache local na hora. A tela mostra **"Venda registrada"**, com o indicador **"pendente"** até a confirmação do servidor.
5. **Duplicidade é impossível:**
   - os ids são determinísticos;
   - as regras só permitem criar `Vendas` e `Auditoria`;
   - um reenvio vira atualização, que as regras negam, e o lote inteiro é rejeitado, inclusive o incremento de estoque.
6. Se o servidor rejeitar a venda (regra), aparece um alerta. O rascunho fica guardado para revisão e o erro é registrado em `ErrosApp`.

**Editar ou cancelar venda (exige conexão)**

1. Uma `runTransaction` lê a venda e confere `status === 'ativa'`, a `versao` esperada e a permissão (D-47).
2. O domínio planeja os novos totais e a diferença de estoque em relação ao `estoqueAplicado` (§5.7).
3. A transação grava a venda com `versao + 1`, os incrementos nos documentos de depósito e a auditoria.
4. As regras exigem `versao == anterior + 1`: um segundo aparelho desatualizado é recusado.

**Sincronização incremental (F9-T01)**

- **Catálogo e configurações:**
  1. Lê do cache persistente.
  2. Escuta só `where('atualizadoEm', '>', ultimaSync − margem)`.
  3. Confere a contagem com `count()` (1 leitura). Se divergir, faz uma ressincronização completa.
- **Vendas:** lista por período, paginada, com KPIs por agregação (F9-T02).

**Versão mínima**

- O `VersionGate` compara a versão do app com `Sistema/app.versaoMinimaApp` (D-44).
- Se a versão do aparelho for menor, ele bloqueia o app e mostra "Atualizar agora".
- É isso que garante que nenhum tablet antigo grave no formato velho depois de uma migração.

### 4.7 Multi-loja (D-25 a D-27)

**Requisito:** cada loja só acessa e altera os próprios dados. Para o usuário, isso é "estritamente importante e obrigatório", e o código inteiro já deve nascer preparado.

**Modelo**
- **Plataforma:** um único projeto Firebase, um único app e um único conjunto de contas. O admin da plataforma (claim `plataformaAdmin`, dada por script) acessa todas as lojas e cria lojas novas (D-45).
- **Loja:** `Lojas/{lojaId}` e tudo abaixo dele. O id é um nome curto e fixo; a Crodiloja é `crodiloja`.
- **Conta:** é global (Auth). Ela participa de lojas por meio de `Lojas/{lojaId}/Membros/{uid}`, com um papel em cada uma. Uma pessoa pode estar em mais de uma loja.

**Quatro camadas de proteção**
1. **Regras:** todo caminho de loja exige participação ativa. É a única barreira que vale contra quem usa o navegador ou a API diretamente.
2. **Caminhos:** só `data/firebase/caminhos.ts` monta caminhos (§4.3).
3. **Repositórios por loja:** são criados com o `lojaId` da sessão. Telas e casos de uso nunca recebem um caminho.
4. **Testes:** regras e E2E com duas lojas na semente, em que nada de uma aparece na outra (DoD-25).

**Dados no aparelho**
- Rascunhos, filtros e preferências ficam em chaves com a conta e a loja, como `pdv:{uid}:{lojaId}:carrinho`.
- Quando outra conta entra no aparelho, o cache local do Firestore é apagado antes de carregar dados (§4.6).

**Até a F6**
- Os dados continuam na raiz, no formato v1. `caminhos.ts` usa o layout `raiz`, com a loja fixa `crodiloja`.
- A troca para o layout `lojas` acontece na migração (§6), sem mexer em telas nem em casos de uso.

**O que muda para quem usa a Crodiloja:** nada visível, enquanto ela for a única loja da conta. A escolha de loja só aparece para quem participa de mais de uma.

---

## 5. Modelo de dados v2

### 5.1 Convenções

- **Nomes:** coleções em `PascalCase` e campos em `camelCase`, em português, como hoje.
- **Caminhos (D-26):**
  - dados de negócio ficam sempre em `Lojas/{lojaId}/{Colecao}/{id}`;
  - fora das lojas ficam só `Sistema`, `Usuarios`, `ErrosApp` e `Migracoes`;
  - só `data/firebase/caminhos.ts` monta caminhos.
- **IDs:** string. Quando o id garante unicidade ou idempotência, ele é determinístico:

  | Coleção | Formato do id |
  |---|---|
  | Lojas | nome curto e fixo, como `crodiloja` |
  | Membros | `{uid}` |
  | RegrasPreco | `{origemId}` |
  | Estoques | `{depositoId}` |
  | ProdutosCustos, FotosProdutos | `{produtoId}` |
  | Variante única de um produto simples | `{produtoId}` (D-51) |
  | VendasCustos | `{vendaId}` |
  | Auditoria | `{Entidade}-{id}-{versao}` |

- **Dinheiro:** inteiro em centavos, sempre com o sufixo `Centavos`. Nunca float.
- **Percentual:** inteiro em pontos-base (1% = 100), com o sufixo `Bp`.
- **Quantidade de estoque:** sempre inteira (D-33).
- **Ajuste configurável:** `{ modo: 'percentual', bp } | { modo: 'valor', centavos }`.
- **Tempo:**
  - `criadoEm` e `atualizadoEm` vêm sempre de `serverTimestamp()`. As regras exigem `== request.time`.
  - Vendas e movimentos também guardam `registradaEm`/`registradoEm`, com o relógio do aparelho no momento do fato. Isso é essencial para vendas offline.
- **Metadados de toda coleção editável:**
  - `criadoEm`, `criadoPorUid`, `atualizadoEm`, `atualizadoPorUid`;
  - `versao`: começa em 1 e soma 1 a cada escrita (concorrência otimista);
  - `excluido`: sempre presente, `false` por padrão;
  - `excluidoEm`, `excluidoPorUid`.
- **Exclusão:** sempre lógica. As regras negam `delete` em todas as coleções.
- **Histórico:**
  - Vendas copiam o que descreve o passado: nomes, preços e ids.
  - Vendas também referenciam versões imutáveis de produtos, regras, promoções e pagamentos.
  - `historicoLogs` deixa de existir dentro dos documentos. Tudo passa para `Auditoria`.
- **Versão do formato:** `Lojas/{lojaId}.schemaVersao` diz em que formato estão os dados da loja. O app só abre uma loja num formato que ele conhece, o que protege migrações futuras.

### 5.2 Coleções

Os dados de negócio de cada loja ficam em `Lojas/{lojaId}/…` (D-26). Fora das lojas existem só os documentos globais.

**Globais**

| Coleção | Campos (além dos metadados) | Quem escreve | Observações |
|---|---|---|---|
| `Sistema/app` | `versaoMinimaApp`, `manutencao: { ativa, mensagem }` | só scripts | Leitura: qualquer conta logada, porque o VersionGate roda antes da escolha da loja (D-44) |
| `Usuarios/{uid}` | `nome`, `ultimaLojaId`, `aceites: [{ documento, versao, em }]` (termos de uso e privacidade, D-49) | a própria conta, só esses campos | Perfil global. O papel fica em `Membros`, loja por loja; o de admin fica na claim |
| `Lojas/{lojaId}` | `nome`, `situacao` (`ativa`, `em_teste`, `suspensa` ou `encerrada`), `assinatura: { plano, recursos, testeAte }`, `fusoHorario`, `moeda`, `marca: { logo, tema }`, `schemaVersao` | admin. O gerente muda só `nome` e `marca` | Leitura: membros da loja. `recursos` liga e desliga funções por loja (D-49); `tema` é uma das opções básicas (D-53) |
| `ErrosApp` | `em`, `uid`, `lojaId`, `appVersao`, `rota`, `mensagem`, `pilha` (≤ 8 KB), `contexto` | qualquer conta logada (só criação) | Leitura: admin da plataforma. Ajuda a achar erros de execução |
| `Migracoes` | `id`, `lojaId`, `ambiente`, `executadaEm`, `executadaPor`, `status`, contagens, `backup`, `verificacao` | só scripts | Controla quais migrações já rodaram em cada loja |

**Por loja (`Lojas/{lojaId}/…`)**

Onde a tabela diz "gerente", o admin da plataforma pode o mesmo, em qualquer loja (D-45). As permissões são por ação (D-47).

| Coleção | Campos (além dos metadados) | Quem escreve (§5.5) | Observações |
|---|---|---|---|
| `Membros/{uid}` | `uid`, `nome`, `papel` (`gerente` ou `vendedor`), `ativo` | gerente. O primeiro gerente é criado pela plataforma | Leitura: o próprio membro; o gerente vê a equipe. Ninguém muda o próprio papel, e a loja nunca fica sem gerente ativo (D-45) |
| `Convites/{id}` | `email`, `papel`, `situacao`, `expiraEm` | gerente | F8-T11 (D-48) |
| `Configuracoes/geral` | `depositoPadraoId` | gerente | Substitui o `padrao` espalhado pelos depósitos (A3, M14) |
| `Configuracoes/formasPagamento` | `metodos.{pix,dinheiro,debito,credito}: { habilitado, taxa: {ativo, ...Ajuste}, desconto: {ativo, ...Ajuste} }` + `Versoes/{n}` | gerente | Fim do formato antigo misturado (M5, REGRA-32) |
| `Categorias`, `Colecoes` | `nome`, `nomeBusca` | gerente | Fim do `Nome` duplicado |
| `Origens` (ex-`Eventos`, D-34) | `nome`, `nomeBusca`, `depositoId` (`null` = padrão) | gerente | Mesmos IDs de hoje |
| `Depositos` | `nome`, `descricao` | gerente | O padrão fica em `Configuracoes/geral` |
| `Produtos` | `nome`, `nomeBusca`, `precoCentavos`, `categoriaId`, `colecaoId`, `opcoes` (eixos de variação, como Tamanho e Cor; vazio hoje), `variantes: [{ id, atributos, sku, codigoBarras, precoCentavos \| null, ativo }]`, `ativo` (bool), `miniatura` (WebP ≤ 8 KB), `temFoto` + `Versoes/{n}` (`vigenteDesde`) | gerente | Sem custo (D-29) e sem estoque. Todo produto tem pelo menos uma variante; a do produto simples tem o mesmo id do produto, e a tela não mostra variação (D-51). Os campos das expansões confirmadas na Q-28 entram aqui |
| `ProdutosCustos/{produtoId}` | `porVariante: { varianteId: { custoCentavos, historico: [{ desde, custoCentavos }] } }` (o histórico só acrescenta) | gerente | **Leitura: só gerente** (D-29). O histórico dá o custo vigente na data de cada venda |
| `FotosProdutos/{produtoId}` | `dataUrl` (WebP 600 px, ≤ 300 KB), `bytes`, `largura`, `altura` | gerente | Lida sob demanda (D-21) |
| `Estoques/{depositoId}` | `porVariante: { varianteId: inteiro }` (D-33) | todos os papéis, só por incremento. "Definir" roda em transação | Um documento por depósito (D-43). Variante ausente vale 0. O total é a soma dos depósitos |
| `MovimentosEstoque` | `produtoId`, `varianteId`, `depositoId`, `delta` (≠ 0), `tipo`, `loteId`, `motivo`, `uid`, `em`, `registradoEm` | todos os papéis (só criação) | Movimentos fora de venda: AJUSTE, DEFINICAO, REPOSICAO, TRANSFERENCIA_SAIDA, TRANSFERENCIA_ENTRADA, INVENTARIO e MIGRACAO. O efeito das vendas fica na própria venda e na auditoria dela |
| `RegrasPreco/{origemId}` | `nome`, `ativo`, `comissao` (Ajuste ou `null`), `descontoPadrao` (Ajuste ou `null`, automático), `precosPorCategoriaCentavos`, `precosPorColecaoCentavos`, `precosPorProdutoCentavos` + `Versoes/{n}` | gerente | O id igual ao da origem garante uma regra por origem (M4) |
| `Promocoes` | `nome`, `ativo`, `tipoAlvo`, `alvoIds[]`, `quantidadeMinima`, `modoAplicacao` (lote ou atingiu), `desconto` (Ajuste), `todasOrigens`, `origemIds[]`, `ordem` + `Versoes/{n}` | gerente | Fim do sentinela `['todas']` |
| `Vendas` | Ver abaixo | todos os papéis criam, editam e cancelam (D-46) | Exclusão é sempre cancelamento |
| `VendasCustos/{vendaId}` | `itens: [{ produtoId, varianteId, custoUnitarioCentavos }]`, `custoCentavos` | só a migração | **Leitura: só gerente.** Guarda o custo gravado nas 118 vendas antigas (D-13) sem mostrá-lo ao vendedor |
| `Auditoria` | `entidade`, `entidadeId`, `acao`, `versao`, `uid`, `em`, `appVersao`, `origem` (app, script ou migracao), `resumo`, `alteracoes` (≤ 20 KB), `estoqueDelta` (nas vendas) | todos (só criação) | Leitura: gerente |
| `Clientes` | reservada (D-52, E-01) | — | Não existe ainda. Quando existir, traz a LGPD (S-02) |

**Venda v2 (`Lojas/{lojaId}/Vendas/{id}`)**

- **Identificação:** `codigo` (6 caracteres do id, para exibição), `status` (`ativa` ou `cancelada`), `versao`, `registradaEm`, `criadoEm`, `vendedorUid` (a conta que vendeu; pode ser compartilhada, D-48), `vendedorNome`, `appVersao`, `versaoMotor` (`checkout@2`).
- **Contexto:**
  - `origemId`, `origemNome`, `depositoId`, `depositoNome`;
  - `pagamentos: [{ forma, valorCentavos, parcelas }]`, com um único item (D-55);
  - `contextoPreco: { regra: {id, versao} | null, promocoes: [{id, versao}], pagamentos: {versao} }`, com **todas** as promoções ativas no momento (de qualquer origem), para que a edição possa trocar a origem;
  - `descontosDesligados: [chave]` (D-12);
  - `clienteId: null` e `documentoFiscal: null`, reservados (D-52).
- **Itens (`itens[]`):** `produtoId`, `varianteId`, `produtoVersao`, `nome`, `varianteDescricao`, `categoriaId`, `categoriaNome`, `colecaoId`, `colecaoNome`, `quantidade`, `precoTabelaCentavos`, `precoUnitarioCentavos`, `origemPreco`, `subtotalCentavos`, `descontoAlocadoCentavos` e `totalCentavos`. **Sem custo** (D-29).
  - Valores de `origemPreco`: `TABELA`, `REGRA_PRODUTO`, `REGRA_COLECAO`, `REGRA_CATEGORIA` e `MANUAL`.
- **Ajustes (`ajustes[]`), na ordem da cascata:** `chave`, `tipo`, `refId`, `nome`, `config` (Ajuste), `baseCentavos`, `valorCentavos` e `automatico`.
  - Valores de `tipo`: `PROMOCAO`, `DESCONTO_REGRA`, `FORMA_PAGAMENTO` e `MANUAL`.
- **Totais:** `subtotalCentavos`, `descontoCentavos`, `totalCentavos`, `taxaCentavos`, `comissaoCentavos`, `liquidoCentavos` e `itensQtd`. Custo e lucro não ficam na venda: são calculados na leitura, só para gerente e admin (D-29, D-30).
- **Estoque:** `estoqueAplicado: [{ varianteId, depositoId, quantidade }]` é o que a versão atual da venda baixou (D-43). A edição e o cancelamento partem daqui.
- **Campos para consulta:** `categoriaIds[]`, `colecaoIds[]`, `semCategoria` e `semColecao`.
- **Outros:** `observacoes` e `cancelamento: {em, porUid, motivo} | null`.
- **Vendas antigas:** a M012 cria as vendas v2 a partir das da raiz, com `legado: true` e `varianteId` igual ao `produtoId`. Os campos v1 continuam no arquivo da raiz.

### 5.3 Invariantes

Verificadas por `npm run audit:invariantes`, loja por loja.

1. **Isolamento:** toda referência dentro de uma loja aponta para um documento da mesma loja. Vale para categoria, coleção, origem, depósito, produto, venda e membro.
2. **Estoque:** para cada par (variante, depósito), o saldo `Estoques/{depositoId}.porVariante[varianteId]` é igual à soma de:
   - o inventário da migração;
   - os `delta` dos `MovimentosEstoque`;
   - os `estoqueDelta` das auditorias de venda posteriores ao inventário.

   Um depósito excluído tem todos os saldos zerados.
3. Em cada venda:
   - `subtotal == Σ itens.subtotal`;
   - `desconto == Σ ajustes.valor == Σ itens.descontoAlocado`;
   - `total == subtotal − desconto`, e `total ≥ 0`;
   - `liquido == total − taxa`;
   - `Σ pagamentos.valor == total`;
   - `estoqueAplicado` corresponde aos itens no depósito da venda. Numa venda cancelada, ele está vazio.
4. Existe exatamente uma regra por origem. O id garante isso.
5. `depositoPadraoId` aponta para um depósito da loja que não foi excluído.
6. Toda loja ativa tem pelo menos um gerente ativo, e todo membro aponta para uma conta existente. Todo produto tem pelo menos uma variante (D-51).
7. Todo documento editável tem os metadados completos e `versao ≥ 1`. Toda versão de uma entidade versionada tem seu documento em `Versoes`.
8. Referências órfãs aparecem no relatório. Referências a itens excluídos são aceitas.
9. Nenhum documento passa de 900 KB. O limite do Firestore é 1 MiB. O maior previsto é `Estoques/{depositoId}`, com cerca de 30 bytes por variante.

### 5.4 Índices (`firestore.indexes.json`)

Os índices valem para a coleção de mesmo nome em todas as lojas (escopo de coleção).

| Coleção | Campos | Uso |
|---|---|---|
| Vendas | `status` ↑, `registradaEm` ↓ | Lista e KPIs por período |
| Vendas | `origemId` ↑, `status` ↑, `registradaEm` ↓ | Filtro por origem |
| Vendas | `vendedorUid` ↑, `status` ↑, `registradaEm` ↓ | "Minhas vendas", do vendedor |
| Vendas | `categoriaIds` (array), `status` ↑, `registradaEm` ↓ | Filtro por categoria |
| Vendas | `colecaoIds` (array), `status` ↑, `registradaEm` ↓ | Filtro por coleção |
| MovimentosEstoque | `produtoId` ↑, `em` ↓ | Histórico do produto |
| Auditoria | `entidade` ↑, `entidadeId` ↑, `em` ↓ | Histórico da entidade |
| Membros (grupo de coleções) | `uid` ↑ | Lojas de que a conta participa. É a única consulta entre lojas, e as regras só devolvem os documentos da própria conta |

**Isenções de índice** (para economizar escrita e espaço): `Vendas.itens`, `Vendas.ajustes`, `Vendas.estoqueAplicado`, `Estoques.porVariante`, `Produtos.variantes`, `ProdutosCustos.historico`, `Auditoria.alteracoes`, `Auditoria.estoqueDelta`, `FotosProdutos.dataUrl`, `Produtos.miniatura` e `ErrosApp.pilha`.

### 5.5 Regras de segurança e papéis

**Papéis (D-45)**
- **admin:** papel da plataforma. Acessa todas as lojas, cria e suspende lojas e cria o primeiro gerente de cada uma. Vem da claim `plataformaAdmin == true`, dada por script; no Blaze, por uma função.
- **gerente:** administra tudo de uma loja, inclusive equipe, convites, formas de pagamento, auditoria e exportação.
- **vendedor:** vende e cuida do dia a dia da loja (D-46).

**Princípios das regras v2 (F6-T06)**
- Tudo é negado por padrão.
- **Isolamento entre lojas (D-25):**
  - todo acesso a `Lojas/{lojaId}/…` exige participação ativa em `Lojas/{lojaId}/Membros/{request.auth.uid}` ou a claim de admin;
  - membro de outra loja e conta sem loja são sempre negados.
- **Permissão por ação (D-47):** as regras usam uma função `pode(acao)`, que lê o papel do membro numa tabela única. O app usa a mesma tabela (`domain/acesso`), e um teste confere que as duas são iguais.
- **Situação da loja (D-49):**
  - `ativa` e `em_teste`: uso normal;
  - `suspensa`: só leitura;
  - `encerrada`: só o admin acessa.
- Cada coleção tem lista de campos permitidos (`keys().hasOnly`), tipos, faixas e campos imutáveis.
- Carimbos de horário obrigatórios: `criadoEm`/`atualizadoEm == request.time`.
- O autor é obrigatoriamente quem está logado: `*PorUid == request.auth.uid`.
- `versao` precisa ser a anterior + 1.
- Toda escrita de entidade exige a auditoria correspondente no mesmo lote (`existsAfter(/Lojas/{lojaId}/Auditoria/{Entidade}-{id}-{versao})`).
- `delete` é negado em tudo.
- **Fora das lojas:**
  - `Sistema` é só leitura;
  - `Usuarios/{uid}` só para a própria conta;
  - `ErrosApp` só aceita criação;
  - `Migracoes` fica fora do alcance do cliente.
- **Leituras extras nas regras:**
  - cada operação usa no máximo 3: membro, loja e auditoria;
  - uma venda tem 3 documentos (D-43), bem abaixo do limite de 20 acessos por lote;
  - os testes medem isso com a maior venda real.
- O App Check é aplicado no nível do serviço (F8-T04).
- **Testes:**
  - permissão e negação para cada coleção × papel × operação, inclusive com um membro de outra loja, uma conta sem loja e uma loja suspensa;
  - cobertura de regras de 100% (DoD-06, DoD-25).

**Matriz de permissões** (D-45, D-46)

| Ação | admin | gerente | vendedor |
|---|---|---|---|
| Ver todas as lojas, criar, suspender e encerrar lojas | sim | não | não |
| Entrar, escolher a origem e vender no PDV | sim | sim | sim |
| Dar desconto manual e desligar descontos automáticos | sim | sim | sim |
| Ver o histórico de vendas | sim | sim | sim, sem custo e lucro |
| Editar ou cancelar qualquer venda da loja, sem prazo | sim | sim | sim |
| Ajustar, definir e repor estoque; transferir entre depósitos | sim | sim | sim |
| Ver custo e lucro | sim | sim | não (D-29) |
| Cadastrar e editar produtos, categorias, coleções, origens e depósitos | sim | sim | não |
| Regras de preço, promoções, formas de pagamento e taxas | sim | sim | não |
| Equipe: convidar, mudar papel e desativar | sim | sim | não |
| Perfil e tema da loja | sim | sim | não |
| Auditoria e exportação dos dados da loja | sim | sim | não |

**Regras de contenção (F1-T01)**
- Estão em produção desde 2026-12-07 às 19:59Z (R-0006). O texto completo está em `firestore.rules`.
- Só as 3 contas da equipe acessam o banco, e nenhuma exclusão definitiva passa.
- Elas valem até a janela da F6, quando as regras v2 as substituem.
- Até lá, para uma pessoa nova entrar na equipe, é preciso pôr o UID dela no arquivo e publicar as regras, com confirmação.

### 5.6 Motor de checkout v2 (`checkout@2`)

**Entrada**
- Linhas: produto (versão), quantidade e preço unitário resolvido.
- Contexto: regra da origem, promoções da época e configuração de pagamento.
- Forma de pagamento.
- Desconto manual (`Ajuste` ou nada).
- Chaves dos descontos automáticos desligados.

**Etapas, na ordem da D-31**
1. **Preço unitário** pela cadeia produto → coleção → categoria → tabela (PDVVEN-10). A tabela é o preço da variante, quando ela tiver um, ou o do produto (D-51). `subtotal = Σ preço × quantidade`.
2. **Promoções** (automáticas, D-09).
   - Cada promoção incide sobre o **valor que sobrou dos seus itens-alvo** (cascata, D-11) e vale no máximo esse valor.
   - O desconto de cada promoção é **alocado nos itens** pelo método do maior resto, e a promoção seguinte já parte dos valores atualizados.
   - Ordem entre promoções: campo `ordem` (padrão: ordem de criação).
3. **Desconto padrão da regra da origem** (automático, D-10), sobre o que sobrou da venda toda.
4. **Desconto da forma de pagamento**, sobre o que sobrou.
5. **Desconto manual**, em R$ ou %, sobre o que sobrou. Ele **soma** aos anteriores (D-09). Fica por último para que quem está no caixa veja o número final.
6. `total = o que sobrou`, nunca negativo.
7. **Taxa** da forma de pagamento sobre o total. **Comissão** da regra sobre o total. `liquido = total − taxa`.

**Custo e lucro (D-29, D-30)**
- Ficam fora do motor que roda no PDV, porque o vendedor não tem acesso ao custo.
- São calculados na leitura, só para gerente e admin (`domain/checkout/lucro`):
  - `custo = Σ custo vigente na data da venda × quantidade`, pelo histórico de `ProdutosCustos`. Nas vendas antigas, vale o custo gravado em `VendasCustos`;
  - `lucro = total − custo − taxa − comissão`, em que o total já desconta todos os descontos.

**Detalhes de cálculo**
- **Arredondamento:** em toda etapa, centavos inteiros com arredondamento half-up. Percentuais em bp: `round(base × bp / 10000)`.
- **Descontos desligados (D-12):** ficam na lista de ajustes com valor 0 e `desligado: true`, para que a tela mostre o interruptor.

**Propriedades testadas com fast-check**
- `total ≥ 0`.
- `Σ alocações = Σ descontos`.
- Nenhuma etapa passa do valor que sobrou.
- Desligar um desconto automático nunca diminui o total.
- O resultado é determinístico.

**Versões do motor**
- `checkout@1` reproduz o cálculo de hoje. Serve para caracterização e para exibir vendas legadas.
- A venda guarda `versaoMotor`, e o registro de motores escolhe o cálculo certo para cada venda.

### 5.7 Edição e cancelamento de venda

**Quem pode (D-46):** qualquer papel edita e cancela qualquer venda da loja, sem prazo. Tudo fica na auditoria.

**Edição** (exige conexão; D-13, D-14, D-15)
1. Carrega a venda e as versões referenciadas no `contextoPreco`. Uma venda legada usa o modo legado (S-04). As 97 vendas antigas sem depósito já chegam com o depósito padrão, atribuído na migração (D-36).
2. **Itens existentes:** o preço unitário gravado é mantido. Mudá-lo é edição manual e grava `origemPreco: MANUAL`.
3. **Quantidade alterada, item removido ou item adicionado:** as promoções são recalculadas com as **definições da época** e o motor da venda. Se a condição deixar de valer, o desconto some; se passar a valer, o desconto entra.
4. **Item novo:** o preço é resolvido pela regra da origem da venda **na versão vigente em `registradaEm`** e pela tabela do produto naquela data (`Produtos/{id}/Versoes`). Se o produto estiver inativo, ele aparece sinalizado (M19).
5. **Troca da forma de pagamento:** taxa e desconto da nova forma, conforme a configuração da época.
6. **Troca de origem (D-15):**
   - a comissão e o desconto padrão passam a ser os da regra da nova origem, na versão da época;
   - o estoque volta ao depósito antigo e é baixado do depósito **atual** da nova origem;
   - os preços dos itens são mantidos (S-03). O botão "Reaplicar preços da nova origem" é a ação manual que os recalcula.
7. O desconto manual e os descontos desligados são mantidos como estavam e reaplicados na cascata.
8. **Estoque:** compara o `estoqueAplicado` da versão anterior com o da nova. Para cada par (variante, depósito), a diferença vira um incremento no documento do depósito e fica no `estoqueDelta` da auditoria. A prévia na tela usa o mesmo cálculo (corrige VENEDI-09).
9. A auditoria guarda a diferença completa: itens, ajustes, totais, origem, forma de pagamento e estoque.

**Cancelamento**
- É uma transação que só age se `status == 'ativa'`.
- Devolve o `estoqueAplicado` ao depósito em que a baixa aconteceu e o zera. A devolução fica no `estoqueDelta` da auditoria.
- Grava `cancelamento` e aumenta a `versao`.
- É idempotente: um clique duplo ou dois tablets não estornam duas vezes (M1).

---

## 6. Migrações de dados

### 6.1 Estratégia: copiar → verificar → virar → arquivar (D-42)

Hoje os dados, no formato v1, estão na raiz do banco: `Produtos`, `Vendas` e as demais. O modelo v2 fica em `Lojas/crodiloja/…`. Por isso, a migração **copia e transforma**, sem alterar nenhum documento da raiz.

1. **Preparar (F6-T01 a F6-T06 e F6-T08).** O app v2 multi-loja e as regras v2 ficam prontos e testados. As migrações e a reversão são ensaiadas no emulador e na homologação.
2. **Congelar a raiz.** No começo da janela, as regras deixam a raiz somente leitura. Um tablet com versão antiga recebe erro ao gravar; basta recarregar (F1-T09).
3. **Copiar (M001–M014).** Backup, depois cada migração com simulação, aplicação e verificação.
4. **Virar.** Deploy do app v2 e das regras v2. `Sistema/app.versaoMinimaApp` sobe até a v2.
5. **Arquivar (F10-T01, M015).** Depois de pelo menos 14 dias estáveis, a raiz fica como arquivo somente leitura. Removê-la de vez é opcional e exige nova confirmação.

**Por que copiar em vez de transformar no lugar**
- A reversão fica simples: os dados antigos continuam intactos na raiz.
- O app novo não precisa ler dois formatos. Os mappers v1 ficam só nos scripts de migração (DoD-04).
- A mesma rotina serve para importar os dados de uma loja nova que já tenha histórico.

**Reversão depois da virada (F6-T08)**
1. Republicar o app e as regras anteriores, com a raiz liberada para escrita.
2. Copiar de volta para a raiz, no formato v1, as vendas e os movimentos de estoque feitos depois da virada. O script é `scripts/migrations/reverter-corte.mjs`, ensaiado na homologação.

### 6.2 Executor de migrações (`scripts/migrations/`)

- **Parâmetros:** `--env emulator|hml|prod` e `--loja <lojaId>`. Usa o firebase-admin com a credencial do dono, mantida só em memória.
- **Simulação por padrão (`--dry-run`):** gera um relatório com quantos documentos serão criados e exemplos do resultado.
- **`--apply`:**
  - em produção, exige `--confirmar <código mostrado na simulação>`;
  - faz um backup automático antes;
  - grava a lista do que foi criado, para o desfazer, que também só roda com confirmação;
  - escreve em lotes de no máximo 400 operações.
- **Idempotência:** os IDs de destino são os mesmos da origem, então rodar de novo regrava o mesmo conteúdo. Cada migração registra seu estado em `Migracoes/{id}`.
- **`--verify`:**
  - valida com Zod v2 e com as invariantes (§5.3);
  - compara as contagens da raiz com as da loja;
  - grava o resultado em `Migracoes/{id}` e no REGISTRO.
- **Testes:** cada migração tem teste sobre a semente anonimizada no emulador. O ensaio completo, com a virada e a reversão, também roda na homologação.

### 6.3 Lista de migrações

Todas leem da raiz e escrevem em `Lojas/crodiloja/…`, a não ser quando indicado.

| ID | O que faz | Depende de |
|---|---|---|
| M001 | Cria:<br>• `Sistema/app` (`versaoMinimaApp`), global;<br>• `Lojas/crodiloja` (perfil, com `schemaVersao: 2`);<br>• `Configuracoes/geral` com `depositoPadraoId` (o depósito com `padrao:true`; havendo mais de um, o mais antigo, com aviso) | — |
| M002 | Cria `Membros` e `Usuarios/{uid}` com os papéis da Q-24 e dá a claim `plataformaAdmin` ao admin (D-45) | Q-24 |
| M003 | Categorias e coleções: `nome` único (com `Nome` como reserva), `nomeBusca` e metadados v2 | — |
| M004 | `Eventos` vira `Origens`, com os mesmos IDs e campos v2 (D-34) | — |
| M005 | Depósitos com metadados v2. O campo `padrao` sai, porque o padrão fica no M001 | M001 |
| M006 | Produtos:<br>• centavos, com arredondamento half-up e relatório de qualquer valor com mais de 2 casas;<br>• `categoriaId` e `colecaoId` como string (hoje `colecao` é DocumentReference);<br>• `ativo` booleano (`null` vira `true`, S-06);<br>• `nomeBusca` e `Versoes/1`, reconstruída dos logs quando possível (S-05);<br>• uma variante única por produto, com o id do produto (D-51);<br>• o custo vai para `ProdutosCustos` (D-29) | — |
| M007 | Fotos: `fotoUrl` vai para `FotosProdutos/{id}`, e uma miniatura de 96 px é gerada. Os fallbacks `foto`, `imagemUrl` e `imagem` são incluídos | — |
| M008 | Estoque: cria `Estoques/{depositoId}` a partir da **conferência física** (F6-T03), com um movimento INVENTARIO para cada par (produto, depósito). Antes, o relatório mostra a diferença entre o contado e o calculado. O depósito "Testes" fica zerado (D-35) | F6-T03, M005, M006 |
| M009 | Regras de preço: id = `origemId`, valores em centavos e `Versoes/1`. `idLegado` é preservado | M004 |
| M010 | Promoções: `desconto` como Ajuste, `todasOrigens`, `ordem` e `Versoes/1`. As 3 "Combo" continuam ativas (D-37) | M004 |
| M011 | Formas de pagamento: schema v2 (fim do formato antigo misturado) e `Versoes/1` | — |
| M012 | Vendas, com `legado: true`:<br>• `status`, `versao`, `registradaEm`, centavos e `ajustes` (vindos de `auditoriaDesconto`);<br>• `contextoPreco` legado, campos de consulta e `pagamentos[]`;<br>• `vendedorUid` a partir de `criadoPor` (S-12);<br>• depósito padrão nas 97 vendas sem depósito, sem mexer no estoque (D-36);<br>• `varianteId` igual ao `produtoId` e `estoqueAplicado` a partir dos itens;<br>• o custo gravado vai para `VendasCustos` (D-29) | M004, M009–M011 |
| M013 | `historicoLogs` vai para `Auditoria`, com `origem: migracao` e o horário original | — |
| M014 | Dados de teste recebem exclusão lógica (D-35): a origem e a regra "evento teste", as 2 vendas de teste e o depósito "Testes". Na homologação, eles continuam ativos (vêm da semente, F0-T06) | M004, M005, M009, M012 |
| M015 | **Arquivo:** a raiz fica somente leitura, só para o admin da plataforma. Remoção definitiva só com nova confirmação. Acontece depois de pelo menos 14 dias estáveis | F10-T01 |

### 6.4 Janela de migração em produção (F6-T07)

1. Você escolhe um dia **sem feira** e avisa a equipe.
2. **Ensaio final na homologação:** M001–M014, virada e reversão, com relatório no REGISTRO.
3. A IA envia o pedido de confirmação com a lista **exata** das ações. Se algo fugir do previsto, ela para e pergunta de novo.
4. Backup da produção.
5. Regras que deixam a raiz somente leitura.
6. M001 → M014, cada uma com simulação, aplicação e verificação.
7. `audit:schema`, `audit:invariantes` e contagens da raiz × loja sem erros.
8. Deploy do app v2 e das regras v2; `versaoMinimaApp` elevada.
9. Smoke test (IA) e teste de aceitação (você).
10. Registro completo, com o caminho do backup e a lista do que foi criado.

---

## 7. Fases e tarefas

### 7.0 Visão geral

| Fase | Objetivo | Mexe na produção? | Release |
|---|---|---|---|
| F0 | Fundação: ambientes seguros, ferramentas, testes de caracterização | Não (só leitura) | — |
| F1 | Contenção de segurança e correções urgentes | Sim, com confirmação | R1 |
| F2 | Domínio puro com testes, sem mudar comportamento | Não | junto com R2 |
| F3 | Camada de dados (schema v1), offline, concorrência | Deploy do app | R2 |
| F4 | Shell: stores, router, providers, code splitting | Deploy do app | R3 |
| F5 | Kit de UI e quebra dos god components | Deploy do app | R4 + UAT |
| F6 | Modelo v2 multi-loja, migração por cópia e regras v2 com papéis | **Dados** | R5 |
| F7 | Regras de negócio novas (cascata, edição, histórico) | Deploy do app | R6 + UAT |
| F8 | Segurança completa, equipe, contas e novas lojas | Auth, regras e configuração | R7 |
| F9 | Desempenho, offline, PWA e acessibilidade | Deploy do app | R8 + UAT |
| F10 | Contração, auditoria final e aceite | Dados (M015) | v2.0.0 |

**Dependências**

- A F1-T01 foi concluída (R-0006).
- Caminho principal: F0 → F1 → F2 → F3 → F4 → F5 → F6 → F7 → F9 → F10.
- A F8 começa depois da F4. As regras com papéis entram com a F6 (F6-T06), e a F8-T09 (criar loja) depende da F6.
- A F3-T08 (caminhos por loja) depende da Q-13.
- Nas fases F3 a F10, uma tarefa sem linha de status está `planejada`.
- A F6-T03 (conferência de estoque) pode acontecer a qualquer momento antes da F6-T07.

### F0. Fundação (sem impacto em produção)

- **F0-T00 · Diagnóstico, inspeção, baseline e plano.** Resp.: IA.
  - Status: concluída (R-0001 a R-0005).
- **F0-T01 · Fins de linha.** Resp.: IA.
  - Fazer: criar `.gitattributes` (`* text=auto eol=lf`) e normalizar todos os arquivos num commit só de whitespace.
  - Aceite: `git diff -w` vazio; build idêntico.
  - Status: planejada.
- **F0-T02 · `.gitignore` ampliado.** Resp.: IA.
  - Status: concluída (R-0005).
- **F0-T03 · Scripts de leitura da produção versionados.** Resp.: IA.
  - Fazer:
    - `scripts/ops/backup-prod.mjs`: lista fechada de métodos (GET e listagem), saída fora do repositório, SHA-256, nunca imprime token;
    - `scripts/ops/contas.mjs`: atividade das contas com e-mail mascarado.
  - Aceite: backup completo gerado e comparado com o de 07/12, com as diferenças explicadas.
  - Status: planejada.
- **F0-T04 · Separação de ambientes no app.** Resp.: IA.
  - Fazer:
    - a configuração passa a vir de `import.meta.env`;
    - arquivos `.env.production`, `.env.emulator` e `.env.hml`;
    - `npm run dev` usa o emulador;
    - o modo dev se recusa a rodar com o `projectId` de produção.
  - Aceite: build de produção com comportamento idêntico; `dev` sem emulador falha com mensagem clara.
  - Status: planejada.
- **F0-T05 · Emulator Suite.** Resp.: IA.
  - Fazer: configurar Auth, Firestore e UI no `firebase.json`, com portas fixas; criar `npm run emu`.
  - Aceite: app sobe no emulador.
  - Status: planejada.
- **F0-T06 · Semente anonimizada.** Resp.: IA.
  - Fazer:
    - `scripts/seed/` lê o backup local;
    - troca e-mails por `usuarioN@teste.local`;
    - mantém os IDs, inclusive os UIDs, criando contas de teste com os mesmos UIDs;
    - inclui os dados de teste da produção, ativos (D-35);
    - exporta para `firebase-data/seed`, que fica fora do git.
  - Aceite: no emulador aparecem 182 produtos e 118 vendas; nenhum e-mail real no seed.
  - Status: planejada.
- **F0-T07 · Regras e índices versionados.** Resp.: IA.
  - Fazer: `firestore.rules` com cópia exata das regras atuais e `firestore.indexes.json` vazio. Sem deploy.
  - Aceite: diff contra o backup vazio.
  - Status: em andamento. As regras foram versionadas e publicadas no R-0006; falta `firestore.indexes.json`.
- **F0-T08 · Projeto de homologação `crodiloja-hml`.** Resp.: IA. A Q-11 liberou, desde que não gere custo nem perca dados (D-39).
  - Fazer:
    - criar o projeto pela CLI, no Spark e sem conta de faturamento, com Firestore em `southamerica-east1`;
    - Auth por e-mail e senha, com cadastro desligado;
    - carregar a semente;
    - hosting próprio.
  - Aceite: o app de homologação abre nos tablets.
  - Status: planejada.
- **F0-T09 · Ferramentas de qualidade.** Resp.: IA.
  - Fazer:
    - instalar TypeScript (`allowJs` na transição), Vitest, Testing Library, fast-check, Playwright, rules-unit-testing, Prettier, dependency-cruiser, knip, size-limit, gitleaks e lefthook;
    - criar os scripts `typecheck`, `test`, `test:rules`, `test:e2e` e `verify`.
  - Aceite: `npm run verify` passa. Os avisos atuais ficam registrados como linha de base.
  - Status: planejada.
- **F0-T10 · CI (GitHub Actions) rodando `verify`.** Resp.: IA.
  - O CI não faz deploy e não tem segredos.
  - Liberado pela D-40: a branch de refatoração já pode ir para o GitHub.
  - Status: planejada.
- **F0-T11 · Deploy com trava.** Resp.: IA.
  - Fazer:
    - `predeploy: npm run build` (hoje o deploy não roda o build);
    - `deploy:hml` livre;
    - `deploy:prod` exige confirmação e faz backup antes.
  - Aceite: `deploy:prod` sem confirmação aborta.
  - Status: planejada.
- **F0-T12 · Caracterização E2E e matriz de verificação.** Resp.: IA.
  - Fazer:
    - testes Playwright no emulador cobrindo os fluxos críticos do jeito que funcionam hoje, inclusive os bugs, marcados com seu ID;
    - criar `docs/refatoracao/04-matriz-verificacao.md`, ligando os 203 itens a um teste automatizado, a um passo de UAT ou a "pendente".
  - Aceite: suíte passando contra o código atual.
  - Status: planejada.
- **F0-T13 · Código e arquivos mortos.** Resp.: IA.
  - Fazer: remover o que a busca comprovar sem uso:
    - `App.css` e os assets do template;
    - `public/icons.svg`;
    - exports, imports e ícones não usados.
  - Aceite: build e E2E passando; MAPA atualizado.
  - Status: planejada.
- **F0-T14 · Versão do app visível.** Resp.: IA.
  - Fazer: `VITE_APP_VERSION` com versão e SHA do commit, exibida no app. Liga um bug relatado ao commit e à entrada do REGISTRO.
  - Status: planejada.

### F1. Contenção e correções urgentes (produção, com confirmação)

- **F1-T01 · Contenção de segurança. URGENTE.** Resp.: IA executa; você confirma (Q-04, Q-07).
  - Passos:
    1. backup;
    2. regras provisórias (§5.5);
    3. desabilitar a conta `fir…` (reversível);
    4. desligar o cadastro público (`disabledUserSignup`).
  - Verificação:
    - cadastro pela API falha;
    - a conta desabilitada não entra;
    - leitura sem login é negada;
    - o app funciona com as contas confirmadas.
  - Reversão: reaplicar as regras anteriores (estão no backup) e reativar a conta.
  - Status: concluída (R-0006).
- **F1-T02 · Hotfix A7 e M21.** Resp.: IA.
  - Sem auto-seed de promoções.
  - Os botões "Carregar Promoções Padrões" e "Carregar Produtos de Teste" são removidos em todos os ambientes (D-32).
  - As 3 promoções "Combo" já gravadas continuam valendo (D-37).
  - Status: planejada.
- **F1-T03 · Hotfix A5** (origem trocada sozinha). Resp.: IA.
  - Status: planejada.
- **F1-T04 · Hotfix A8** (Enter salva a venda). Resp.: IA.
  - Status: planejada.
- **F1-T05 · Hotfix M9** (ReferenceError em "Limpar filtros"). Resp.: IA.
  - Status: planejada.
- **F1-T06 · Hotfix M1.** Resp.: IA.
  - O cancelamento roda em transação que só estorna se a venda ainda estiver ativa.
  - Botão travado durante a operação.
  - Status: planejada.
- **F1-T07 · Hotfix M5** (rótulo "PIX (R$ undefined)"). Resp.: IA.
  - Status: planejada.
- **F1-T08 · Hotfix M8.** Resp.: IA.
  - Erro de listener vira aviso na tela.
  - Uma lista vazia por erro não oferece mais seeds.
  - Status: planejada.
- **F1-T09 · Cabeçalhos de cache.** Resp.: IA.
  - `index.html` com `no-cache`; `/assets/**` com `immutable` por um ano. Os tablets pegam a versão nova ao recarregar.
  - Status: planejada.
- **F1-T10 · Proteção contra exclusão do banco.** Resp.: IA, com confirmação.
  - Status: concluída (R-0006).
- **F1-T11 · Release R1.** Resp.: IA, com sua confirmação.
  - Passos:
    1. `hotfix/r1` a partir de `main`;
    2. E2E no emulador;
    3. homologação, se já existir;
    4. confirmação;
    5. deploy em produção;
    6. tag;
    7. merge de volta em `refactor/arquitetura`.
  - Status: planejada.

### F2. Domínio puro (sem mudar comportamento)

- **F2-T01 · `shared/lib/money`.**
  - Centavos e bp.
  - Parse pt-BR de "1.234,56", "12,5" e "12.50".
  - Formatação com `Intl` em BRL, com separador de milhar.
  - Arredondamento half-up.
  - Os testes incluem os casos atuais, como 1,25% de 10,00.
- **F2-T02 · Utilitários comuns.** `dates`, `text` (busca sem acento), `sort` (collator pt-BR) e `ids`.
- **F2-T03 · `domain/precificacao`.**
  - `resolverRegraAtiva` (hoje: a primeira ativa; a divergência M4 fica documentada).
  - `resolverPrecoUnitario` (PDVVEN-10).
- **F2-T04 · `domain/promocoes` v1.**
  - Estratégias idênticas às de hoje (PDVVEN-11).
  - `descreverPromocao` vindo da própria estratégia, o que corrige o texto desalinhado.
- **F2-T05 · `domain/pagamentos`.**
  - Normalização legado → novo: 4 cópias viram uma.
  - Taxa e desconto.
  - Lista única de formas de pagamento.
- **F2-T06 · `domain/checkout` com `checkout@1`.** Reproduz o PDV atual: substituição manual, natureza do desconto, comissão, taxa e líquido.
- **F2-T07 · `domain/estoque` v1.** `consultarEstoque` atual (A2 documentado) e planejamento de movimentos.
- **F2-T08 · `domain/catalogo`.** Filtros, agrupamentos e as semânticas atuais de "sem categoria".
- **F2-T09 · Golden master.**
  - Recalcula as 118 vendas reais da semente com `checkout@1` e compara com o que está gravado.
  - O teste é local e não vai para o git, porque contém dados de negócio.
  - As diferenças são explicadas no REGISTRO.
- **F2-T10 · Trocar as cópias inline pelo domínio.**
  - Arquivos: PDV, VendasList, EditSaleModal, RegrasPrecoView e ProdutosManager.
  - Aceite: E2E de caracterização passando; `domain` e `shared/lib` com pelo menos 95% de cobertura de branches.
- **F2-T11 · `domain/acesso`.** Tabela papel → ações (D-47), usada pelo app e espelhada nas regras, com teste de paridade.

Status de todas as tarefas da F2: planejada.

### F3. Camada de dados (schema v1, mesmo comportamento visível)

- **F3-T01 · `data/firebase/client`.**
  - Cache persistente com várias abas.
  - Emuladores.
  - App Check preparado, ainda desligado.
  - `errors.ts` traduz os códigos para português, no lugar dos 36 `err.message`.
- **F3-T02 · Schemas Zod e mappers v1.**
  - Toda a compatibilidade com o legado fica aqui: `Nome`/`nome`, `colecao` como referência ou string, fallbacks de foto e formato antigo de pagamento.
  - O resto do app passa a usar só os tipos de domínio v2: centavos e ids string.
- **F3-T03 · Repositórios.**
  - Base genérica com exclusão lógica, metadados e auditoria no formato atual.
  - Listeners com os estados carregando, pronto e erro.
  - Fim do vazamento de listener no fallback de vendas.
- **F3-T04 · Casos de uso.**
  - `registrarVenda`: offline, id gerado antes, um único lote.
  - `cancelarVenda` e `editarVenda`: em transação.
  - Estoque: só incrementos; "definir" em transação.
  - `reporEstoque`: lotes de no máximo 400.
  - `definirDepositoPadrao`: atômico.
  - Corrige A6, M1, M2, M3 e o estouro do lote acima de 500.
- **F3-T05 · Auth atrás de `data/auth`.** Acaba o `firebase/auth` direto em App, Navbar e Login.
- **F3-T06 · Testes de integração no emulador.** Cobrem cada repositório e caso de uso, inclusive concorrência entre dois clientes e uso offline.
- **F3-T07 · `appVersao` gravado** nas vendas e na auditoria. É um campo novo, que não quebra nada.
- **F3-T08 · Contexto de loja e construtor de caminhos** (D-26, §4.7).
  - `data/firebase/caminhos.ts` com dois layouts: `raiz` (o de hoje, até a F6) e `lojas` (`Lojas/{lojaId}/…`).
  - Repositórios criados por loja (`criarRepositorios(lojaId)`).
  - Script `check:caminhos` no `verify` (§4.3).
  - Aceite: os testes de integração passam nos dois layouts, no emulador.
- **Release R2.**

### F4. Shell do app

- **F4-T01 · Stores.**
  - Sessão: conta, loja atual, papel nessa loja e origem atual validada, o que corrige A5 e M15.
  - Coleções com seletores: um listener por coleção para o app todo.
  - Carrinho persistido por conta e loja (D-24).
- **F4-T02 · Router com rotas lazy.**
  - Rotas da loja: `/l/{lojaId}/pdv`, `/l/{lojaId}/vendas`, `/l/{lojaId}/produtos/{lista,estoque,categorias,colecoes}` e `/l/{lojaId}/precos/{origens,promocoes,pagamentos}`.
  - Fora da loja: `/login` e `/lojas`.
  - O botão voltar do Android funciona.
  - O estado das telas é preservado (M7).
- **F4-T03 · Providers.**
  - Toast e Confirm com fila (M20).
  - Tema.
  - ErrorBoundary por rota.
  - VersionGate, lendo `Sistema/app` (D-44). Criar esse documento em produção antes da R3 exige confirmação.
  - Estado de conexão.
- **F4-T04 · Code splitting.**
  - Chunks separados para Firebase e React, e um por rota.
  - Orçamento de tamanho verificado no CI.
- **F4-T05 · Componentes extraídos.** Navbar, seletor de origem e Login.
- **F4-T06 · `LojaGate` e escolha de loja** (§4.6, §4.7).
  - Até a F6 existe só a loja `crodiloja`, no layout raiz.
  - Quando outra conta entra no aparelho, o cache local é apagado antes de carregar dados.
- **Release R3.**

### F5. Kit de UI e quebra dos god components (sem mudar comportamento)

- **F5-T01 · Tokens de design completos.**
  - Cores: semânticas, de coleção e de texto sobre a cor primária.
  - Escalas: z-index, espaçamento, raios e sombras.
  - Breakpoints únicos.
  - CSS Modules e fim das cores literais.
  - Temas por loja a partir de opções básicas (D-53).
  - Sem investir em design: o layout vai ser redesenhado (Q-26).
- **F5-T02 · Componentes base acessíveis** (lista no §4.2).
  - Modal com portal, `role="dialog"`, foco preso, ESC empilhado e devolução do foco.
  - Testes de componente com axe.
- **F5-T03 · PDV.**
  - Componentes e hooks do §4.2.
  - CSS sem o `<style>` injetado.
  - Carrinho travado durante a gravação (M10).
  - O carrinho deixa de ser renderizado duas vezes.
- **F5-T04 · Vendas.** Página, filtros, KPIs e card, e o `EditarVendaModal` dividido em partes. O formulário é iniciado uma vez por venda (M12).
- **F5-T05 · Produtos.**
  - Lista, estoque, taxonomia genérica (categorias e coleções com o mesmo componente), formulário de produto, reposição e depósitos.
  - Um único pipeline de filtros.
  - Correção de M16.
- **F5-T06 · Preços.**
  - Abas de origens, promoções e pagamentos.
  - `PriceOverrideGrid` genérico e `AdjustmentField`.
  - Formulários iniciados uma vez (M12).
- **F5-T07 · Origens.** Modal aberto sob demanda, com o rascunho preservado (ORIG-06).
- **F5-T08 · Remoção dos arquivos legados** de `src/components`. Metas da DoD-13.
- **Aceite comum da F5:**
  - checklist do §9 inteiro verde (E2E e UAT);
  - capturas de tela antes e depois, nos temas claro e escuro e nos três layouts (tablet, celular em pé, celular deitado).
- **Release R4 e UAT (Você).**

### F6. Modelo de dados v2, multi-loja e migração

- **F6-T01 · Schema v2 final, multi-loja.** Em `docs/refatoracao/03-modelo-dados-v2.md` e em Zod v2. Depende das Q-24, Q-27 e Q-28. Inclui variantes (D-51), campos reservados (D-52, D-55) e os campos das expansões confirmadas.
- **F6-T02 · App sobre `Lojas/{lojaId}`.** Troca os mappers v1 pelos v2 e o layout `raiz` pelo layout `lojas` em `caminhos.ts` (F3-T08). Sem leitura dupla (D-42).
- **F6-T03 · Conferência física do estoque.** Resp.: Você conta; a IA faz todo o resto.
  1. A IA gera a planilha (produto × depósito), com os valores atuais do sistema: legado, mapa e efetivo.
  2. Você conta e preenche.
  3. A IA valida faltas, duplicidades, negativos e produtos inativos, e monta o ponto de partida da M008.
- **F6-T04 · Executor e migrações M001–M014,** com testes.
- **F6-T05 · Ensaio completo.**
  - Primeiro no emulador, com a semente real anonimizada e uma segunda loja fictícia; depois na homologação.
  - Inclui a virada e a reversão.
  - Os relatórios vão para o REGISTRO.
- **F6-T06 · Regras v2 multi-loja com papéis** (§5.5), com testes completos e de isolamento (DoD-06, DoD-25). Ficam prontas antes da janela. Absorve a antiga F8-T02.
- **F6-T07 · Janela de migração em produção** (§6.4). Você confirma a data e a lista.
- **F6-T08 · Reversão da virada.** `scripts/migrations/reverter-corte.mjs`, ensaiado na homologação (§6.1).
- **Release R5.**

### F7. Regras de negócio novas

- **F7-T01 · Motor `checkout@2`** (§5.6), com testes de propriedades.
- **F7-T02 · PDV com `checkout@2`.**
  - Linhas de ajuste com interruptores.
  - Desconto manual em R$ ou % que soma aos demais.
  - Os botões "⚡ Auto" e "⚡ Aplicar" saem, substituídos por D-09, D-10 e D-12. O checklist registra a mudança.
  - A venda passa a gravar o `contextoPreco`.
- **F7-T03 · Entidades versionadas.** Toda alteração de produto, regra, promoção ou forma de pagamento grava uma `Versoes/{n}` no mesmo lote.
- **F7-T04 · Edição de venda v2** (§5.7). Aplica S-03, S-04 e D-36, com as permissões da D-46, e corrige A9 e M19.
- **F7-T05 · Cancelamento v2.** Idempotente, com estorno no depósito certo.
- **F7-T06 · Histórico e KPIs só com o que foi gravado** (D-13, M11).
  - Filtros por `categoriaIds` e `colecaoIds` da venda.
  - Com filtro ativo, os KPIs somam só os itens que casam.
  - "Faturamento sem regra" usa o preço de tabela gravado.
  - Lucro conforme a D-30, só para gerente e admin, com o custo vigente na data da venda (D-29).
- **F7-T07 · Estoque v2 nas telas.**
  - "Todos" mostra o total real.
  - O depósito padrão fica na configuração.
  - Trocar o padrão não mexe no estoque (A3).
  - Excluir um depósito exige saldo zero ou transferência.
  - Nova função de **transferência entre depósitos**, necessária para A3.
  - Histórico de movimentos por produto.
- **F7-T08 · Produto sem estoque absoluto (A4).** O campo do formulário vira atalho para "Definir estoque", que gera um movimento.
- **F7-T09 · "Sem categoria" e "sem coleção" com um único significado.** Ids órfãos contam como "sem". Produto novo começa sem categoria e sem coleção (M13, PROD-15).
- **F7-T10 · Validações da lista "baixa".**
  - Percentual até 100%.
  - Desconto até o subtotal.
  - Aviso de nome duplicado.
  - Confirmação para venda de R$ 0.
  - Acentos nos rótulos.
- **Release R6 e UAT (Você).**

### F8. Segurança completa, equipe e novas lojas

- **F8-T01 · Equipe da loja** (D-27).
  - Tela do gerente: lista de membros, troca de papel e desativação.
  - Ninguém muda o próprio papel, e a loja nunca fica sem gerente ativo.
  - Script `scripts/admin/plataforma.mjs` para a claim `plataformaAdmin`.
- **F8-T02 · Regras v2 com papéis em produção.**
  - Status: cancelada (R-0007). Absorvida pela F6-T06, porque o isolamento entre lojas depende dos papéis desde a virada.
- **F8-T03 · Interface por papel.** `RoleGate`; ações e dados escondidos conforme a D-28.
- **F8-T04 · App Check.**
  - Provedor reCAPTCHA. A IA cria a chave pela API; se não houver API no Spark, você cria seguindo um roteiro de 5 minutos.
  - De 1 a 2 semanas em modo de monitoramento, depois aplicação obrigatória no Firestore e no Auth.
  - Tokens de debug para emulador e E2E.
- **F8-T05 · Cabeçalhos de segurança no Hosting.** CSP, `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` e HSTS.
- **F8-T06 · gitleaks** no pre-commit e no CI, e revisão do histórico do git.
- **F8-T07 · Revisão final das contas.**
  - Excluir a conta desconhecida `fir…` (D-38), com confirmação.
  - Política de senha, se o plano permitir.
- **F8-T08 · Erros do app.** Coleção global `ErrosApp`, com criação limitada, e tela de diagnóstico para o admin da plataforma.
- **F8-T09 · Criar loja nova.**
  - Primeiro por script, depois por uma tela do admin da plataforma.
  - Cria a loja, a configuração, o depósito padrão e o primeiro gerente.
  - Aceite: E2E em que a loja nova começa vazia, funciona de ponta a ponta e não vê nada da Crodiloja (DoD-25).
- **F8-T10 · Exportar e encerrar loja,** conforme a Q-16.
  - O gerente exporta os dados da loja (JSON e planilha).
  - O encerramento é feito pela plataforma, com backup e confirmação.
- **F8-T11 · Contas e convites** (D-41), conforme a Q-15.
  - Admin ou gerente convida pelo e-mail para uma loja, com um papel; a pessoa cria a senha pelo link.
  - "Esqueci minha senha" usa o e-mail do próprio Firebase, que é gratuito.
  - Contas compartilhadas continuam aceitas (D-48).
  - No Spark, o convite exige religar o cadastro. Uma conta sem convite aceito não vê nada, e as regras e um teste garantem isso.
  - No Blaze, uma função cria a conta, e o cadastro público continua desligado.
- **F8-T12 · Situação, plano e recursos da loja** (D-49).
  - Loja suspensa fica só leitura; loja encerrada, só o admin vê.
  - Os recursos ligam e desligam funções por loja.
  - Tela do admin para mudar a situação e o plano.
- **F8-T13 · Termos de uso e privacidade** (D-49).
  - O aceite fica em `Usuarios/{uid}.aceites`, com a versão do documento, e o app pede de novo quando a versão muda.
  - Os textos são seus (de preferência revisados por um advogado); a IA prepara o mecanismo.
- **Release R7.**

### F9. Desempenho, offline, PWA e acessibilidade

- **F9-T01 · Sincronização incremental** do catálogo e das configurações (§4.6).
- **F9-T02 · Vendas.**
  - Lista paginada por cursor.
  - KPIs por agregação (`count`/`sum`) ou por cálculo local sobre a réplica. A escolha sai de uma medição antes da implementação.
  - Índices do §5.4.
- **F9-T03 · Ranking de categorias do PDV** sem baixar o histórico: agregação com cache diário.
- **F9-T04 · PWA.**
  - Manifest e service worker: o app abre sem rede.
  - Aviso de nova versão.
  - Fonte Inter local.
  - `theme-color` acompanhando o tema.
- **F9-T05 · Experiência offline.**
  - Indicador de conexão.
  - Contador de vendas pendentes.
  - Alerta quando o servidor rejeitar algo.
- **F9-T06 · Render.**
  - Seletores memoizados.
  - Virtualização para listas acima de cerca de 300 itens.
  - Miniaturas no lugar das fotos.
- **F9-T07 · Acessibilidade (WCAG 2.2 AA).**
  - Foco, rótulos e papéis.
  - Contraste.
  - Zoom liberado, com `touch-action: manipulation` para não atrapalhar o PDV.
  - Estado não comunicado só por cor.
  - axe no CI e teste com leitor de tela.
- **F9-T08 · Monitor de cota.**
  - `npm run ops:cota` lê o uso diário no Cloud Monitoring (somente leitura).
  - Agendamento opcional no Windows, com sua autorização.
- **Release R8 e UAT (Você).**

### F10. Contração e encerramento

- **F10-T01 · M015.** Arquiva a raiz como somente leitura. Remover de vez só com nova confirmação.
- **F10-T02 · Fim da compatibilidade.** Tira do app qualquer resto do formato v1 e desliga o `allowJs`.
- **F10-T03 · Auditoria final.**
  - `npm run audit:tudo`: schema, invariantes, regras, cobertura, tamanho, acessibilidade e segredos.
  - Resultado em `docs/refatoracao/05-relatorio-final.md`, com a evidência de cada DoD.
- **F10-T04 · README novo e runbooks.**
  - Deploy, rollback, backup e restauração, migração e incidente.
  - Adicionar usuário e trocar papel.
  - Criar loja, convidar pessoas, exportar e encerrar loja.
- **F10-T07 · Revisão completa de segurança** (D-40), antes do aceite final.
  - Histórico do git e visibilidade do repositório.
  - Regras, Auth, App Check e cabeçalhos.
  - Dependências (`npm audit`).
  - Tentativa de acesso entre lojas, com um membro de outra loja.
- **F10-T05 · Teste de aceitação final e aceite (Você).**
- **F10-T06 · Fechamento.** Backup final, tag `v2.0.0` e merge em `main`.

---

## 8. Quem faz o quê

| Atividade | Quem | Quando |
|---|---|---|
| Código, testes, scripts, migrações (emulador e homologação), documentação, REGISTRO, MAPA e análises | **IA** | Sempre |
| Preparar todo pedido de confirmação (o quê, por quê, impacto, backup, reversão) | **IA** | Antes de cada ação em produção |
| Confirmar cada ação em produção | **Você** | A cada pedido |
| Responder às perguntas Q-xx | **Você** | Até a fase indicada no §2.5 |
| Pedir a entrada de uma pessoa nova na equipe. Até a F8-T11, a conta é criada no console e as regras são publicadas com confirmação | **Você** | Quando houver |
| Conferência física do estoque (F6-T03), na planilha preparada pela IA | **Você** | Antes da janela de migração |
| Teste de aceitação nos tablets, com roteiro preparado pela IA | **Você** | Fim das F5, F7, F9 e F10 |
| Avisar a equipe e recarregar os tablets depois de um deploy (até o VersionGate existir) | **Você** | Depois de cada release |
| Reautenticar o firebase-tools (`firebase login`, que abre o navegador) quando expirar | **Você** | Quando for preciso |
| Criar a chave reCAPTCHA, só se não houver API | **Você** | F8-T04 |
| Decidir a visibilidade do repositório na revisão final de segurança (D-40) | **Você** | F10-T07 |
| Plano Blaze e cartão de crédito: antes da segunda loja (Q-19), ou se quiser Storage, Functions ou PITR | **Você** | Conforme a Q-19 |

---

## 9. Releases, deploy e rollback

**Roteiro de cada release**
1. `npm run verify`, `test:rules` e `test:e2e` passando no emulador.
2. Deploy na homologação e smoke test (IA). Nas fases com UAT, você testa ali.
3. Backup da produção (somente leitura).
4. Pedido de confirmação.
5. Deploy em produção só do que foi confirmado: `--only hosting`, `firestore:rules` ou `firestore:indexes`.
6. Verificação:
   - a versão publicada, conferida pela API do Hosting;
   - as regras ativas;
   - smoke test.
7. Registro: versão publicada, versão anterior (para rollback), regras anteriores e backup usado.
8. Tag `prod-AAAAMMDD-n` em `main`.

**Rollback**
- **Hosting:** republicar a versão anterior pela API de releases (a IA faz, com confirmação) ou pelo console (Hosting → histórico → Reverter). A versão anterior fica sempre no REGISTRO.
  - Exemplo: no R-0003, a versão de rollback é `39964d4e00eab0fe`.
- **Regras:** fazer de novo o deploy do arquivo da tag anterior.
- **Virada da F6:** reversão do §6.1 (F6-T08).
- **Dados:** restauração seletiva a partir do backup ou do arquivo de desfazer da migração (§3.4).

---

## 10. Cotas do plano Spark

**Limites diários do Firestore:** 50 mil leituras, 20 mil escritas e 20 mil exclusões. Armazenamento de 1 GiB. Quando uma cota estoura, **o app para até o dia seguinte**. Esse é o maior risco operacional numa feira.

**A cota é do projeto, não da loja.** Com mais de uma loja, todas dividem os mesmos limites (Q-19).

**Hoje (v1)**
- Cada abertura do app lê **tudo**: cerca de 357 documentos, inclusive todas as vendas desde sempre.
- O custo cresce com o histórico. Com 10 mil vendas, seriam 10 mil leituras por abertura, e 10 aparelhos abrindo 4 vezes ao dia estourariam a cota.

**v2 na escala-alvo, por loja**

Premissas:
- 10 aparelhos, 500 produtos e 10 depósitos;
- pico de 300 vendas por dia, com 3 itens por venda;
- cada aparelho abre o app a frio 4 vezes por dia.

| Consumo | Cálculo | Por dia |
|---|---|---:|
| Aberturas a frio, com sincronização incremental | 10 aparelhos × 4 × cerca de 100 leituras | 4.000 |
| Aparelho novo, primeira carga (uma vez só) | cerca de 700 | — |
| Repercussão de cada venda nos aparelhos com Vendas ou Estoque aberto (estimados 3) | 300 × 3 × (1 venda + 1 documento de depósito) | 1.800 |
| Aba Vendas (páginas e agregações) | 10 × 10 consultas × cerca de 30 | 3.000 |
| Ranking de categorias do PDV (cache diário) | 10 × 60 | 600 |
| Verificação de membro nas regras | cerca de 1 leitura por consulta aberta e por lote gravado | 1.500 |
| **Leituras** | | **≈ 10.900 (22%)** |
| **Escritas** | 300 vendas × 4 (venda, depósito, auditoria e folga) + 500 administrativas | **≈ 1.700 (9%)** |

**O que torna esses números possíveis**
1. O estoque fica separado do produto, num documento por depósito (D-43). O PDV não escuta estoque, e uma venda grava 3 documentos, qualquer que seja o número de itens.
2. Sincronização incremental sobre o cache persistente, com verificação por contagem.
3. A aba Vendas usa paginação e agregações, sem baixar o histórico.
4. Monitor de cota (F9-T08), com o consumo separado por loja.

A meta da DoD-17 é usar no máximo 40% da cota. No pico, uma loja do porte da Crodiloja usa cerca de 22% das leituras. A partir da segunda loja, a meta só se mantém no Blaze (Q-19).

---

## 11. Riscos

| ID | Risco | Mitigação |
|---|---|---|
| RSK-01 | A cota do Spark estoura durante uma feira | §10, monitor de cota e, como seguro, o Blaze com alerta de orçamento (Q-19) |
| RSK-02 | Um tablet com versão antiga grava no formato velho depois da migração | Raiz somente leitura na janela, VersionGate e `index.html` sem cache (F1-T09) |
| RSK-03 | O estoque diverge na migração | Conferência física, simulação, verificação por invariantes e ensaio na homologação |
| RSK-04 | Perda de dados sem PITR | Backup antes de toda escrita, proteção contra exclusão (ligada no R-0006), regras sem `delete`, exclusão sempre lógica e migração por cópia (D-42) |
| RSK-05 | Regressão ao quebrar os god components | Checklist §9 com IDs, E2E de caracterização, capturas de tela antes e depois, e UAT |
| RSK-06 | Venda offline recusada pelo servidor na sincronização | Mesma validação no cliente (Zod igual às regras), testes de regras, `ErrosApp` e alerta na tela |
| RSK-07 | A credencial do firebase-tools expira | `firebase login` (você), sem chave de conta de serviço em disco |
| RSK-08 | O escopo é grande | Fases independentes, cada uma com valor próprio e reversível. Nenhuma depende de terminar tudo |
| RSK-09 | O App Check bloqueia tablets legítimos | Uma a duas semanas em modo de monitoramento antes de aplicar, e tokens de debug |
| RSK-10 | Os dados já foram lidos pela conta desconhecida | Não dá para reverter. A contenção (R-0006) impede novos acessos. O sistema não tem dados de clientes (S-02) |
| RSK-11 | O repositório fica dentro do OneDrive (risco de travas e conflitos em `.git`, `node_modules` e dados do emulador) | Os dados do emulador ficam fora do git. Mover o repositório para fora do OneDrive é recomendado, mas fica a seu critério. A conta do firebase-tools está vinculada ao caminho atual da pasta |
| RSK-12 | O repositório é público (D-40) e os documentos contêm dados de negócio | Nunca commitar backups, sementes, segredos ou e-mails completos; gitleaks (F8-T06); revisão final de segurança (F10-T07) |
| RSK-13 | Vazamento de dados entre lojas | Verificação de membro em toda regra de loja, construtor único de caminhos, testes de isolamento nas regras e no E2E com duas lojas, e cache local apagado na troca de conta (DoD-25) |
| RSK-14 | Uma loja consome a cota de todas | Monitor de cota por loja e Blaze com alerta antes da segunda loja (Q-19) |
| RSK-15 | O limite de 20 leituras das regras por lote estoura em vendas grandes | Venda com 3 documentos (D-43) e medição nos testes de regras com a maior venda real |
| RSK-16 | A reversão depois da virada perde o que foi feito no modelo novo | `reverter-corte.mjs` ensaiado na homologação, janela sem feira e raiz intacta (§6.1) |

---

## 12. Git, commits e registro

**Branches**
- `main`: o que está em produção.
- `refactor/arquitetura`: integração da refatoração.
- `hotfix/<nome>`: correções urgentes, que saem de `main` e voltam para as duas branches.

**Commits**
- Um commit por tarefa, ou uma pequena sequência.
- Formato da mensagem: `tipo(escopo): descrição [Fx-Tyy] (R-nnnn)`.
- Tipos: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `build`, `ci`, `perf` e `security`.

**Push e PR (D-40)**
- A branch `refactor/arquitetura` pode ir para o GitHub.
- Push em `main`, tags, PRs e repositórios novos só com pedido seu.
- O repositório é público: backups, sementes, segredos e e-mails completos nunca vão para ele.

**Tags:** `prod-AAAAMMDD-n` a cada deploy em produção e `v2.0.0` no encerramento.

**Registro:** as regras completas estão no [AGENTS.md](../../AGENTS.md) §3. Resumo:
- toda mudança (código, configuração, dados, infraestrutura ou plano) gera uma entrada `R-nnnn`;
- a entrada vai no **mesmo commit** da mudança;
- ela diz o que foi feito, como verificar e como reverter;
- entradas antigas nunca são editadas.

---

## 13. Glossário

| Termo | Significado |
|---|---|
| Origem | Ponto de venda ou evento (feira). No banco antigo, a coleção se chama `Eventos` |
| Depósito | Local físico de estoque. Uma origem consome de um depósito; sem vínculo, consome do padrão |
| Regra de preço | Configuração por origem: preços específicos, comissão e desconto padrão |
| Promoção | Desconto automático por quantidade (lote ou atingiu) sobre um alvo (geral, categoria, coleção ou produto) |
| Ajuste | Qualquer desconto aplicado na venda: promoção, regra, forma de pagamento ou manual |
| Cascata | Cada ajuste incide sobre o valor que sobrou do anterior |
| Contexto de preço | Referências às versões de regra, promoções e pagamentos usadas na venda |
| Movimento de estoque | Registro imutável de cada entrada ou saída de estoque. O saldo é a soma dos movimentos |
| Versão (`versao`) | Contador de cada documento, usado para impedir atualizações perdidas |
| Caracterização | Teste que registra o comportamento atual, mesmo quando errado, para provar que a refatoração não o mudou sem querer |
| UAT | Teste de aceitação feito por você nos aparelhos reais |
| Semente | Cópia anonimizada dos dados de produção, usada no emulador e na homologação |
| Loja | Um cliente do sistema, com dados isolados: produtos, estoque, vendas, preços e equipe. A Crodiloja é a loja `crodiloja` |
| Membro | Conta que participa de uma loja, com um papel: gerente ou vendedor |
| Plataforma | O sistema como um todo, acima das lojas. O admin da plataforma acessa todas as lojas e cria lojas |
| Variante | A unidade que se vende e se estoca, como um tamanho ou uma cor de um produto. O produto simples tem uma variante só |
| Expansão (E-xx) | Função futura que já tem ponto de encaixe no código (§2.6) |
| Construtor de caminhos | O único módulo que monta caminhos do Firestore (`data/firebase/caminhos.ts`) |
| Arquivo da raiz | As coleções v1 na raiz do banco, somente leitura depois da migração |
| Virada | O momento da janela em que o app e as regras v2 entram no ar |
