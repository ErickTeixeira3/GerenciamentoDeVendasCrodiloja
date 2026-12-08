# Plano de refatoração do Crodiloja

**Data:** 2026-12-07
**Base:** commit `e08771e`, em produção desde o registro R-0003
**Branch de trabalho:** `refactor/arquitetura`
**Atualizações:** R-0006 (contenção executada), R-0007 (respostas do usuário e multi-loja obrigatório), R-0008 (segunda rodada de respostas e expansões futuras) e R-0009 (terceira rodada: empresa acima das lojas, assinatura com limites, edições, lote e validade, todas as expansões preparadas e arquitetura modular extensível)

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
  - isolam as empresas e, dentro de cada uma, as lojas: ninguém lê, lista ou altera dados de uma empresa da qual não é membro, nem de uma loja em que não tem papel;
  - validam o schema, o papel do usuário e os limites do plano;
  - garantem o autor e o horário de cada escrita;
  - não permitem exclusão definitiva;
  - têm 100% de cobertura de testes no emulador.
- **DoD-07** Nenhuma conta acessa uma empresa ou loja sem ser membro ativo, com papel definido. O cadastro de contas segue o desenho escolhido na Q-15. Contas desconhecidas foram removidas.
- **DoD-08** O App Check está aplicado (modo obrigatório) no Firestore e no Auth.
- **DoD-09** O Hosting envia os cabeçalhos de segurança (CSP e outros). O repositório e o histórico do git não têm segredos: a varredura com gitleaks dá 0 ocorrências.
- **DoD-10** A auditoria de cada empresa fica numa coleção só de inclusão, com autor e horário garantidos pelas regras. Toda escrita de entidade gera uma entrada de auditoria no mesmo lote.

### Multiempresa, assinatura e extensibilidade
- **DoD-25** Cada empresa só vê e altera os próprios dados, e cada membro só as lojas em que tem papel (D-25, D-56):
  - todo acesso a dados passa pelo construtor de caminhos com o contexto de empresa e loja, e o `check:caminhos` encontra 0 caminhos montados fora dele;
  - as regras são testadas para cada coleção × papel × operação, inclusive com um membro de outra empresa e um de outra loja da mesma empresa, sempre negados;
  - o E2E com duas empresas na semente, uma delas com duas lojas, mostra que nada de uma aparece na outra, inclusive no cache local depois de trocar de conta;
  - uma empresa criada pelo script da F8-T09 começa vazia e funciona de ponta a ponta.
- **DoD-26** Cada expansão marcada com "Preparar" no §2.6 tem seu ponto de encaixe no código e um teste que o usa. Exemplo: um produto com duas variantes passa por venda, estoque, edição e cancelamento nos testes de domínio.
- **DoD-27** Extensibilidade (§4.8): o módulo de exemplo de `tests/extensao/` usa todos os pontos de extensão sem que nenhum arquivo de `modulos/` seja editado, e o dependency-cruiser não acha violação de camada, de módulo nem ciclo.
- **DoD-28** Assinatura (D-59): os limites de cadastro são aplicados pelas regras e testados (limite atingido é negado; a venda nunca é bloqueada), e o `audit:invariantes` confirma que os contadores de `Uso` e os resumos diários batem com os dados.

### Arquitetura e código
- **DoD-11** Módulos e camadas seguem as regras do §4.3. O dependency-cruiser roda no CI e precisa dar 0 violações e 0 ciclos.
- **DoD-12** 100% de `src/` está em TypeScript `strict`, com `allowJs` desligado e nenhum `any` implícito.
- **DoD-13** Limites de tamanho e estilo:
  - nenhum componente passa de 300 linhas e nenhum outro módulo passa de 400;
  - não existe `style={{}}` com valor fixo;
  - nenhuma cor fica fora dos tokens de design.
- **DoD-14** Lint com 0 erros e 0 avisos. Prettier aplicado. O knip não encontra código morto.

### Testes
- **DoD-15** Cobertura e testes:
  - o `dominio/` de cada módulo e `plataforma/dominio` têm pelo menos 95% de cobertura de branches;
  - todo caso de uso (`aplicacao/`) tem teste em memória e teste de integração no emulador;
  - os testes E2E dos fluxos críticos passam, inclusive o de venda sem rede.

### Desempenho e operação
- **DoD-16** O JavaScript carregado na abertura tem no máximo 250 kB com gzip. Hoje são 299 kB, num único bloco.
- **DoD-17** No pico estimado da escala-alvo (D-06), o consumo diário fica em no máximo 40% da cota do Spark (§10). A medição é feita pelo monitor de cota (F9-T08). A partir da segunda loja, vale o Blaze (D-50).
- **DoD-18** O app abre e registra vendas sem rede. As vendas sincronizam quando a conexão volta, sem duplicar. Isso é comprovado por um teste E2E.
- **DoD-19** O app é um PWA instalável e tira pelo menos 90 no Lighthouse em Desempenho, Acessibilidade e Boas práticas.
- **DoD-20** Acessibilidade:
  - o axe não aponta nenhuma violação séria ou crítica;
  - todas as telas podem ser usadas só com o teclado;
  - os fluxos principais atendem a WCAG 2.2 AA.

### Documentação e aceite
- **DoD-21** Todo commit do refactor tem uma entrada `R-nnnn` no REGISTRO. O script `check:registro` confere isso no CI.
- **DoD-22** O MAPA tem 100% das linhas com status final, e não sobra nenhum arquivo legado em `src/components/` ou `src/services/`.
- **DoD-23** O README e os runbooks estão atualizados: deploy, rollback, backup e restauração, migração, incidente, usuários e papéis, criação de empresa e loja, convites, planos e limites, exportação e encerramento.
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
| D-26 | **Como as lojas ficam separadas:**<br>• um único projeto Firebase, com os dados de cada loja em `Lojas/{lojaId}/…`;<br>• um único módulo monta os caminhos (`data/firebase/caminhos.ts`);<br>• nenhuma consulta atravessa lojas, a não ser a busca das participações da própria conta.<br>Confirmada pelo usuário (Q-13).<br>**Revista pela D-56:** os dados ficam em `Empresas/{empresaId}/…`, com as lojas dentro da empresa, e o construtor de caminhos fica em `plataforma/tenancy/caminhos.ts` (D-62) | IA (técnica) e Usuário | §4.7, §5, F3-T08 |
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
| D-42 | **Migração por cópia:**<br>• os dados da raiz (v1) são copiados e transformados para `Empresas/crodiloja/…` (v2), com a loja `principal` (revisto pela D-56);<br>• a raiz fica congelada, como arquivo e como caminho de reversão;<br>• a partir da F6, o app só conhece o formato v2, sem leitura dupla | IA (técnica) | §6, F6 |
| D-43 | **Estoque num documento por depósito:**<br>• `Estoques/{depositoId}.porVariante` (D-51), com incrementos atômicos;<br>• a baixa de estoque fica dentro da própria venda;<br>• uma venda grava 3 documentos (venda, depósito e auditoria), qualquer que seja o número de itens.<br>Resultado: menos cota e menos verificações nas regras | IA (técnica) | §5.2, §10, RSK-15 |
| D-44 | **Configuração global separada da loja:**<br>• `Sistema/app` guarda o que vale para todos, como a versão mínima do app;<br>• `Empresas/{empresaId}` guarda o perfil, a situação e a assinatura da empresa, e `…/Lojas/{lojaId}` guarda o perfil da loja: nome, fuso, moeda e marca (revisto pelas D-56 e D-59) | IA (técnica) | §5.2, F4-T03 |
| D-45 | **Substituída pela D-57.** **Papéis.** Substitui a D-27.<br>• `admin` é papel da plataforma: acessa todas as lojas, cria e suspende lojas e cria o primeiro gerente de cada uma;<br>• `gerente` administra tudo de uma loja, inclusive equipe, pagamentos, auditoria e exportação;<br>• `vendedor`, conforme a D-46.<br>Uma conta pode participar de várias lojas, com papéis diferentes | Usuário (Q-14, Q-17) e IA (mecanismo) | §5.5, F6-T06, F8 |
| D-46 | **Vendedor.** Substitui a D-28.<br>• registra vendas e edita ou cancela **qualquer** venda da loja, sem prazo;<br>• ajusta, repõe e transfere estoque;<br>• dá desconto manual e desliga descontos automáticos.<br>Não cria origens, não vê custo nem lucro e não mexe em produtos, depósitos, categorias, coleções, preços, promoções, pagamentos nem equipe | Usuário | §5.5, F7-T04 |
| D-47 | **Permissões por ação:** o código e as regras perguntam "pode fazer X?" (`venda.editar`, `estoque.ajustar`…), nunca "é gerente?". A tabela papel → ações fica num lugar só (`plataforma/acesso`, D-62) e é espelhada nas regras, com teste de paridade. Um papel novo ou personalizado vira só uma linha nova | IA (técnica) | §5.5, F2-T11, E-19 |
| D-48 | **Contas e convites:**<br>• nem toda pessoa precisa de conta própria; contas compartilhadas são aceitas, e a venda registra a conta que vendeu;<br>• admin e gerente convidam pelo e-mail para uma loja;<br>• existe "esqueci minha senha", enviado pelo próprio Firebase | Usuário (Q-15) | F8-T11 |
| D-49 | **Pronto para clientes pagantes** (Q-16): a parte técnica fica preparada para cobrar.<br>• situação da loja (`ativa`, `em_teste`, `suspensa`, `encerrada`), aplicada pelas regras;<br>• plano e recursos por loja, para ligar e desligar funções;<br>• exportação e encerramento de loja;<br>• aceite dos termos de uso e da política de privacidade registrado;<br>• backups e PITR no Blaze.<br>A cobrança em si fica para depois (E-16).<br>**Revista pela D-59:** situação, plano e recursos passam a ser da empresa; a loja só fica ativa ou encerrada | Usuário e IA | §5.2, F8-T10, F8-T12, F8-T13 |
| D-50 | **Blaze quando entrar a segunda loja** (Q-19). Até lá, nada depende de Cloud Functions. Os serviços externos ficam atrás de interfaces, para que convites, cobrança e nota fiscal possam rodar no servidor depois, sem mudar telas | Usuário e IA | §4.2, D-05 |
| D-51 | **Variações de produto** (Q-22):<br>• todo produto tem pelo menos uma variante;<br>• estoque, custo, código de barras e itens de venda apontam para a variante;<br>• o produto simples tem uma variante única, com o mesmo id do produto, e a tela não mostra variação até o recurso existir | Usuário e IA | §5.2, M006, M012 |
| D-52 | **Cliente e nota fiscal**, só preparados (Q-21): a venda ganha `clienteId` e `documentoFiscal` vazios; a coleção `Clientes` e a interface `EmissorFiscal` ficam reservadas. A emissão vai exigir o Blaze e um serviço de emissão | Usuário e IA | §5.2, E-01, E-02 |
| D-53 | **Marca e temas** (Q-23):<br>• o sistema tem um nome geral, a escolher depois (Q-25, D-66);<br>• cada loja escolhe as cores entre opções básicas;<br>• todas as cores, espaçamentos e fontes são variáveis (tokens);<br>• o layout vai ser redesenhado em breve, então a refatoração não investe em design | Usuário | F5-T01, Q-26 |
| D-54 | **Um projeto, lojas independentes** (Q-13, Q-18): confirma a D-26. Lojas de clientes diferentes não compartilham nada | Usuário | §4.7 |
| D-55 | **Pagamento:** uma forma só por venda, como hoje (Q-20). O modelo guarda `pagamentos[]` com um item, para permitir divisão no futuro sem migração (E-03) | Usuário e IA | §5.2 |
| D-56 | **Empresa acima das lojas** (Q-27):<br>• o cliente que assina é uma **empresa** (`Empresas/{empresaId}`), com uma ou mais lojas em `Empresas/{empresaId}/Lojas/{lojaId}`;<br>• a empresa é a fronteira de isolamento e de cobrança: empresas diferentes não compartilham nada (D-25, D-54);<br>• dentro da empresa, cada membro só acessa as lojas em que tem papel;<br>• uma conta pode participar de várias empresas e lojas.<br>A Crodiloja é a empresa `crodiloja`, com a loja `principal`. Revisa a D-26, a D-42 e a D-44 | Usuário (Q-27) e IA (mecanismo) | §4.7, §5, §6, F3-T08 |
| D-57 | **Papéis com escopo.** Substitui a D-45.<br>• `admin`: plataforma; acessa todas as empresas, cria empresas e define planos;<br>• `titular`: dono da empresa; pode tudo nela, inclusive lojas, assinatura e gerentes da empresa;<br>• `gerente` da empresa (todas as lojas e o catálogo) ou de uma loja (só aquela loja);<br>• `vendedor`, por loja (D-46).<br>Pela Q-24, `eri…` é admin da plataforma, e `mar…` e `cro…` são gerentes da empresa Crodiloja. O titular está na S-13 | Usuário (Q-14, Q-17, Q-24, Q-27) e IA (mecanismo) | §5.5, M002, F8-T01 |
| D-58 | **O que é da empresa e o que é da loja** (proposta, Q-29):<br>• empresa: catálogo (produtos, variantes, categorias, coleções, fotos e custos), promoções, depósitos, estoque, lotes, equipe, convites, uso e auditoria, e os futuros clientes, fornecedores e financeiro;<br>• loja: perfil, configurações, formas de pagamento, origens, edições, regras de preço, vendas, resumos e o futuro caixa;<br>• `disponivelEm` no produto e `lojaIds` no depósito permitem catálogos e estoques separados ou compartilhados, com o mesmo modelo | IA (proposta) | §5.2, Q-29 |
| D-59 | **Assinatura com níveis e limites:**<br>• `Planos/{planoId}` guarda limites numéricos (`null` = sem limite) e recursos que ligam ou desligam funções;<br>• a empresa guarda a situação (`ativa`, `em_teste`, `suspensa` ou `encerrada`) e uma cópia resolvida do plano, lida pelas regras sem custo extra; a loja só fica ativa ou encerrada;<br>• contadores em `Uso/atual` e `Uso/{AAAA-MM}`, atualizados no mesmo lote de cada operação;<br>• as regras aplicam os limites de cadastro; a venda nunca é bloqueada, só contada (proposta, Q-30);<br>• a Crodiloja fica no plano `interno`, sem limites. Os níveis e valores são definidos depois (Q-30).<br>Revisa a D-49 | Usuário e IA | §5.2, §5.5, F2-T12, F6-T10, F8-T12 |
| D-60 | **Edições de origens** (E-25), preparadas:<br>• `Edicoes` na loja, com origem, nome, período e situação;<br>• a venda ganha `edicaoId`, e o resumo diário soma por edição;<br>• os custos da edição (mesa e outros) são `Lancamentos` com `edicaoId`, o mesmo mecanismo do financeiro (E-15), para não haver dois jeitos de registrar custo;<br>• resultado da edição = lucro das vendas da edição (D-30) − custos da edição.<br>Telas e cálculo entram quando você pedir | Usuário e IA | §5.2, F6-T09 |
| D-61 | **Lote e validade, com o aviso pronto para ligar** (E-13):<br>• `Lotes` na empresa, com validade; `controlaLote` na variante; `porLote` no estoque; `loteId` nos movimentos e no `estoqueAplicado`;<br>• política de saída de lote plugável (FEFO, quando for construída);<br>• aviso: porta `FonteDeAlerta`, configuração `Configuracoes/alertas.validade` (desligada) e índice por validade.<br>A função de aviso não é construída agora | Usuário | §5.2, F2-T13, F6-T09 |
| D-62 | **Monólito modular com módulos hexagonais:**<br>• o app é dividido em módulos de negócio (§4.2), cada um com domínio, aplicação (casos de uso e portas), infraestrutura (adaptadores) e UI;<br>• módulos só se falam pela API pública (`index.ts`), numa direção fixa e sem ciclos;<br>• casos de uso não dependem de React nem do navegador, para poderem rodar no servidor (D-50).<br>Substitui as camadas globais `domain/`, `data/`, `state/` e `features/` do plano anterior. O MAPA tem a tabela de equivalência | IA (técnica) | §4.1 a §4.4, MAPA |
| D-63 | **Pontos de extensão por registro** (aberto para extensão, fechado para modificação): tipos de promoção, pagamento, produto, movimento, status e canal; políticas de lote; etapas da cascata; elos de preço; contribuidores do lote de venda; assinantes de eventos; fontes de alerta; portas para serviços externos; módulos com rotas, menus, ações, recursos, coleções e regras. Expandir é registrar, e não editar (§4.8) | IA (técnica) | §4.8, F2-T14, F4-T08 |
| D-64 | **O modelo evolui sem quebra:**<br>• `schemaVersao` em cada documento, e mappers que leem versões antigas (upcasters) e gravam só a atual;<br>• escrita sempre parcial, para que um aparelho desatualizado não apague campos que não conhece;<br>• campos novos opcionais, regras antes do app e remoção em duas etapas (expand/contract, com `versaoMinimaApp`);<br>• enums abertos.<br>Migração grande só quando não houver outro jeito | IA (técnica) | §5.1, §6 |
| D-65 | **Todas as expansões preparadas** (Q-28): E-01 a E-24, mais E-25 e E-26, pedidas pelo usuário. Preparar = ponto de encaixe com teste (AGENTS.md, regra 14). A E-18 (filiais) entra no próprio modelo (D-56) | Usuário | §2.6, F6-T09 |
| D-66 | **Nome e visual mantidos** (Q-25, Q-26): o nome continua o de hoje, guardado num só lugar (`plataforma/config/marca.ts`), até você escolher outro. A F5 reorganiza o código e os tokens sem redesenhar | Usuário | F5 |
| D-67 | **Brasil, reais e português** (S-11 confirmada): padrão `pt-BR`, `BRL` e `America/Sao_Paulo`, gravados no perfil de cada loja e usados por toda a formatação. Os textos ficam num catálogo (E-23) | Usuário | §5.2, F4-T07 |
| D-68 | **Resumo diário por loja** (E-14): `Resumos/{AAAA-MM-DD}`, atualizado por incremento nos lotes de venda, edição e cancelamento. KPIs e relatórios leem os resumos, e a auditoria confere com as vendas | IA (técnica) | §4.6, §5.2, §10 |
| D-69 | **Eventos de domínio no outbox:** toda operação grava um evento tipado (`VendaRegistrada`, `EstoqueAjustado`…) na `Auditoria`, no mesmo lote. Hoje nenhum assinante é obrigatório; no Blaze, uma função lê dali para notificações, integrações e nota fiscal, sem mudar o app | IA (técnica) | §4.4, F3-T10, E-20 |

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
| A10 | Contenção feita no R-0006. Segurança completa nas regras v2 multiempresa e na F8 | F1-T01, F6-T06 e F8 |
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

O usuário validou as suposições em 2026-12-07 ("o resto ok"), com uma exceção: a S-07 virou a D-36. A S-11 foi confirmada em 2026-12-08 (D-67). A S-12 deixou de afetar permissões (D-46). A S-13 é nova e precisa de validação.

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
| S-11 | Todas as lojas ficam no Brasil e usam reais, português e o horário de Brasília. Mesmo assim, fuso e moeda ficam gravados no perfil de cada loja | Confirmada (D-67) | Formatação, datas e relatórios teriam de variar por loja |
| S-12 | Nas vendas antigas, `criadoPor` (o e-mail de quem registrou) identifica o vendedor. A migração o converte em `vendedorUid`, usado na regra "o vendedor edita as próprias vendas". Hoje são 73 vendas da `mar…`, 42 da `cro…` e 3 da `eri…` | Não afeta mais permissões, porque o vendedor edita qualquer venda (D-46). Serve só para histórico e relatórios | — |
| S-13 | O titular da empresa Crodiloja (D-57) é a sua conta (`eri…`), que também é admin da plataforma. `mar…` e `cro…` são gerentes da empresa (Q-24) | A validar | O titular seria outra conta. Muda só a M002 |

### 2.4 Perguntas respondidas

Respostas do usuário em 2026-12-07 (primeira rodada) e 2026-12-08 (segunda e terceira rodadas). As citações são literais.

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
| Q-24 | Papel de cada conta | "exatamente assim" | D-57 e M002 |
| Q-25 | Nome do sistema | "decidir depois, não mude o nome por ora" | D-66 |
| Q-26 | Redesenho do layout | "mantém o visual, o layout mexe depois" | D-66 |
| Q-27 | Filiais | "sim, um mesmo cliente pode ter mais de uma loja e acessar mais de uma" | D-56, D-57 e D-58 |
| S-11 | Brasil e reais | "sim" | D-67 |
| — | Assinatura | "Uma coisa importante é que terão níveis de assinatura, também. não sei se é relevante, mas terão travas de quantidade de produtos, quantidade de vendas e etc" | D-59, E-26 e Q-30 |
| — | Edições de origens | "Também uma função que terá depois é de registrar eventos. tipo hoje tem a origem shinobi, por exemplo, mas uma edição da shinobi acontece nos dias x e y. no futuro eu vou ter que conseguir registrar que tipo essa edição aconteceu nos dias x e y, que a mesa foi x reais, que eu tive tais e tais custos e depois eu posso ver quanto que aquela edição rendeu" | D-60 e E-25 |
| Q-28 | Expansões | "E1 a 9 - preparar todas / e10 a 13 - preparar todas, inclusive lote e validade, com preparo para aviso em caso de validade. não desenvolver a função, mas deixar pronto já / e14 e 15 - preparar os dois / e16 a 24 - preparar todos" | D-61 e D-65; §2.6 |
| — | Arquitetura | "Sei que é impossivel que um código permaneça imutável, mas eu não quero ter que refazer coisas do 0. é estritamente empírico que o código possa receber diversos tipos de expasões no futuro sem a necessidade de puxadinhas, tudo o mais alinhado o possível com padrões de projeto e arquitetura de software e dados." | D-62 a D-64; §4.8 |

### 2.5 Perguntas em aberto

| ID | Pergunta | Proposta da IA | Precisa até |
|---|---|---|---|
| Q-29 | **Catálogo da empresa:** numa empresa com várias lojas, produtos, categorias, coleções, promoções, depósitos e estoque são da empresa (compartilhados) ou de cada loja? | Da empresa (D-58). Cada produto diz em que lojas aparece (`disponivelEm`), e cada depósito diz que lojas o usam (`lojaIds`). Quem quiser catálogos separados consegue com o mesmo modelo, e quem quiser um catálogo único não cadastra nada duas vezes. O caminho contrário (catálogo por loja) não deixaria compartilhar depois sem migração. Consequência: quem edita o catálogo é o titular ou um gerente da empresa; o gerente de uma loja só não edita | F6-T01 |
| Q-30 | **Limites da assinatura (D-59):**<br>a) que níveis existem, com que limites e recursos;<br>b) o que acontece quando um limite é atingido;<br>c) uma venda cancelada devolve a contagem do mês? | a) Decidir depois. O mecanismo aceita qualquer limite numérico e qualquer recurso. A Crodiloja fica no plano `interno`, sem limites.<br>b) Cadastros (produtos, lojas, depósitos, membros e fotos) são bloqueados no limite, pelas regras, com aviso antes. **A venda nunca é bloqueada**, porque pode ter sido feita sem rede numa feira: ela é contada, e o app avisa em 80% e em 100%. O excedente vira conversa comercial (mudar de plano).<br>c) Não: o limite conta vendas registradas | a) F8-T12; b) e c) F6-T01 |
| Q-31 | Preparar também as expansões E-27 a E-30 (§2.6), propostas pela IA? | Sim, as quatro. O custo agora é pequeno: campos opcionais, um tipo de alerta e coleções reservadas | F6-T01 |

A S-13 (§2.3), sobre o titular da empresa Crodiloja, também precisa de validação até a F6-T04.

### 2.6 Expansões futuras

**Preparar** quer dizer deixar o ponto de encaixe pronto (um campo, um tipo, uma coleção reservada, uma porta ou um registro), com um teste que o usa, sem construir a função (AGENTS.md, regra 14). Assim, a expansão vira um acréscimo, e não uma reescrita. O §4.8 explica como cada tipo de expansão entra.

**Decisão do usuário (Q-28, 2026-12-08):** preparar todas, de E-01 a E-24, inclusive lote e validade com o aviso de validade pronto para ser ligado (E-13) e o financeiro (E-15). As E-25 e E-26 vieram de pedidos feitos na mesma resposta. As E-27 a E-30 são propostas da IA (Q-31).

**Coleção reservada:** o nome e o escopo já estão declarados no módulo e nas regras, que negam tudo até a função existir. Nenhum documento é criado.

**Como o teste prova o encaixe sem construir a função:** o código de produção registra só o que existe hoje. O teste registra uma entrada de mentira (um tipo `kit`, uma política de lote, uma fonte de alerta) e mostra que ela funciona sem editar nada do que já existe.

| ID | Expansão | Ponto de encaixe que fica pronto | Tarefas | Situação |
|---|---|---|---|---|
| E-01 | Clientes: cadastro, histórico de compras, fidelidade e fiado | `clienteId` na venda; `Clientes` reservada na empresa, com os dados pessoais só ali (S-02); o fiado entra como forma de pagamento e a fidelidade como etapa da cascata, pelos registros | F6-T01, F6-T09 | Preparar (decidido) |
| E-02 | Nota fiscal (NFC-e e NF-e) | `documentoFiscal` na venda; `documento` (CNPJ ou CPF) na empresa; evento `VendaRegistrada` no outbox; porta `EmissorFiscal`. Exige Blaze e um serviço de emissão | F3-T10, F6-T09 | Preparar (decidido) |
| E-03 | Pagamento dividido e parcelado | `pagamentos[]` com `parcelas` (D-55) | F6-T01 | Preparar (decidido) |
| E-04 | Pix com QR code e confirmação automática; maquininha integrada | Porta `ProvedorPagamento`; registro de formas de pagamento; `pagamentos[].transacao` reservado. Exige Blaze | F2-T14, F6-T09 | Preparar (decidido) |
| E-05 | Caixa: abertura, fechamento, sangria, suprimento e conferência | `caixaId` na venda; `Caixas` reservada na loja; contribuidor do lote de venda | F3-T10, F6-T09 | Preparar (decidido) |
| E-06 | Trocas e devoluções parciais, com vale-troca | Devolução como operação sobre a venda, com o mesmo planejador de estoque da edição; status `devolvida` e forma "vale-troca" pelos registros | F2-T14, F7-T04 | Preparar (decidido) |
| E-07 | Orçamentos, pedidos e encomendas | Status da venda como máquina de estados registrável; cada estado diz se consome estoque | F2-T14 | Preparar (decidido) |
| E-08 | Venda online: catálogo público, loja virtual e marketplaces | `canal` na venda; `canais` e `disponivelEm` no produto; casos de uso sem tela, prontos para rodar no servidor | F3-T09, F6-T01 | Preparar (decidido) |
| E-09 | Comissão e metas por vendedor | `comissoes[]` com `beneficiarioUid`; `vendedorUid` em toda venda e `porVendedor` no resumo diário | F6-T01 | Preparar (decidido) |
| E-10 | Fornecedores e compras (entrada de mercadoria com custo) | Movimento `ENTRADA_COMPRA` pelo registro; `Fornecedores` reservada; `fornecedorId` e custo no lote; o custo da compra entra no histórico de custos | F2-T14, F6-T09 | Preparar (decidido) |
| E-11 | Kits (um produto que baixa o estoque de vários) e produtos sem estoque (serviços) | `tipo` do produto (registro), `controlaEstoque` e `componentes`; `estoqueAplicado` independente das linhas da venda | F2-T13, F6-T01 | Preparar (decidido) |
| E-12 | Venda por peso ou medida (kg, metro) | `Quantidade` com `unidade` e `casasDecimais` na variante, guardada como inteiro na menor unidade (por exemplo, gramas). A Crodiloja continua com unidades inteiras (D-33) | F2-T13, F6-T01 | Preparar (decidido) |
| E-13 | Lote e validade, com o aviso de validade pronto para ligar | D-61: `Lotes`, `controlaLote`, `porLote`, `loteId` em movimentos e na venda, política de saída de lote plugável, `Configuracoes/alertas.validade` desligada, porta `FonteDeAlerta` e índice por validade. O aviso em si não é construído | F2-T13, F2-T14, F6-T09 | Preparar (decidido) |
| E-14 | Relatórios avançados, gráficos e exportação | Resumos diários por loja (D-68) e registro de relatórios. O resumo é construído, porque é a base dos KPIs; relatórios novos entram pelo registro | F6-T01, F9-T02 | Preparar (decidido) |
| E-15 | Financeiro: contas a pagar e a receber, fluxo de caixa | `Lancamentos` reservada na empresa (tipo, categoria, valor, data, `lojaId` e `edicaoId`); as receitas já estão nos resumos; o módulo entra pelo registro | F6-T09 | Preparar (decidido) |
| E-16 | Cobrança da assinatura: planos, teste grátis e inadimplência | Situação e assinatura da empresa, planos e uso (D-59); porta `ProvedorCobranca`. Exige Blaze | F6-T10, F8-T12 | Preparar (decidido) |
| E-17 | Cadastro sozinho de empresa nova, com teste grátis | "Criar empresa" é um caso de uso único (F8-T09), hoje chamado por script e pela tela do admin; `testeDias` no plano | F8-T09 | Preparar (decidido) |
| E-18 | Filiais de um mesmo cliente | **Entra no próprio modelo** (D-56, D-58): empresa com várias lojas, catálogo e estoque da empresa, transferência entre lojas e relatórios somados pelos resumos. As telas de visão consolidada ficam para depois | F6 | Decidido (Q-27) |
| E-19 | Papéis personalizados, como "caixa" ou "estoquista" | Permissões por ação com escopo (D-47, D-57); `Papeis` reservada na empresa; regras geradas a partir da tabela de ações | F2-T11, F6-T06 | Preparar (decidido) |
| E-20 | Notificações (e-mail, WhatsApp, push) e integrações (API, webhooks) | Eventos de domínio no outbox da `Auditoria` (D-69); registro de assinantes; porta `Notificador` | F3-T10 | Preparar (decidido) |
| E-21 | Impressora de cupom, leitor de código de barras e balança | Porta `Periferico`; código de barras por variante (D-51); quantidade em gramas para a balança (E-12) | F6-T09 | Preparar (decidido) |
| E-22 | Aplicativo instalado (Android e iOS) | PWA (F9-T04); casos de uso sem APIs do navegador; armazenamento local atrás de uma porta | F3-T09, F9-T04 | Preparar (decidido) |
| E-23 | Outros idiomas e moedas | Catálogo de textos (`t()`), formatação pela localidade da loja e moeda gravada na loja (D-67) | F4-T07 | Preparar (decidido) |
| E-24 | Verificação em duas etapas para admin, titular e gerentes | Cada ação pode exigir segundo fator (`exigeSegundoFator` na tabela de ações), aplicado quando o Identity Platform for ligado. Exige Blaze | F2-T11 | Preparar (decidido) |
| E-25 | **Edições de origens** (eventos): datas, custo da mesa, outros custos e quanto a edição rendeu | D-60: `Edicoes` reservada na loja, `edicaoId` na venda, `porEdicao` no resumo, custos como `Lancamentos` com `edicaoId` e índice por edição. As vendas antigas podem ser atribuídas depois, por origem e período | F6-T01, F6-T09 | Preparar (pedido do usuário) |
| E-26 | **Níveis de assinatura com limites** (produtos, vendas e outros) | D-59: `Planos`, assinatura na empresa, contadores de `Uso` e limites aplicados pelas regras. O mecanismo é construído agora, porque os contadores precisam existir desde o primeiro dado; os níveis e valores vêm depois (Q-30) | F2-T12, F6-T10, F8-T12 | Mecanismo construído (pedido do usuário) |
| E-27 | Estoque mínimo e aviso de reposição | `estoqueMinimo` opcional por variante e depósito, e uma fonte de alerta pelo mesmo mecanismo da validade | F6-T09 | Proposta (Q-31) |
| E-28 | Importar e exportar planilhas (produtos, estoque e vendas) | Casos de uso em lote, com o mesmo schema de validação e relatório de erro por linha; exportação pelo catálogo de coleções | F8-T10 | Proposta (Q-31) |
| E-29 | Inventário pelo app: contagem por depósito, com conferência | Movimento `INVENTARIO` (já existe); `Inventarios` reservada na empresa | F6-T09 | Proposta (Q-31) |
| E-30 | Pedidos de LGPD dos clientes: acesso, correção e exclusão | Dados pessoais só em `Clientes`; a venda guarda só o `clienteId`; a anonimização mexe só no documento do cliente, sem tocar nas vendas | F6-T01 | Proposta (Q-31) |

---

## 3. Ambientes e segurança dos dados reais

### 3.1 Ambientes

| Ambiente | O que é | Dados | Quem escreve |
|---|---|---|---|
| **E0, Produção** | Projeto `crodiloja-599eb` (Spark), em `southamerica-east1` | Reais | O app, pelos usuários. A IA **só com confirmação** (D-01) |
| **E1, Emulador** | Firebase Emulator Suite local (Auth e Firestore) | Cópia anonimizada do backup, com os mesmos IDs (F0-T06). Inclui os dados de teste da produção, ativos (D-35), e, a partir da F6, uma segunda empresa fictícia, com duas lojas | Livre. É onde todo o trabalho e todos os testes acontecem |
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
  - Depois da F6, percorre as coleções globais e `Empresas/*`, guiado pelas coleções declaradas pelos módulos (§4.8), e também pode rodar para uma empresa só (`--empresa`). A mesma rotina serve à exportação de uma empresa ou loja (F8-T10).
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

### 4.1 Visão geral: monólito modular (D-62)

O app continua sendo um só (um build e um deploy), mas dividido em **módulos de negócio** independentes. Cada módulo tem camadas internas no estilo hexagonal (portas e adaptadores). Isso dá três garantias:
- uma função nova entra como módulo novo ou por um ponto de extensão, sem editar os módulos que já existem (§4.8);
- as regras de negócio não dependem de React nem do Firebase: são testadas sozinhas e, no Blaze, podem rodar no servidor sem reescrita (D-50);
- cada módulo pode ser lido e alterado sem conhecer os outros.

```
┌──────────────────────────────────────────────────────────────────────┐
│ app/         composição: módulos ativos, rotas, gates, providers     │
├──────────────────────────────────────────────────────────────────────┤
│ modulos/     catalogo · estoque · precificacao · promocoes ·         │
│              pagamentos · vendas · origens · relatorios · equipe ·   │
│              empresa · admin    (futuros: clientes, fiscal, caixa,   │
│              compras, financeiro…)                                   │
│                                                                      │
│   cada um:   ui ──► aplicacao ──► dominio                            │
│                        ▲                                             │
│              infra ────┘  (implementa as portas da aplicacao)        │
├──────────────────────────────────────────────────────────────────────┤
│ plataforma/  núcleo comum: dominio, acesso, assinatura, tenancy,     │
│              eventos, alertas, registros, infra, i18n, ui, config    │
└──────────────────────────────────────────────────────────────────────┘
```

**As camadas de um módulo**

| Camada | O que tem | Não pode ter |
|---|---|---|
| `dominio/` | Entidades, objetos de valor e regras puras: cálculo, validação, planejamento de estoque | React, Firebase, navegador; relógio e aleatoriedade só por injeção |
| `aplicacao/` | Casos de uso (uma operação de negócio cada) e as **portas**, as interfaces de que eles precisam: repositórios, provedores externos, relógio | React, Firebase, APIs do navegador |
| `infra/` | **Adaptadores** que implementam as portas: repositórios do Firestore, schemas Zod e mappers (formato gravado ↔ domínio, com upcasters, D-64) | Regras de negócio |
| `ui/` | Telas, componentes, hooks e a store (Zustand) do módulo | Firebase e qualquer `infra/` |
| `index.ts` | A API pública do módulo e a definição dele (`ModuloDef`, §4.8). É a única porta de entrada para outros módulos e para o `app/` | — |

### 4.2 Estrutura de pastas

```
src/
  app/
    main.tsx  App.tsx  router.tsx
    modulos.ts     lista dos módulos ativos; cada um traz rotas, menus, ações, recursos e extensões (§4.8)
    composicao.ts  raiz de composição: liga cada porta à implementação (Firestore no app, memória nos testes)
    providers/     Auth, Tema, I18n, Toast, Confirm, Conexao
    gates/         AuthGate, EmpresaLojaGate, PermissaoGate, RecursoGate, VersionGate, ErrorBoundary
    layout/        AppShell, Navbar, SeletorEmpresaLoja, SeletorOrigem, CentralDeAvisos (reservada, D-61)
  plataforma/
    dominio/       dinheiro (Centavos, Bp, Ajuste), quantidade (unidade e casas, E-12), datas, texto (busca
                   sem acento), ordenacao (collator pt-BR), ids, Result, erros de domínio, EventoDeDominio
    acesso/        ações com escopo, papéis e pode(acao, contexto) (D-47, D-57); fonte das funções das regras
    assinatura/    recursos e limites do plano: temRecurso(), verificarLimite() (D-59)
    tenancy/       contexto (conta, empresa e loja), sessão e caminhos.ts, o ÚNICO construtor de caminhos
    eventos/       catálogo de eventos de domínio e gravação na Auditoria, no mesmo lote (D-69)
    alertas/       tipo Alerta, porta FonteDeAlerta e registro de fontes, vazio no início (D-61)
    registros/     criarRegistro<T>() e ModuloDef, a base de todos os pontos de extensão (§4.8)
    infra/         firebase/ (client e errors), auth/, UnidadeDeTrabalho (lote e transação), RepositorioBase
                   (metadados, exclusão lógica, versão, schemaVersao e auditoria), sync/ e armazenamento
                   local (chaves por conta, empresa e loja)
    i18n/          t(), catálogo pt-BR e formatação de moeda, número e data pela localidade da loja (D-67)
    ui/            componentes base (Button, Field, Modal, BottomSheet, Lightbox, Tabs, SegmentedControl,
                   ToggleSwitch, CurrencyInput, PercentInput, SearchInput, Badge, KpiCard, EmptyState,
                   MultiSelect, AdjustmentField, Spinner, Toast, ConfirmDialog), hooks genéricos
                   (useMediaQuery, useEscapeKey, usePersistentState, useAsyncAction, useOnlineStatus),
                   tokens.css, base.css e temas (D-53)
    config/        ambiente (env), marca (nome do sistema, D-66) e breakpoints
  modulos/
    catalogo/      produtos, variantes, tipos de produto, categorias, coleções, fotos, custos e disponibilidade
    estoque/       depósitos, saldos, movimentos, transferências, lotes e validade (D-61)
    precificacao/  cadeia de preço e regras por origem
    promocoes/     estratégias de promoção (registro)
    pagamentos/    formas de pagamento (registro), taxas e descontos
    vendas/        checkout (motores e cascata), PDV, registrar, editar, cancelar e histórico
    origens/       origens e edições (D-60)
    relatorios/    resumos diários, KPIs, resultado de edição e catálogo de relatórios
    equipe/        login, contas, membros, convites e papéis
    empresa/       perfil da empresa e das lojas, configurações, tema, plano e uso vistos pelo cliente,
                   auditoria e exportação
    admin/         plataforma: empresas, lojas, planos e erros do app (só admin)
    <modulo>/      dominio/  aplicacao/  infra/  ui/  index.ts  regras.rules (trecho das regras, §4.8)
scripts/
  ops/         backup-prod (inteiro ou por empresa), restaurar, contas (somente leitura), cota
  admin/       empresas e lojas (criar, suspender), membros, planos e plataforma (claim); exigem --confirmar
  migrations/  executor + M001…M016 + reverter-corte; os mappers v1 ficam só aqui
  seed/        backup → emulador e homologação (anonimizado), com uma segunda empresa fictícia de duas lojas
  audit/       schema, invariantes, isolamento, contadores de uso, resumos e estoque
  rules/       monta o firestore.rules a partir dos trechos dos módulos e da tabela de ações
tests/
  rules/       @firebase/rules-unit-testing, com duas empresas e duas lojas na mesma empresa
  e2e/         Playwright (com tag dos IDs do checklist)
  extensao/    módulo de exemplo que só existe nos testes (DoD-27)
firestore.rules (gerado a partir da F6-T06) · firestore.indexes.json · firebase.json · .env.* · .gitattributes · tsconfig.json
```

**Módulos futuros** (clientes, fiscal, caixa, compras, financeiro) só ganham pasta quando forem construídos. Até lá, o ponto de encaixe deles fica nos módulos que existem: campos, coleções reservadas, eventos e registros (§2.6, §4.8). Pasta vazia seria código morto.

### 4.3 Regras de dependência

Verificadas no CI pelo dependency-cruiser (DoD-11): 0 violações e 0 ciclos.

**Dentro de um módulo**

| Camada | Pode importar | Não pode importar |
|---|---|---|
| `dominio` | o próprio `dominio`; `plataforma/dominio`; o domínio de módulos de que depende, pelo `index.ts` deles | React, Firebase, `aplicacao`, `infra`, `ui` |
| `aplicacao` | o próprio `dominio`; `plataforma/{dominio,acesso,assinatura,eventos,alertas,registros}`; a API pública dos módulos de que depende | React, Firebase, `infra`, `ui`, APIs do navegador |
| `infra` | a própria `aplicacao` e o próprio `dominio`; `plataforma/{infra,tenancy}`; Firebase | `ui`; outros módulos |
| `ui` | a própria `aplicacao` e o próprio `dominio`; `plataforma/{ui,i18n,acesso,assinatura,tenancy}`; React | Firebase; qualquer `infra` |

**Entre módulos**
- Um módulo só importa outro pelo `index.ts` dele. Importar um arquivo interno de outro módulo é erro.
- As dependências formam um grafo sem ciclos, com direção fixa:

| Módulo | Pode depender de |
|---|---|
| `catalogo`, `pagamentos`, `equipe`, `empresa` | nenhum outro módulo |
| `estoque`, `promocoes` | `catalogo` |
| `origens` | `estoque` (só o id e o nome do depósito) |
| `precificacao` | `catalogo`, `origens` |
| `vendas` | `catalogo`, `estoque`, `precificacao`, `promocoes`, `pagamentos`, `origens` |
| `relatorios` | `vendas`, `catalogo`, `estoque`, `origens` |
| `admin` | `empresa`, `equipe` |
| módulos futuros | os que já existem |

- **Os módulos antigos nunca dependem dos novos.** Um módulo novo (clientes, caixa, fiscal…) se encaixa pelos registros e eventos dos antigos (§4.8), sem que eles precisem importá-lo. É isso que evita o puxadinho.

**Plataforma e app**
- `plataforma/` não importa nada de `modulos/` nem de `app/`. Ela conhece os módulos só pelos registros, em tempo de execução.
- `app/` pode importar tudo: é a raiz de composição.

**Regra do isolamento (D-25, D-56)**
- Só `plataforma/tenancy/caminhos.ts` monta caminhos do Firestore, e só para coleções declaradas por algum módulo (§4.8).
- O script `check:caminhos`, que roda no `verify`, falha se encontrar `collection(`, `doc(` ou `collectionGroup(` fora de `plataforma/infra` e de `caminhos.ts`, ou um nome de coleção escrito fora da declaração do módulo.
- `collectionGroup` só é permitido em `Membros`.

### 4.4 Padrões de projeto

| Padrão | Onde | Por quê |
|---|---|---|
| Monólito modular | `modulos/` | Contextos de negócio separados num único app, sem o custo de vários serviços. Um módulo pode virar serviço depois, porque já fala por portas |
| Portas e adaptadores (hexagonal) | `aplicacao/` (portas) e `infra/` (adaptadores) | Casos de uso sem Firebase: testados em memória e prontos para rodar no servidor (D-50) |
| Raiz de composição | `app/composicao.ts` | Um só lugar decide que implementação atende cada porta: Firestore, emulador ou memória |
| Registro (plugin) e Strategy | `plataforma/registros` e os registros dos módulos (§4.8) | Tipos novos (promoção, pagamento, produto, movimento, status) entram registrando uma estratégia, sem `if` espalhado |
| Pipeline | etapas da cascata, em `modulos/vendas/dominio/checkout` | Cada desconto é uma etapa pura. Uma etapa nova entra numa posição declarada, numa versão nova do motor |
| Chain of Responsibility | cadeia de preço, em `modulos/precificacao` | Preço unitário: produto → coleção → categoria → tabela. Um elo novo (preço por loja ou por cliente) entra sem mexer nos outros |
| Repository e Factory | `infra/` de cada módulo, sobre `plataforma/infra/RepositorioBase` | Metadados, exclusão lógica, versão e auditoria num lugar só (hoje o bloco de auditoria aparece 33×) |
| Mapper / Anti-Corruption Layer, com upcasters | `infra/mappers` de cada módulo | O formato gravado não vaza. Documentos de versões antigas são lidos e convertidos para a atual (D-64) |
| Unit of Work | `plataforma/infra/UnidadeDeTrabalho` | Cada operação é um lote ou uma transação atômica, mesmo quando vários módulos contribuem: venda, estoque, resumo, uso e auditoria |
| Eventos de domínio com outbox | `plataforma/eventos` → `Auditoria` | Toda operação grava um evento tipado no mesmo lote. Notificações, integrações e nota fiscal leem dali depois, sem mudar quem gerou o evento (D-69) |
| Feature toggle por plano | `plataforma/assinatura` e `RecursoGate` | Recursos ligados e desligados por empresa, pelo plano (D-59) |
| Specification | `plataforma/acesso` e `plataforma/assinatura` | "Pode fazer X?" e "está dentro do limite?" são regras nomeadas e testáveis, espelhadas nas regras do Firestore |
| Reducer / State Machine | carrinho, formulários e status da venda | Transições explícitas e testáveis. Status novos (orçamento, pedido) entram como estados novos (E-07) |
| Observer com store e seletores | `ui/` de cada módulo | Um listener por coleção para o app todo, sem re-render global |
| Value Object | `Centavos`, `Bp`, `Ajuste`, `Quantidade` | Impossível misturar reais com centavos, percentual com valor ou unidade com grama |
| Event Sourcing leve | `MovimentosEstoque` e `estoqueDelta` | O estoque é auditável e reconciliável pela soma dos movimentos |
| Optimistic Concurrency | campo `versao` + regras | Fim das atualizações perdidas sem precisar de servidor |
| Versioned Entity | subcoleções `Versoes` | "Como era na época" para preços, regras, promoções e pagamentos |
| Multi-tenant por caminho | `plataforma/tenancy` e `EmpresaLojaGate` | A empresa e a loja entram uma vez, na criação dos repositórios. O resto do código não sabe que existem outras empresas (D-25, D-56) |
| Expand / contract | evolução do modelo (D-64) | Campos novos entram opcionais; o que sai só sai depois que todos os aparelhos atualizaram (`versaoMinimaApp`) |

### 4.5 Stack

| Área | Escolha |
|---|---|
| Base | React 19, Vite 8 e Firebase JS SDK (os mesmos de hoje), em TypeScript `strict` |
| Rotas | React Router (modo history; o Hosting já reescreve para `index.html`), com rotas lazy |
| Estado | Zustand (uma store por módulo, seletores e `persist` para o carrinho) |
| Validação | Zod, com o mesmo schema validando o mapper e espelhado nas regras |
| Estilo | CSS Modules e tokens em CSS custom properties (temas claro e escuro) |
| Testes | Vitest, Testing Library, jsdom, fast-check (propriedades), Playwright (E2E e capturas de tela), `@firebase/rules-unit-testing` e axe |
| Qualidade | oxlint, Prettier, dependency-cruiser, knip, size-limit, gitleaks e lefthook (hooks do git) |
| PWA | vite-plugin-pwa (Workbox) e fonte Inter local (@fontsource) |
| Scripts | Node 24 e firebase-admin com a credencial do dono vinda do firebase-tools, mantida só em memória (sem chave de conta de serviço) |

As versões exatas são as estáveis no momento da instalação e ficam anotadas no REGISTRO.

### 4.6 Fluxos críticos

**Entrar e escolher a empresa e a loja**

1. Login no Auth.
2. O app consulta as participações da conta: `collectionGroup('Membros').where('uid', '==', uid)`. Cada documento é de uma empresa e diz o papel na empresa e as lojas da conta. As regras só devolvem os documentos da própria conta. O admin da plataforma também vê a lista de empresas.
3. Com uma loja só, entra direto. Com mais de uma, na mesma empresa ou em empresas diferentes, mostra a escolha e lembra a última (`Usuarios/{uid}.ultimoContexto`).
4. A empresa e a loja ficam na URL (`/e/{empresaId}/l/{lojaId}/pdv`). O `EmpresaLojaGate` confere a participação, a situação da empresa e da loja e os recursos do plano. Se faltar algo, mostra "sem acesso", "empresa suspensa" ou "recurso fora do plano".
5. Se a conta que entrou for diferente da anterior neste aparelho, o cache local do Firestore e os rascunhos são apagados antes de carregar qualquer dado.

**Registrar venda (funciona offline)**

1. O carrinho ganha um `vendaId`, gerado no aparelho, assim que recebe o primeiro item. O id fica no rascunho persistido, separado por conta, empresa e loja.
2. `calcularCheckout` (domínio de vendas) produz os itens, os ajustes, os totais, as comissões, o `contextoPreco` e o `estoqueAplicado`, com o lote quando a variante controla lote (D-61).
3. `registrarVenda` abre uma `UnidadeDeTrabalho` e monta **um único `writeBatch`, sem nenhuma leitura** (D-43):
   - cria `Empresas/{empresaId}/Lojas/{lojaId}/Vendas/{vendaId}`;
   - incrementa `Empresas/{empresaId}/Estoques/{depositoId}`, um campo por variante e, se houver, por lote (D-51, D-61);
   - incrementa `…/Lojas/{lojaId}/Resumos/{AAAA-MM-DD}`, o resumo do dia no fuso da loja (D-68);
   - incrementa `Empresas/{empresaId}/Uso/{AAAA-MM}.vendas` (D-59);
   - cria `Empresas/{empresaId}/Auditoria/Venda-{vendaId}-1`, com o evento `VendaRegistrada` e o `estoqueDelta` (D-69).

   Os três incrementos vêm de **contribuidores do lote de venda**, registrados pelos módulos de estoque, relatórios e assinatura (§4.8). Um módulo futuro, como o caixa (E-05), entra do mesmo jeito. Um contribuidor não lê nada: só cria ou incrementa.
4. O commit é aplicado no cache local na hora. A tela mostra **"Venda registrada"**, com o indicador **"pendente"** até a confirmação do servidor.
5. **Duplicidade é impossível:**
   - os ids são determinísticos;
   - as regras só permitem criar `Vendas` e `Auditoria`;
   - um reenvio vira atualização, que as regras negam, e o lote inteiro é rejeitado, inclusive os incrementos.
6. **Limite do plano:** a venda nunca é bloqueada; ela só é contada (D-59, Q-30).
7. Se o servidor rejeitar a venda (regra), aparece um alerta. O rascunho fica guardado para revisão e o erro é registrado em `ErrosApp`.

**Editar ou cancelar venda (exige conexão)**

1. Uma `runTransaction` lê a venda e confere o `status`, a `versao` esperada e a permissão (D-47).
2. O domínio planeja os novos totais e a diferença de estoque em relação ao `estoqueAplicado` (§5.7).
3. A transação grava a venda com `versao + 1`, os incrementos nos documentos de depósito, a diferença no resumo do dia da venda e a auditoria. Os contribuidores do lote de venda também participam aqui.
4. As regras exigem `versao == anterior + 1`: um segundo aparelho desatualizado é recusado.

**Cadastro com limite do plano**

1. A tela mostra o uso e o limite antes de salvar, como "480 de 500 produtos".
2. O caso de uso grava num lote: o documento novo, o incremento em `Uso/atual` e a auditoria.
3. As regras conferem que `getAfter(Uso/atual)` ficou dentro do limite do plano da empresa. Se passar, o lote é negado e a tela explica o motivo.
4. A exclusão lógica devolve 1 ao contador; restaurar consome de novo.
5. Se o plano tiver limite para aquele cadastro, o app exige conexão para salvar, para que um cadastro não seja recusado depois. Sem limite, como no plano `interno` da Crodiloja, nada muda.

**Sincronização incremental (F9-T01)**

- **Catálogo e configurações:**
  1. Lê do cache persistente.
  2. Escuta só `where('atualizadoEm', '>', ultimaSync − margem)`.
  3. Confere a contagem com `count()` (1 leitura). Se divergir, faz uma ressincronização completa.
- **Vendas:** lista por período, paginada. Os KPIs vêm dos resumos diários (D-68) e, com filtro, de agregações (F9-T02).

**Versão mínima**

- O `VersionGate` compara a versão do app com `Sistema/app.versaoMinimaApp` (D-44).
- Se a versão do aparelho for menor, ele bloqueia o app e mostra "Atualizar agora".
- É isso que garante que nenhum tablet antigo grave no formato velho depois de uma migração.

### 4.7 Multiempresa e multiloja (D-25, D-54, D-56 a D-58)

**Requisito:** cada cliente só acessa e altera os próprios dados. Para o usuário, isso é "estritamente importante e obrigatório", e o código inteiro já deve nascer preparado. Um mesmo cliente pode ter várias lojas, e uma pessoa pode acessar mais de uma (Q-27).

**Modelo em três níveis**
- **Plataforma:** um único projeto Firebase, um único app e um único conjunto de contas. Planos, versão mínima e erros do app são globais. O admin da plataforma (claim `plataformaAdmin`, dada por script) acessa todas as empresas (D-57).
- **Empresa** (`Empresas/{empresaId}`): o cliente que assina. É a fronteira de isolamento e de cobrança, e guarda o que as lojas compartilham: catálogo, estoque, equipe, uso e auditoria (D-58).
- **Loja** (`Empresas/{empresaId}/Lojas/{lojaId}`): um ponto de venda da empresa, com configurações, origens, edições, regras de preço, vendas e resumos próprios.
- **Conta:** é global (Auth). Participa de empresas por `Empresas/{empresaId}/Membros/{uid}`, com um papel na empresa e um papel por loja (D-57).

A Crodiloja é a empresa `crodiloja`, com a loja `principal`. Empresas e lojas novas recebem ids gerados, que não dependem do nome.

**Quatro camadas de proteção**
1. **Regras:** todo caminho de empresa exige participação ativa, e todo caminho de loja exige papel naquela loja ou na empresa. É a única barreira que vale contra quem usa o navegador ou a API diretamente.
2. **Caminhos:** só `plataforma/tenancy/caminhos.ts` monta caminhos (§4.3).
3. **Repositórios por contexto:** são criados com a empresa e a loja da sessão. Telas e casos de uso nunca recebem um caminho.
4. **Testes:** regras e E2E com duas empresas, uma delas com duas lojas. Nada de uma empresa aparece na outra, e um membro de uma loja não vê a outra loja da mesma empresa sem ter papel nela (DoD-25).

**Dentro de uma empresa**
- O catálogo é compartilhado, e cada produto diz em que lojas aparece (`disponivelEm`, Q-29).
- Cada depósito diz que lojas o usam (`lojaIds`). Transferir entre depósitos de lojas diferentes da mesma empresa é a mesma transferência de hoje.
- Relatórios somados de várias lojas leem os resumos diários de cada uma (D-68).
- Empresas diferentes não compartilham nada (D-54).

**Dados no aparelho**
- Rascunhos, filtros e preferências ficam em chaves com a conta, a empresa e a loja, como `pdv:{uid}:{empresaId}:{lojaId}:carrinho`.
- Quando outra conta entra no aparelho, o cache local do Firestore é apagado antes de carregar dados (§4.6).

**Até a F6**
- Os dados continuam na raiz, no formato v1. `caminhos.ts` usa o layout `raiz`, com o contexto fixo `crodiloja` e `principal`.
- A troca para o layout `empresas` acontece na migração (§6), sem mexer em telas nem em casos de uso.

**O que muda para quem usa a Crodiloja:** nada visível, enquanto ela tiver uma loja só. A escolha de loja só aparece para quem participa de mais de uma.

### 4.8 Extensibilidade: crescer sem puxadinho (D-62 a D-65)

**Objetivo.** Nas palavras do usuário, o código precisa "receber diversos tipos de expansões no futuro sem a necessidade de puxadinhas". Nenhum código é imutável, mas uma expansão não pode obrigar a refazer o que existe. Por isso, toda expansão prevista tem um **ponto de encaixe** (§2.6), e toda expansão imprevista segue uma das receitas abaixo.

**Princípios**
1. **Aberto para extensão, fechado para modificação.** Uma função nova entra registrando-se nos pontos de extensão do que já existe. Se for preciso editar um módulo existente para encaixar outro, falta um ponto de extensão: ele é criado primeiro, numa tarefa própria, e só então a função entra.
2. **Dependências numa direção só** (§4.3): os módulos novos dependem dos antigos, nunca o contrário.
3. **Os dados evoluem por acréscimo** (D-64): campos novos são opcionais e têm valor padrão; nada é renomeado no lugar; o que sai, sai em duas etapas.
4. **As regras de negócio ficam fora da tela e do banco:** domínio puro e casos de uso por portas, prontos para rodar no servidor (D-50).
5. **Tudo o que muda de um cliente para outro é dado, não código:** plano, recursos, limites, papéis, tema e formas de pagamento. Nunca `if (empresaId === …)`.

**Pontos de extensão (registros)**

Cada registro é um mapa tipado criado por `criarRegistro<T>()` (`plataforma/registros`). Registrar uma chave repetida é erro, e cada registro tem um teste de contrato que toda entrada precisa passar.

| Registro | Dono | O que se registra | Já registrado na v2 | Exemplos futuros |
|---|---|---|---|---|
| Módulos (`ModuloDef`) | `app/modulos.ts` | Rotas, itens de menu, ações, recursos do plano, coleções, trecho das regras, migrações e as extensões abaixo | Os 11 módulos | Clientes, fiscal, caixa, compras, financeiro |
| Coleções | cada módulo, no `ModuloDef` | Nome, escopo (global, empresa ou loja), schema e versão atual | Todas as do §5.2, inclusive as reservadas | `Clientes`, `Caixas`, `Lancamentos` |
| Tipos de promoção (Strategy) | `promocoes` | Elegibilidade, cálculo, descrição e versão | `lote` e `atingiu`, por valor ou percentual | "Leve 3, pague 2"; desconto progressivo |
| Etapas da cascata (Pipeline) | `vendas` | Etapa pura, com posição declarada; uma etapa nova cria o motor `checkout@N+1` | Promoções, regra da origem, forma de pagamento e manual (D-31) | Desconto de cliente ou de fidelidade (E-01) |
| Elos da cadeia de preço | `precificacao` | Resolvedor de preço unitário, com prioridade | Produto, coleção, categoria e tabela | Preço por loja; preço de atacado ou por cliente |
| Formas de pagamento | `pagamentos` | Id, rótulo, se tem taxa, se aceita parcelas e o provedor | Pix, dinheiro, débito e crédito | Vale-troca (E-06), fiado (E-01), Pix integrado (E-04) |
| Tipos de produto | `catalogo` | Como o item baixa estoque e como aparece no PDV | `simples` | `kit` e `servico` (E-11), `pesavel` (E-12) |
| Políticas de lote | `estoque` | De que lote sai cada unidade | "sem lote" | FEFO, o que vence primeiro sai primeiro (E-13) |
| Tipos de movimento de estoque | `estoque` | Sinal, se exige motivo e que ação o permite | Ajuste, definição, reposição, transferência, inventário e migração | Entrada de compra (E-10); perda e vencimento (E-13) |
| Status da venda (máquina de estados) | `vendas` | Estados, transições permitidas e se o estado consome estoque | `ativa` e `cancelada` | Orçamento e pedido (E-07); devolvida (E-06) |
| Canais de venda | `vendas` | Id e regras do canal | `pdv` | Loja virtual e marketplace (E-08) |
| Contribuidores do lote de venda | `vendas` | Função pura que acrescenta criações ou incrementos ao lote da venda, da edição e do cancelamento | Estoque, resumo diário e uso do mês | Caixa (E-05); histórico do cliente (E-01) |
| Assinantes de eventos | `plataforma/eventos` | Reação a um evento de domínio: no app hoje, no servidor no Blaze | Nenhum obrigatório | Notificação (E-20), nota fiscal (E-02), webhook |
| Fontes de alerta | `plataforma/alertas` | `avaliar(contexto) → Alerta[]`, ligada por configuração | Nenhuma ligada | Validade (E-13); estoque mínimo (E-27) |
| Portas para serviços externos | o módulo que usa | Interface, com o adaptador escolhido em `app/composicao.ts` | Firestore e Auth | `EmissorFiscal`, `ProvedorPagamento`, `ProvedorCobranca`, `Notificador`, `Periferico` |
| Ações e papéis | `plataforma/acesso` | Ação com escopo (empresa ou loja) e os papéis que a têm | A matriz do §5.5 | Papéis personalizados (E-19) |
| Recursos e limites | `plataforma/assinatura` | Recurso liga/desliga ou limite numérico, com o contador | Os do plano `interno` | Novos planos e recursos (E-26) |
| Relatórios | `relatorios` | Consulta, permissão e recurso exigido | Os KPIs atuais | Relatórios avançados (E-14); resultado de edição (E-25) |
| Migrações | `scripts/migrations` | `Mnnn`, com simulação, aplicação, verificação e desfazer | M001 a M016 | Qualquer mudança de dados |
| Textos e temas | `plataforma/i18n` e `plataforma/ui` | Catálogo de textos por idioma e opções de tema | pt-BR e os temas básicos (D-53) | Outros idiomas (E-23); o layout novo |

**Receitas**

- **Módulo novo** (por exemplo, o caixa):
  1. criar `modulos/caixa/`, com as camadas do §4.1;
  2. declarar o `ModuloDef`: rotas, menu, ações, recurso do plano, coleções e trecho das regras;
  3. registrar as extensões: contribuidor do lote de venda, assinantes de eventos e fontes de alerta;
  4. acrescentar uma linha em `app/modulos.ts`;
  5. testar: domínio, casos de uso em memória, regras com um membro de outra empresa e de outra loja (AGENTS.md, regra 13) e E2E.

  Nenhum arquivo de outro módulo é editado.
- **Campo novo:** opcional, com padrão no mapper. A `schemaVersao` da coleção sobe, e o upcaster converte os documentos antigos na leitura. As regras passam a aceitar o campo **antes** do app que o grava (expand). Remover ou renomear só depois que todos os aparelhos atualizaram (contract, com `versaoMinimaApp`).
- **Coleção nova:** declarada no `ModuloDef`, com escopo. Ganha os metadados do §5.1, o trecho de regras e os testes de isolamento. Backup, exportação e auditoria passam a incluí-la sozinhos, porque leem o mesmo registro.
- **Tipo novo** (promoção, pagamento, produto, movimento, status, canal): uma entrada no registro correspondente, com o teste de contrato. Os documentos antigos não mudam.
- **Regra de negócio que muda com o tempo:** versão nova (motor `checkout@N`, `Versoes` das entidades), nunca alteração da antiga. O histórico continua sendo recalculado como era (D-13, D-14).
- **Comportamento diferente por cliente:** recurso do plano ou configuração da empresa ou da loja.

**O que é proibido (puxadinho)**
- `if` por empresa, loja ou papel. Use recurso, configuração ou `pode(acao)`.
- Valores sentinela, como `['todas']` ou `-1`. Use campos explícitos (`null` = todas ou sem limite).
- Booleano onde cabe um tipo: `tipo: 'kit'`, e não `isKit`.
- Nome de coleção fora da declaração do módulo; caminho fora de `caminhos.ts`.
- Importar um arquivo interno de outro módulo; módulo antigo importando módulo novo.
- Gravar numa venda, num estoque ou num contador fora dos casos de uso.
- Campo com dois significados, ou formatos antigo e novo misturados no mesmo campo, como acontece hoje em `formasPagamento`.

**Como isso é verificado**
- dependency-cruiser (camadas, módulos e ciclos) e `check:caminhos`, no `verify`;
- teste de contrato de cada registro;
- **teste de extensibilidade** (DoD-27): um módulo de exemplo, que só existe em `tests/extensao/`, registra uma rota, uma ação, um recurso, uma coleção, um contribuidor do lote de venda, um assinante de evento, uma fonte de alerta e um tipo de promoção, e funciona sem que nenhum arquivo de `modulos/` seja editado;
- os pontos de encaixe das expansões do §2.6 têm testes próprios (DoD-26).

---

## 5. Modelo de dados v2

### 5.1 Convenções

- **Nomes:** coleções em `PascalCase` e campos em `camelCase`, em português, como hoje.
- **Caminhos (D-26, D-56):**
  - dados da empresa: `Empresas/{empresaId}/{Colecao}/{id}`;
  - dados da loja: `Empresas/{empresaId}/Lojas/{lojaId}/{Colecao}/{id}`;
  - fora das empresas ficam só `Sistema`, `Planos`, `Usuarios`, `ErrosApp` e `Migracoes`;
  - só `plataforma/tenancy/caminhos.ts` monta caminhos, e só para coleções declaradas por um módulo (§4.8).
- **IDs:** string. Quando o id garante unicidade ou idempotência, ele é determinístico:

  | Coleção | Formato do id |
  |---|---|
  | Empresas, Lojas | gerado, sem depender do nome. A Crodiloja é `crodiloja`, com a loja `principal` |
  | Planos | nome curto e fixo, como `interno` |
  | Membros | `{uid}` |
  | RegrasPreco | `{origemId}` |
  | Estoques | `{depositoId}` |
  | ProdutosCustos, FotosProdutos | `{produtoId}` |
  | Variante única de um produto simples | `{produtoId}` (D-51) |
  | VendasCustos | `{vendaId}` |
  | Resumos | `{AAAA-MM-DD}`, no fuso da loja |
  | Uso | `atual` e `{AAAA-MM}` |
  | Auditoria | `{Entidade}-{id}-{versao}` |

- **Dinheiro:** inteiro em centavos, sempre com o sufixo `Centavos`. Nunca float.
- **Percentual:** inteiro em pontos-base (1% = 100), com o sufixo `Bp`.
- **Quantidade:** sempre inteira, na menor unidade do item (D-33). Na Crodiloja, unidades. Um produto pesável (E-12) guarda gramas, com `unidade` e `casasDecimais` na variante.
- **Ajuste configurável:** `{ modo: 'percentual', bp } | { modo: 'valor', centavos }`.
- **Tempo:**
  - `criadoEm` e `atualizadoEm` vêm sempre de `serverTimestamp()`. As regras exigem `== request.time`.
  - Vendas e movimentos também guardam `registradaEm`/`registradoEm`, com o relógio do aparelho no momento do fato. Isso é essencial para vendas offline.
  - Datas de calendário (validade, período de edição, chave do resumo) são texto `AAAA-MM-DD`, no fuso da loja.
- **Metadados de toda coleção editável:**
  - `criadoEm`, `criadoPorUid`, `atualizadoEm`, `atualizadoPorUid`;
  - `versao`: começa em 1 e soma 1 a cada escrita (concorrência otimista);
  - `schemaVersao`: a versão do formato do documento (D-64);
  - `excluido`: sempre presente, `false` por padrão;
  - `excluidoEm`, `excluidoPorUid`.
- **Exclusão:** sempre lógica. As regras negam `delete` em todas as coleções.
- **Histórico:**
  - Vendas copiam o que descreve o passado: nomes, preços e ids.
  - Vendas também referenciam versões imutáveis de produtos, regras, promoções e pagamentos.
  - `historicoLogs` deixa de existir dentro dos documentos. Tudo passa para `Auditoria`.
- **Evolução do formato (D-64):**
  - o mapper de cada coleção lê qualquer `schemaVersao` conhecida (upcaster) e grava só a atual;
  - um documento com versão maior do que o app conhece é aberto só para leitura, e o app pede atualização;
  - toda escrita é parcial (`update`, ou `set` com `merge`), para que um aparelho desatualizado nunca apague um campo que não conhece;
  - enums são abertos: um valor desconhecido aparece como "desconhecido", sem quebrar a tela;
  - `Empresas/{empresaId}.schemaVersao` guarda o formato geral da empresa, usado pelas migrações grandes. O app só abre uma empresa num formato que conhece.
- **Campos reservados:** os das expansões (§2.6) já entram com valor neutro (`null`, `[]`, `'pdv'`, `'simples'`), para que documentos novos e migrados tenham sempre o mesmo formato.

### 5.2 Coleções

Os dados de negócio ficam dentro de uma empresa (D-56). O que as lojas compartilham fica na empresa; o que é de um ponto de venda fica na loja (D-58, Q-29). Fora das empresas existem só os documentos globais.

As permissões são por ação (D-47), e o admin da plataforma pode tudo em qualquer empresa (D-57). Nas tabelas, "quem administra" segue a matriz do §5.5.

**Globais**

| Coleção | Campos (além dos metadados) | Quem escreve | Observações |
|---|---|---|---|
| `Sistema/app` | `versaoMinimaApp`, `manutencao: { ativa, mensagem }` | só scripts | Leitura: qualquer conta logada, porque o VersionGate roda antes da escolha da loja (D-44) |
| `Planos/{planoId}` | `nome`, `publico` (aparece para contratar), `limites: { lojas, produtos, depositos, membros, fotos, vendasMes }` (`null` = sem limite), `recursos: { [recurso]: boolean }`, `testeDias`, `ordem` + `Versoes/{n}` | admin | Leitura: qualquer conta logada. A empresa guarda uma cópia resolvida do plano (D-59) |
| `Usuarios/{uid}` | `nome`, `ultimoContexto: { empresaId, lojaId }`, `preferencias`, `aceites: [{ documento, versao, em }]` (termos de uso e privacidade, D-49) | a própria conta, só esses campos | Perfil global. Os papéis ficam em `Membros`; o de admin fica na claim |
| `ErrosApp` | `em`, `uid`, `empresaId`, `lojaId`, `appVersao`, `rota`, `mensagem`, `pilha` (≤ 8 KB), `contexto` | qualquer conta logada (só criação) | Leitura: admin da plataforma. Ajuda a achar erros de execução |
| `Migracoes` | `id`, `empresaId`, `ambiente`, `executadaEm`, `executadaPor`, `status`, contagens, `backup`, `verificacao` | só scripts | Controla quais migrações já rodaram em cada empresa |

**Da empresa (`Empresas/{empresaId}` e `Empresas/{empresaId}/…`)**

| Coleção | Campos (além dos metadados) | Quem escreve (§5.5) | Observações |
|---|---|---|---|
| `Empresas/{empresaId}` | `nome`, `documento` (CNPJ ou CPF, reservado para E-02), `situacao` (`ativa`, `em_teste`, `suspensa` ou `encerrada`), `assinatura: { planoId, planoVersao, limites, recursos, testeAte, desde }`, `titularUid`, `schemaVersao` | admin. O titular muda só `nome` | Leitura: membros da empresa. A situação vale para todas as lojas, e a `assinatura` é a cópia do plano que as regras leem (D-59) |
| `Membros/{uid}` | `uid`, `nome`, `papelEmpresa` (`titular`, `gerente` ou `null`), `lojas: { lojaId: 'gerente' \| 'vendedor' }`, `ativo` | quem administra a equipe; o titular e os gerentes da empresa só pelo titular | Leitura: o próprio membro e quem administra a equipe. Ninguém muda o próprio papel, e a empresa nunca fica sem titular ativo (D-57) |
| `Convites/{id}` | `email`, `papelEmpresa`, `lojas`, `situacao`, `expiraEm` | quem administra a equipe | F8-T11 (D-48) |
| `Uso/atual` | `lojas`, `produtos`, `depositos`, `membros`, `fotos`: contagem de itens ativos | por incremento, no mesmo lote do cadastro | Base dos limites de cadastro (D-59). Leitura: titular e gerentes |
| `Uso/{AAAA-MM}` | `vendas` (registradas no mês) | por incremento, no lote da venda | O limite de vendas só avisa (Q-30) |
| `Configuracoes/alertas` | `validade: { ativo: false, diasAntecedencia }`, e as próximas fontes de alerta | gerente da empresa | D-61: pronta para ligar quando o aviso for construído |
| `Categorias`, `Colecoes` | `nome`, `nomeBusca` | gerente da empresa | Fim do `Nome` duplicado |
| `Produtos` | `nome`, `nomeBusca`, `tipo` (`simples`; registro, E-11), `controlaEstoque` (`true`), `precoCentavos`, `categoriaId`, `colecaoId`, `disponivelEm` (`null` = todas as lojas, Q-29), `canais` (`['pdv']`, E-08), `opcoes` (eixos de variação, como Tamanho e Cor; vazio hoje), `variantes: [{ id, atributos, sku, codigoBarras, precoCentavos \| null, unidade ('un'), casasDecimais (0), controlaLote (false), ativo }]`, `componentes` (`[]`, para kits, E-11), `ativo` (bool), `miniatura` (WebP ≤ 8 KB), `temFoto` + `Versoes/{n}` (`vigenteDesde`) | gerente da empresa | Sem custo (D-29) e sem estoque. Todo produto tem pelo menos uma variante; a do produto simples tem o mesmo id do produto, e a tela não mostra variação (D-51) |
| `ProdutosCustos/{produtoId}` | `porVariante: { varianteId: { custoCentavos, historico: [{ desde, custoCentavos }] } }` (o histórico só acrescenta) | gerente da empresa | **Leitura: só quem vê custo** (D-29). O histórico dá o custo vigente na data de cada venda |
| `FotosProdutos/{produtoId}` | `dataUrl` (WebP 600 px, ≤ 300 KB), `bytes`, `largura`, `altura` | gerente da empresa | Lida sob demanda (D-21) |
| `Promocoes` | `nome`, `ativo`, `tipo` (registro de estratégias), `tipoAlvo`, `alvoIds[]`, `quantidadeMinima`, `modoAplicacao` (lote ou atingiu), `desconto` (Ajuste), `escopo: { lojaIds, origemIds }` (`null` = todas), `ordem` + `Versoes/{n}` | gerente da empresa | Fim do sentinela `['todas']` |
| `Depositos` | `nome`, `descricao`, `lojaIds[]` | gerente da empresa | O depósito padrão de cada loja fica na configuração da loja |
| `Estoques/{depositoId}` | `porVariante: { varianteId: inteiro }` (D-33), `porLote: { varianteId: { loteId: inteiro } }` (só variantes com lote, D-61), `lojaIds[]` (cópia do depósito, lida pelas regras) | quem tem permissão de estoque numa loja do depósito, só por incremento. "Definir" roda em transação | Um documento por depósito (D-43). Variante ausente vale 0. O total é a soma dos depósitos |
| `MovimentosEstoque` | `produtoId`, `varianteId`, `depositoId`, `loteId`, `lojaId`, `delta` (≠ 0), `tipo` (registro), `motivo`, `refId`, `uid`, `em`, `registradoEm` | idem (só criação) | Movimentos fora de venda: AJUSTE, DEFINICAO, REPOSICAO, TRANSFERENCIA_SAIDA, TRANSFERENCIA_ENTRADA, INVENTARIO e MIGRACAO. O efeito das vendas fica na própria venda e na auditoria dela |
| `Lotes` | `produtoId`, `varianteId`, `codigo`, `validade` (`AAAA-MM-DD` ou `null`), `fabricacao`, `fornecedorId` (`null`), `custoUnitarioCentavos` (`null`) | gerente da empresa | Reservada até o recurso ser ligado (D-61) |
| `Auditoria` | `entidade`, `entidadeId`, `lojaId` (`null` para dados da empresa), `acao`, `evento` (tipo do evento de domínio, D-69), `versao`, `uid`, `em`, `appVersao`, `origem` (app, script ou migracao), `resumo`, `alteracoes` (≤ 20 KB), `estoqueDelta` (nas vendas) | todos (só criação) | Leitura: titular e gerente da empresa (tudo); gerente da loja (só a loja). É o outbox dos eventos |
| Reservadas | `Clientes` (E-01), `Fornecedores` (E-10), `Lancamentos` (E-15 e E-25), `Papeis` (E-19), `Inventarios` (E-29) | — | Declaradas, com regras que negam tudo até o recurso existir. `Clientes` traz a LGPD (S-02, E-30) |

**Da loja (`Empresas/{empresaId}/Lojas/{lojaId}` e abaixo)**

| Coleção | Campos (além dos metadados) | Quem escreve (§5.5) | Observações |
|---|---|---|---|
| `Empresas/{empresaId}/Lojas/{lojaId}` | `nome`, `situacao` (`ativa` ou `encerrada`), `localizacao: { pais: 'BR', moeda: 'BRL', idioma: 'pt-BR', fusoHorario: 'America/Sao_Paulo' }` (D-67), `marca: { logo, tema }` (D-53) | titular. O gerente da loja muda só `nome` e `marca` | Leitura: quem tem papel na loja ou na empresa. `tema` é uma das opções básicas (D-53) |
| `Configuracoes/geral` | `depositoPadraoId` | gerente da loja | Substitui o `padrao` espalhado pelos depósitos (A3, M14) |
| `Configuracoes/formasPagamento` | `metodos.{formaId}: { habilitado, taxa: {ativo, ...Ajuste}, desconto: {ativo, ...Ajuste} }` + `Versoes/{n}` | gerente da loja | As formas vêm do registro de pagamentos. Fim do formato antigo misturado (M5, REGRA-32) |
| `Origens` (ex-`Eventos`, D-34) | `nome`, `nomeBusca`, `depositoId` (`null` = padrão) | gerente da loja | Mesmos IDs de hoje |
| `Edicoes` | `origemId`, `nome`, `inicio` e `fim` (`AAAA-MM-DD`), `situacao` (`planejada`, `em_andamento` ou `encerrada`), `observacoes` | gerente da loja | Reservada até o recurso ser ligado (D-60). Os custos ficam em `Lancamentos`, com `edicaoId` |
| `RegrasPreco/{origemId}` | `nome`, `ativo`, `comissao` (Ajuste ou `null`), `descontoPadrao` (Ajuste ou `null`, automático), `precosPorCategoriaCentavos`, `precosPorColecaoCentavos`, `precosPorProdutoCentavos` + `Versoes/{n}` | gerente da loja | O id igual ao da origem garante uma regra por origem (M4) |
| `Vendas` | Ver abaixo | todos os papéis da loja criam, editam e cancelam (D-46) | Exclusão é sempre cancelamento |
| `VendasCustos/{vendaId}` | `itens: [{ produtoId, varianteId, custoUnitarioCentavos }]`, `custoCentavos` | só a migração | **Leitura: só quem vê custo.** Guarda o custo gravado nas 118 vendas antigas (D-13) sem mostrá-lo ao vendedor |
| `Resumos/{AAAA-MM-DD}` | `vendas`, `canceladas`, `itensQtd`, `subtotalCentavos`, `descontoCentavos`, `totalCentavos`, `taxaCentavos`, `comissaoCentavos`, `porOrigem`, `porEdicao`, `porPagamento`, `porCategoria` e `porVendedor` (cada um com quantidade e total) | por incremento, nos lotes de venda, edição e cancelamento | D-68. Sem custo, porque o vendedor grava. O `audit:invariantes` confere com as vendas, e um script recalcula |
| Reservada | `Caixas` (E-05) | — | Idem às reservadas da empresa |

**Venda v2 (`Empresas/{empresaId}/Lojas/{lojaId}/Vendas/{id}`)**

- **Identificação:** `codigo` (6 caracteres do id, para exibição), `status` (máquina de estados; hoje `ativa` ou `cancelada`, E-07), `versao`, `schemaVersao`, `registradaEm`, `criadoEm`, `vendedorUid` (a conta que vendeu; pode ser compartilhada, D-48), `vendedorNome`, `appVersao`, `versaoMotor` (`checkout@2`), `canal` (`pdv`, E-08).
- **Contexto:**
  - `origemId`, `origemNome`, `edicaoId` (`null` até as edições existirem, D-60), `depositoId`, `depositoNome`, `caixaId` (`null`, E-05);
  - `pagamentos: [{ forma, valorCentavos, parcelas, transacao }]`, com um único item (D-55) e `transacao: null` até existir pagamento integrado (E-04);
  - `contextoPreco: { regra: {id, versao} | null, promocoes: [{id, versao}], pagamentos: {versao} }`, com **todas** as promoções ativas no momento (de qualquer origem), para que a edição possa trocar a origem;
  - `descontosDesligados: [chave]` (D-12);
  - `clienteId: null` e `documentoFiscal: null`, reservados (D-52).
- **Itens (`itens[]`):** `produtoId`, `varianteId`, `produtoVersao`, `tipoProduto`, `nome`, `varianteDescricao`, `categoriaId`, `categoriaNome`, `colecaoId`, `colecaoNome`, `unidade`, `quantidade`, `precoTabelaCentavos`, `precoUnitarioCentavos`, `origemPreco`, `subtotalCentavos`, `descontoAlocadoCentavos` e `totalCentavos`. **Sem custo** (D-29).
  - Valores de `origemPreco`: `TABELA`, `REGRA_PRODUTO`, `REGRA_COLECAO`, `REGRA_CATEGORIA` e `MANUAL`.
- **Ajustes (`ajustes[]`), na ordem da cascata:** `chave`, `tipo`, `refId`, `nome`, `config` (Ajuste), `baseCentavos`, `valorCentavos` e `automatico`.
  - Valores de `tipo`: `PROMOCAO`, `DESCONTO_REGRA`, `FORMA_PAGAMENTO` e `MANUAL`.
- **Comissões (`comissoes[]`):** `tipo` (hoje só `origem`), `refId`, `beneficiarioUid` (`null`; por vendedor no futuro, E-09), `config`, `baseCentavos` e `valorCentavos`.
- **Totais:** `subtotalCentavos`, `descontoCentavos`, `totalCentavos`, `taxaCentavos`, `comissaoCentavos` (a soma das comissões), `liquidoCentavos` e `itensQtd`. Custo e lucro não ficam na venda: são calculados na leitura, só para quem vê custo (D-29, D-30).
- **Estoque:** `estoqueAplicado: [{ varianteId, depositoId, loteId, quantidade }]` é o que a versão atual da venda baixou (D-43), com `loteId: null` quando a variante não controla lote. Ele não precisa espelhar as linhas: um kit baixa os componentes (E-11). A edição e o cancelamento partem daqui.
- **Campos para consulta:** `categoriaIds[]`, `colecaoIds[]`, `semCategoria` e `semColecao`.
- **Outros:** `observacoes` e `cancelamento: {em, porUid, motivo} | null`.
- **Vendas antigas:** a M012 cria as vendas v2 a partir das da raiz, com `legado: true` e `varianteId` igual ao `produtoId`. Os campos v1 continuam no arquivo da raiz.

### 5.3 Invariantes

Verificadas por `npm run audit:invariantes`, empresa por empresa.

1. **Isolamento:**
   - toda referência aponta para um documento da mesma empresa;
   - uma referência entre dados de loja (origem, edição, regra, venda) aponta para a mesma loja;
   - `Depositos.lojaIds`, `Produtos.disponivelEm`, `Promocoes.escopo` e `Membros.lojas` só citam lojas da empresa.
2. **Estoque:** para cada par (variante, depósito), o saldo `Estoques/{depositoId}.porVariante[varianteId]` é igual à soma de:
   - o inventário da migração;
   - os `delta` dos `MovimentosEstoque`;
   - os `estoqueDelta` das auditorias de venda posteriores ao inventário.

   Para variantes com lote, a soma de `porLote` é igual a `porVariante`. Um depósito excluído tem todos os saldos zerados, e `Estoques.lojaIds` é igual a `Depositos.lojaIds`.
3. Em cada venda:
   - `subtotal == Σ itens.subtotal`;
   - `desconto == Σ ajustes.valor == Σ itens.descontoAlocado`;
   - `total == subtotal − desconto`, e `total ≥ 0`;
   - `liquido == total − taxa`;
   - `comissao == Σ comissoes.valor`;
   - `Σ pagamentos.valor == total`;
   - `estoqueAplicado` corresponde aos itens no depósito da venda. Numa venda cancelada, ele está vazio.
4. Existe exatamente uma regra por origem. O id garante isso.
5. `depositoPadraoId` aponta para um depósito não excluído que a loja usa.
6. **Equipe e catálogo:**
   - toda empresa ativa tem exatamente um titular ativo;
   - toda loja ativa tem quem a administre (gerente da loja ou da empresa);
   - todo membro aponta para uma conta existente;
   - todo produto tem pelo menos uma variante (D-51).
7. **Contadores e resumos (D-59, D-68):**
   - `Uso/atual` é igual à contagem dos itens ativos;
   - `Uso/{AAAA-MM}.vendas` é igual ao número de vendas registradas no mês;
   - cada `Resumos/{dia}` é igual à soma das vendas daquele dia, no fuso da loja.
8. Todo documento editável tem os metadados completos, `versao ≥ 1` e uma `schemaVersao` conhecida. Toda versão de uma entidade versionada tem seu documento em `Versoes`.
9. Referências órfãs aparecem no relatório. Referências a itens excluídos são aceitas.
10. Nenhum documento passa de 900 KB. O limite do Firestore é 1 MiB. Os maiores previstos são `Estoques/{depositoId}`, com cerca de 30 bytes por variante e por lote, e `Resumos`, que cresce com categorias e vendedores.

### 5.4 Índices (`firestore.indexes.json`)

Os índices valem para a coleção de mesmo nome em todas as empresas e lojas (escopo de coleção). Índices de um campo só são automáticos.

| Coleção | Campos | Uso |
|---|---|---|
| Vendas | `status` ↑, `registradaEm` ↓ | Lista e KPIs por período |
| Vendas | `origemId` ↑, `status` ↑, `registradaEm` ↓ | Filtro por origem |
| Vendas | `edicaoId` ↑, `status` ↑, `registradaEm` ↓ | Vendas e resultado de uma edição (E-25) |
| Vendas | `vendedorUid` ↑, `status` ↑, `registradaEm` ↓ | "Minhas vendas" e comissão por vendedor (E-09) |
| Vendas | `categoriaIds` (array), `status` ↑, `registradaEm` ↓ | Filtro por categoria |
| Vendas | `colecaoIds` (array), `status` ↑, `registradaEm` ↓ | Filtro por coleção |
| MovimentosEstoque | `produtoId` ↑, `em` ↓ | Histórico do produto |
| Lotes | `produtoId` ↑, `validade` ↑ | Saída por validade e lotes a vencer (E-13) |
| Edicoes | `origemId` ↑, `inicio` ↓ | Edições de uma origem (E-25) |
| Auditoria | `entidade` ↑, `entidadeId` ↑, `em` ↓ | Histórico da entidade |
| Auditoria | `lojaId` ↑, `em` ↓ | Auditoria de uma loja |
| Membros (grupo de coleções) | `uid` ↑ | Empresas de que a conta participa. É a única consulta entre empresas, e as regras só devolvem os documentos da própria conta |

**Isenções de índice** (para economizar escrita e espaço): `Vendas.itens`, `Vendas.ajustes`, `Vendas.comissoes`, `Vendas.estoqueAplicado`, `Estoques.porVariante`, `Estoques.porLote`, `Produtos.variantes`, `Produtos.componentes`, `ProdutosCustos.historico`, `Resumos.porOrigem`, `Resumos.porEdicao`, `Resumos.porPagamento`, `Resumos.porCategoria`, `Resumos.porVendedor`, `Auditoria.alteracoes`, `Auditoria.estoqueDelta`, `FotosProdutos.dataUrl`, `Produtos.miniatura` e `ErrosApp.pilha`.

### 5.5 Regras de segurança e papéis

**Papéis (D-57)**
- **admin:** papel da plataforma. Acessa todas as empresas, cria empresas, define planos, muda situação e plano e cria o titular de cada empresa. Vem da claim `plataformaAdmin == true`, dada por script; no Blaze, por uma função.
- **titular:** o dono da empresa, quem assina. Pode tudo na empresa: lojas (dentro do limite do plano), equipe (inclusive os gerentes da empresa), plano e uso, auditoria e exportação. Toda empresa tem um titular ativo.
- **gerente da empresa:** pode tudo nas lojas da empresa e também no catálogo, no estoque e na equipe, menos mexer no titular e nos outros gerentes da empresa.
- **gerente da loja:** pode tudo numa loja: origens, edições, regras de preço, formas de pagamento, perfil e tema, vendedores da loja, custo e lucro, auditoria da loja. Não edita o catálogo da empresa (Q-29).
- **vendedor:** vende e cuida do dia a dia de uma loja (D-46).

O papel efetivo numa loja é o maior entre o papel na empresa e o papel naquela loja. Pela Q-24, `eri…` é admin da plataforma, e `mar…` e `cro…` são gerentes da empresa Crodiloja. O titular está na S-13.

**Princípios das regras v2 (F6-T06)**
- Tudo é negado por padrão.
- **Isolamento (D-25, D-56):**
  - todo acesso a `Empresas/{empresaId}/…` exige `Empresas/{empresaId}/Membros/{request.auth.uid}` ativo ou a claim de admin;
  - todo acesso a `…/Lojas/{lojaId}/…` exige papel naquela loja ou papel na empresa;
  - nos documentos de estoque, a permissão vale quando o membro tem permissão de estoque numa das lojas em `lojaIds`;
  - membro de outra empresa, conta sem empresa e membro de outra loja da mesma empresa (sem papel na empresa) são sempre negados.
- **Permissão por ação (D-47):** as regras usam uma função `pode(acao, lojaId)`. As funções são **geradas** a partir da tabela de `plataforma/acesso` (`scripts/rules`), e um teste de paridade confere o resultado.
- **Situação (D-59):**
  - empresa `ativa` ou `em_teste` (até `testeAte`): uso normal;
  - empresa `suspensa`: só leitura;
  - empresa `encerrada`: só o admin acessa;
  - loja `encerrada`: só leitura.
- **Recursos e limites (D-59):**
  - a coleção de um recurso desligado nega escrita;
  - um cadastro com limite exige, no mesmo lote, o incremento em `Uso/atual`, e o valor depois do lote (`getAfter`) precisa estar dentro de `assinatura.limites` (limite `null` = sem limite);
  - a venda exige o incremento em `Uso/{AAAA-MM}`, sem bloqueio (Q-30).
- Cada coleção tem lista de campos permitidos (`keys().hasOnly`), tipos, faixas, campos imutáveis e as `schemaVersao` aceitas.
- Carimbos de horário obrigatórios: `criadoEm`/`atualizadoEm == request.time`.
- O autor é obrigatoriamente quem está logado: `*PorUid == request.auth.uid`.
- `versao` precisa ser a anterior + 1.
- Toda escrita de entidade exige a auditoria correspondente no mesmo lote (`existsAfter(/Empresas/{empresaId}/Auditoria/{Entidade}-{id}-{versao})`).
- `delete` é negado em tudo. As coleções reservadas negam tudo até o recurso existir.
- **Fora das empresas:**
  - `Sistema` e `Planos` são só leitura;
  - `Usuarios/{uid}` só para a própria conta;
  - `ErrosApp` só aceita criação;
  - `Migracoes` fica fora do alcance do cliente.
- **Montagem:** cada módulo traz o trecho das suas coleções (`regras.rules`). O `scripts/rules` junta os trechos, as funções comuns e as funções de permissão geradas num `firestore.rules` só, que é versionado e revisado no diff.
- **Leituras extras nas regras:**
  - cada operação usa no máximo 4: membro, empresa, auditoria e uso;
  - a venda grava 5 documentos, e os testes medem o total de acessos do lote com a maior venda real, contra o limite de 20 (RSK-15).
- O App Check é aplicado no nível do serviço (F8-T04).
- **Testes:**
  - permissão e negação para cada coleção × papel × operação, inclusive com um membro de outra empresa, um membro de outra loja da mesma empresa, uma conta sem empresa, uma empresa suspensa, um recurso desligado e um limite atingido;
  - cobertura de regras de 100% (DoD-06, DoD-25, DoD-28).

**Matriz de permissões** (D-46, D-57)

| Ação | admin | titular | gerente da empresa | gerente da loja | vendedor |
|---|---|---|---|---|---|
| Ver todas as empresas; criar empresas; definir planos; mudar situação e plano | sim | não | não | não | não |
| Ver o plano e o uso da empresa | sim | sim | sim | não | não |
| Criar e encerrar lojas da empresa, dentro do limite | sim | sim | não | não | não |
| Equipe: titular e gerentes da empresa | sim | sim | não | não | não |
| Equipe: gerentes de loja e vendedores | sim | sim | sim | só os vendedores da própria loja | não |
| Catálogo: produtos, variantes, categorias, coleções, fotos, promoções, depósitos e lotes | sim | sim | sim | não (Q-29) | não |
| Ver custo e lucro | sim | sim | sim | sim, na loja | não (D-29) |
| Origens, edições, regras de preço, formas de pagamento, perfil e tema da loja | sim | sim | sim | sim | não |
| Entrar, escolher a origem e vender no PDV | sim | sim | sim | sim | sim |
| Dar desconto manual e desligar descontos automáticos | sim | sim | sim | sim | sim |
| Ver o histórico de vendas | sim | sim | sim | sim | sim, sem custo e lucro |
| Editar ou cancelar qualquer venda da loja, sem prazo | sim | sim | sim | sim | sim |
| Ajustar, definir, repor e transferir estoque nos depósitos da loja | sim | sim | sim | sim | sim |
| Auditoria e exportação | sim | sim, da empresa | sim, da empresa | sim, da loja | não |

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
7. **Taxa** da forma de pagamento sobre o total. **Comissões** sobre o total: hoje só a da regra da origem, gravada em `comissoes[]` (E-09). `liquido = total − taxa`.

**Custo e lucro (D-29, D-30)**
- Ficam fora do motor que roda no PDV, porque o vendedor não tem acesso ao custo.
- São calculados na leitura, só para quem vê custo (`modulos/vendas/dominio/checkout/lucro`):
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
- As etapas vêm do registro da cascata (§4.8). Uma etapa nova, como o desconto de cliente (E-01), entra numa posição declarada e cria uma versão nova do motor; as vendas antigas continuam com o motor delas.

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
8. **Estoque:** compara o `estoqueAplicado` da versão anterior com o da nova. Para cada combinação (variante, depósito, lote), a diferença vira um incremento no documento do depósito e fica no `estoqueDelta` da auditoria. A prévia na tela usa o mesmo cálculo (corrige VENEDI-09).
9. A auditoria guarda a diferença completa: itens, ajustes, totais, origem, forma de pagamento e estoque.
10. **Resumo do dia:** a diferença dos totais vai para o resumo do dia da venda (D-68).

**Cancelamento**
- É uma transação que só age se `status == 'ativa'`.
- Devolve o `estoqueAplicado` ao depósito em que a baixa aconteceu e o zera. A devolução fica no `estoqueDelta` da auditoria.
- Tira a venda do resumo do dia dela (D-68).
- Grava `cancelamento` e aumenta a `versao`.
- É idempotente: um clique duplo ou dois tablets não estornam duas vezes (M1).

---

## 6. Migrações de dados

### 6.1 Estratégia: copiar → verificar → virar → arquivar (D-42)

Hoje os dados, no formato v1, estão na raiz do banco: `Produtos`, `Vendas` e as demais. O modelo v2 fica em `Empresas/crodiloja/…`, com a loja `principal` (D-56). Por isso, a migração **copia e transforma**, sem alterar nenhum documento da raiz.

1. **Preparar (F6-T01 a F6-T06 e F6-T08).** O app v2 multiempresa e as regras v2 ficam prontos e testados. As migrações e a reversão são ensaiadas no emulador e na homologação.
2. **Congelar a raiz.** No começo da janela, as regras deixam a raiz somente leitura. Um tablet com versão antiga recebe erro ao gravar; basta recarregar (F1-T09).
3. **Copiar (M001–M014 e M016).** Backup, depois cada migração com simulação, aplicação e verificação.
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

- **Parâmetros:** `--env emulator|hml|prod` e `--empresa <empresaId>`. Usa o firebase-admin com a credencial do dono, mantida só em memória.
- **Simulação por padrão (`--dry-run`):** gera um relatório com quantos documentos serão criados e exemplos do resultado.
- **`--apply`:**
  - em produção, exige `--confirmar <código mostrado na simulação>`;
  - faz um backup automático antes;
  - grava a lista do que foi criado, para o desfazer, que também só roda com confirmação;
  - escreve em lotes de no máximo 400 operações.
- **Idempotência:** os IDs de destino são os mesmos da origem, então rodar de novo regrava o mesmo conteúdo. Cada migração registra seu estado em `Migracoes/{id}`.
- **`--verify`:**
  - valida com Zod v2 e com as invariantes (§5.3);
  - compara as contagens da raiz com as da empresa;
  - grava o resultado em `Migracoes/{id}` e no REGISTRO.
- **Testes:** cada migração tem teste sobre a semente anonimizada no emulador. O ensaio completo, com a virada e a reversão, também roda na homologação.

### 6.3 Lista de migrações

Todas leem da raiz e escrevem em `Empresas/crodiloja/…` (dados da empresa) e em `Empresas/crodiloja/Lojas/principal/…` (dados da loja), conforme o §5.2, a não ser quando indicado.

| ID | O que faz | Depende de |
|---|---|---|
| M001 | Cria:<br>• `Sistema/app` (`versaoMinimaApp`) e `Planos/interno` (sem limites), globais;<br>• `Empresas/crodiloja` (perfil, situação `ativa`, assinatura do plano `interno`, titular da S-13 e `schemaVersao: 2`);<br>• a loja `principal` (perfil com `pt-BR`, `BRL` e `America/Sao_Paulo`, D-67);<br>• `Configuracoes/geral` da loja, com `depositoPadraoId` (o depósito com `padrao:true`; havendo mais de um, o mais antigo, com aviso);<br>• `Configuracoes/alertas` da empresa, com tudo desligado (D-61) | S-13 |
| M002 | Cria os `Membros` da empresa e `Usuarios/{uid}`, com os papéis da Q-24 e o titular da S-13 (D-57), e dá a claim `plataformaAdmin` ao admin | Q-24, S-13, M001 |
| M003 | Categorias e coleções: `nome` único (com `Nome` como reserva), `nomeBusca` e metadados v2 | — |
| M004 | `Eventos` vira `Origens`, com os mesmos IDs e campos v2 (D-34) | — |
| M005 | Depósitos com metadados v2 e `lojaIds: ['principal']`. O campo `padrao` sai, porque o padrão fica no M001 | M001 |
| M006 | Produtos:<br>• centavos, com arredondamento half-up e relatório de qualquer valor com mais de 2 casas;<br>• `categoriaId` e `colecaoId` como string (hoje `colecao` é DocumentReference);<br>• `ativo` booleano (`null` vira `true`, S-06);<br>• `nomeBusca` e `Versoes/1`, reconstruída dos logs quando possível (S-05);<br>• uma variante única por produto, com o id do produto (D-51), `unidade: 'un'`, `casasDecimais: 0` e `controlaLote: false`;<br>• `tipo: 'simples'`, `controlaEstoque: true`, `disponivelEm: null`, `canais: ['pdv']` e `componentes: []` (§2.6);<br>• o custo vai para `ProdutosCustos` (D-29) | — |
| M007 | Fotos: `fotoUrl` vai para `FotosProdutos/{id}`, e uma miniatura de 96 px é gerada. Os fallbacks `foto`, `imagemUrl` e `imagem` são incluídos | — |
| M008 | Estoque: cria `Estoques/{depositoId}` (com `lojaIds` e `porLote` vazio) a partir da **conferência física** (F6-T03), com um movimento INVENTARIO para cada par (produto, depósito). Antes, o relatório mostra a diferença entre o contado e o calculado. O depósito "Testes" fica zerado (D-35) | F6-T03, M005, M006 |
| M009 | Regras de preço: id = `origemId`, valores em centavos e `Versoes/1`. `idLegado` é preservado | M004 |
| M010 | Promoções: `desconto` como Ajuste, `escopo` (`lojaIds: null` e as origens de hoje, com `null` no lugar de `['todas']`), `tipo`, `ordem` e `Versoes/1`. As 3 "Combo" continuam ativas (D-37) | M004 |
| M011 | Formas de pagamento: schema v2 (fim do formato antigo misturado) e `Versoes/1` | — |
| M012 | Vendas, com `legado: true`:<br>• `status`, `versao`, `registradaEm`, centavos e `ajustes` (vindos de `auditoriaDesconto`);<br>• `contextoPreco` legado, campos de consulta e `pagamentos[]`;<br>• `vendedorUid` a partir de `criadoPor` (S-12);<br>• depósito padrão nas 97 vendas sem depósito, sem mexer no estoque (D-36);<br>• `varianteId` igual ao `produtoId` e `estoqueAplicado` a partir dos itens, com `loteId: null`;<br>• `comissoes[]` a partir da comissão gravada, `canal: 'pdv'`, `edicaoId: null` e `caixaId: null`;<br>• o custo gravado vai para `VendasCustos` (D-29) | M004, M009–M011 |
| M013 | `historicoLogs` vai para `Auditoria`, com `origem: migracao` e o horário original | — |
| M014 | Dados de teste recebem exclusão lógica (D-35): a origem e a regra "evento teste", as 2 vendas de teste e o depósito "Testes". Na homologação, eles continuam ativos (vêm da semente, F0-T06) | M004, M005, M009, M012 |
| M015 | **Arquivo:** a raiz fica somente leitura, só para o admin da plataforma. Remoção definitiva só com nova confirmação. Acontece depois de pelo menos 14 dias estáveis | F10-T01 |
| M016 | **Contadores e resumos** (D-59, D-68): calcula `Uso/atual` e `Uso/{AAAA-MM}` a partir dos dados migrados e cria os `Resumos/{AAAA-MM-DD}` a partir das vendas, no fuso da loja. Roda na janela, depois da M014 | M005, M006, M012, M014 |

### 6.4 Janela de migração em produção (F6-T07)

1. Você escolhe um dia **sem feira** e avisa a equipe.
2. **Ensaio final na homologação:** M001–M014 e M016, virada e reversão, com relatório no REGISTRO.
3. A IA envia o pedido de confirmação com a lista **exata** das ações. Se algo fugir do previsto, ela para e pergunta de novo.
4. Backup da produção.
5. Regras que deixam a raiz somente leitura.
6. M001 → M014 e M016, cada uma com simulação, aplicação e verificação.
7. `audit:schema`, `audit:invariantes` e contagens da raiz × empresa sem erros.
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
| F6 | Modelo v2 multiempresa, assinatura, migração por cópia e regras v2 com papéis | **Dados** | R5 |
| F7 | Regras de negócio novas (cascata, edição, histórico) | Deploy do app | R6 + UAT |
| F8 | Segurança completa, equipe, contas e novas empresas e lojas | Auth, regras e configuração | R7 |
| F9 | Desempenho, offline, PWA e acessibilidade | Deploy do app | R8 + UAT |
| F10 | Contração, auditoria final e aceite | Dados (M015) | v2.0.0 |

**Dependências**

- A F1-T01 foi concluída (R-0006).
- Caminho principal: F0 → F1 → F2 → F3 → F4 → F5 → F6 → F7 → F9 → F10.
- A F8 começa depois da F4. As regras com papéis entram com a F6 (F6-T06), e a F8-T09 (criar empresa e loja) depende da F6.
- A F3-T08 (caminhos por empresa e loja) já tem as respostas de que precisava (Q-13, Q-27).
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

- **F2-T01 · Dinheiro (`plataforma/dominio/dinheiro`).**
  - Centavos e bp.
  - Parse pt-BR de "1.234,56", "12,5" e "12.50".
  - Formatação com `Intl` em BRL, com separador de milhar.
  - Arredondamento half-up.
  - Os testes incluem os casos atuais, como 1,25% de 10,00.
- **F2-T02 · Utilitários comuns** (`plataforma/dominio`): `datas`, `texto` (busca sem acento), `ordenacao` (collator pt-BR) e `ids`.
- **F2-T03 · Precificação (`modulos/precificacao/dominio`).**
  - `resolverRegraAtiva` (hoje: a primeira ativa; a divergência M4 fica documentada).
  - `resolverPrecoUnitario` (PDVVEN-10).
- **F2-T04 · Promoções v1 (`modulos/promocoes/dominio`).**
  - Estratégias idênticas às de hoje (PDVVEN-11).
  - `descreverPromocao` vindo da própria estratégia, o que corrige o texto desalinhado.
- **F2-T05 · Pagamentos (`modulos/pagamentos/dominio`).**
  - Normalização legado → novo: 4 cópias viram uma.
  - Taxa e desconto.
  - Lista única de formas de pagamento.
- **F2-T06 · Checkout com `checkout@1` (`modulos/vendas/dominio/checkout`).** Reproduz o PDV atual: substituição manual, natureza do desconto, comissão, taxa e líquido.
- **F2-T07 · Estoque v1 (`modulos/estoque/dominio`).** `consultarEstoque` atual (A2 documentado) e planejamento de movimentos.
- **F2-T08 · Catálogo (`modulos/catalogo/dominio`).** Filtros, agrupamentos e as semânticas atuais de "sem categoria".
- **F2-T09 · Golden master.**
  - Recalcula as 118 vendas reais da semente com `checkout@1` e compara com o que está gravado.
  - O teste é local e não vai para o git, porque contém dados de negócio.
  - As diferenças são explicadas no REGISTRO.
- **F2-T10 · Trocar as cópias inline pelo domínio.**
  - Arquivos: PDV, VendasList, EditSaleModal, RegrasPrecoView e ProdutosManager.
  - Aceite: E2E de caracterização passando; o `dominio/` dos módulos e `plataforma/dominio` com pelo menos 95% de cobertura de branches.
- **F2-T11 · `plataforma/acesso`.** Tabela de ações com escopo (empresa ou loja) e os papéis que as têm (D-47, D-57), com `exigeSegundoFator` reservado (E-24). É usada pelo app e é a fonte das funções geradas nas regras, com teste de paridade.
- **F2-T12 · `plataforma/assinatura`** (D-59). `temRecurso` e `verificarLimite`, com os planos como dados. Testes com plano sem limites, limite atingido e recurso desligado.
- **F2-T13 · Quantidade e encaixes do estoque** (E-11, E-12, E-13).
  - `Quantidade` com unidade e casas decimais, guardada como inteiro.
  - `estoqueAplicado` com `loteId` e política de saída de lote plugável (hoje, "sem lote").
  - Baixa decidida pelo tipo de produto, para que um kit possa baixar componentes.
  - Só domínio e testes, com tipos e políticas de mentira. A Crodiloja continua com unidade inteira e sem lote.
- **F2-T14 · Registros de extensão** (D-63, §4.8).
  - `criarRegistro<T>()` e `ModuloDef`.
  - Registros de tipos de promoção, formas de pagamento, tipos de produto, políticas de lote, tipos de movimento, status da venda, canais, etapas da cascata e fontes de alerta, com as entradas de hoje e teste de contrato.
  - As estratégias atuais passam a ser entradas dos registros sem mudar nenhum resultado (golden master da F2-T09).

Status de todas as tarefas da F2: planejada.

### F3. Camada de dados (schema v1, mesmo comportamento visível)

- **F3-T01 · `plataforma/infra/firebase`.**
  - Cache persistente com várias abas.
  - Emuladores.
  - App Check preparado, ainda desligado.
  - `errors.ts` traduz os códigos para português, no lugar dos 36 `err.message`.
- **F3-T02 · Schemas Zod e mappers v1,** no `infra/` do módulo dono de cada coleção.
  - Toda a compatibilidade com o legado fica aqui: `Nome`/`nome`, `colecao` como referência ou string, fallbacks de foto e formato antigo de pagamento.
  - O resto do app passa a usar só os tipos de domínio v2: centavos e ids string.
- **F3-T03 · Repositórios.**
  - Base genérica (`plataforma/infra/RepositorioBase`) com exclusão lógica, metadados e auditoria no formato atual; um repositório por agregado, no `infra/` do módulo.
  - Listeners com os estados carregando, pronto e erro.
  - Fim do vazamento de listener no fallback de vendas.
- **F3-T04 · Casos de uso,** no `aplicacao/` de cada módulo, sobre a `UnidadeDeTrabalho`.
  - `registrarVenda`: offline, id gerado antes, um único lote.
  - `cancelarVenda` e `editarVenda`: em transação.
  - Estoque: só incrementos; "definir" em transação.
  - `reporEstoque`: lotes de no máximo 400.
  - `definirDepositoPadrao`: atômico.
  - Corrige A6, M1, M2, M3 e o estouro do lote acima de 500.
- **F3-T05 · Auth atrás de `plataforma/infra/auth`.** Acaba o `firebase/auth` direto em App, Navbar e Login.
- **F3-T06 · Testes de integração no emulador.** Cobrem cada repositório e caso de uso, inclusive concorrência entre dois clientes e uso offline.
- **F3-T07 · `appVersao` gravado** nas vendas e na auditoria. É um campo novo, que não quebra nada.
- **F3-T08 · Contexto de empresa e loja e construtor de caminhos** (D-26, D-56, §4.7).
  - `plataforma/tenancy/caminhos.ts` com dois layouts: `raiz` (o de hoje, até a F6) e `empresas` (`Empresas/{empresaId}/…` e `…/Lojas/{lojaId}/…`), só para coleções declaradas.
  - Repositórios criados por contexto (`criarRepositorios({ empresaId, lojaId })`).
  - Script `check:caminhos` no `verify` (§4.3).
  - Aceite: os testes de integração passam nos dois layouts, no emulador.
- **F3-T09 · Portas e raiz de composição** (D-62).
  - Os casos de uso recebem repositórios e provedores por portas. `app/composicao.ts` liga o Firestore no app e implementações em memória nos testes.
  - Armazenamento local atrás de uma porta, com chaves por conta, empresa e loja.
  - Aceite: cada caso de uso tem teste em memória e teste de integração no emulador.
- **F3-T10 · Eventos de domínio e contribuidores do lote** (D-63, D-69).
  - Catálogo de eventos tipados (`VendaRegistrada`, `VendaEditada`, `VendaCancelada`, `EstoqueAjustado`…), gravados no mesmo lote. Até a F6, no formato de auditoria atual.
  - Registro de contribuidores do lote de venda, com o estoque como primeira entrada.
- **Release R2.**

### F4. Shell do app

- **F4-T01 · Stores.**
  - Sessão (`plataforma/tenancy`): conta, empresa e loja atuais, permissões efetivas e origem atual validada, o que corrige A5 e M15.
  - Coleções com seletores: um listener por coleção para o app todo.
  - Carrinho persistido por conta, empresa e loja (D-24).
- **F4-T02 · Router com rotas lazy.**
  - Rotas da loja, sob `/e/{empresaId}/l/{lojaId}/`: `pdv`, `vendas`, `produtos/{lista,estoque,categorias,colecoes}` e `precos/{origens,promocoes,pagamentos}`. Cada módulo declara as próprias rotas (F4-T08).
  - Fora da loja: `/login` e `/escolher` (empresa e loja).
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
- **F4-T06 · `EmpresaLojaGate` e escolha de empresa e loja** (§4.6, §4.7).
  - Até a F6 existe só a empresa `crodiloja`, com a loja `principal`, no layout raiz.
  - Quando outra conta entra no aparelho, o cache local é apagado antes de carregar dados.
- **F4-T07 · Textos e formatação** (D-67, E-23).
  - Textos das telas num catálogo pt-BR, usados por `t()`.
  - Moeda, número e data formatados pela localidade da loja.
- **F4-T08 · Registro de módulos e teste de extensibilidade** (D-62, D-63, DoD-27).
  - `app/modulos.ts` com o `ModuloDef` de cada módulo: rotas, menus, ações, recursos e coleções.
  - `PermissaoGate` e `RecursoGate`.
  - O módulo de exemplo de `tests/extensao/` nasce aqui e ganha um caso a cada registro novo.
- **Release R3.**

### F5. Kit de UI e quebra dos god components (sem mudar comportamento)

- **F5-T01 · Tokens de design completos.**
  - Cores: semânticas, de coleção e de texto sobre a cor primária.
  - Escalas: z-index, espaçamento, raios e sombras.
  - Breakpoints únicos.
  - CSS Modules e fim das cores literais.
  - Temas por loja a partir de opções básicas (D-53).
  - Mantém o visual atual, sem redesenho (D-66). O layout novo vem depois e troca só tokens e componentes.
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

### F6. Modelo de dados v2, multiempresa e migração

- **F6-T01 · Schema v2 final, multiempresa.** Em `docs/refatoracao/03-modelo-dados-v2.md` e em Zod v2, no `infra/` de cada módulo.
  - Inclui empresa e loja (D-56, D-58), papéis com escopo (D-57), planos, uso e resumos (D-59, D-68), edições (D-60), lotes (D-61), `schemaVersao` (D-64), variantes (D-51) e os campos reservados de todas as expansões (§2.6).
  - Depende das Q-29, Q-30 (b e c) e Q-31.
- **F6-T02 · App sobre `Empresas/{empresaId}/…`.** Troca os mappers v1 pelos v2 e o layout `raiz` pelo layout `empresas` em `caminhos.ts` (F3-T08). Sem leitura dupla (D-42).
- **F6-T03 · Conferência física do estoque.** Resp.: Você conta; a IA faz todo o resto.
  1. A IA gera a planilha (produto × depósito), com os valores atuais do sistema: legado, mapa e efetivo.
  2. Você conta e preenche.
  3. A IA valida faltas, duplicidades, negativos e produtos inativos, e monta o ponto de partida da M008.
- **F6-T04 · Executor e migrações M001–M014 e M016,** com testes. Depende da S-13 (M002).
- **F6-T05 · Ensaio completo.**
  - Primeiro no emulador, com a semente real anonimizada e uma segunda empresa fictícia com duas lojas; depois na homologação.
  - Inclui a virada e a reversão.
  - Os relatórios vão para o REGISTRO.
- **F6-T06 · Regras v2 multiempresa com papéis** (§5.5), montadas a partir dos trechos dos módulos e da tabela de ações, com testes completos e de isolamento (DoD-06, DoD-25). Ficam prontas antes da janela. Absorve a antiga F8-T02.
- **F6-T07 · Janela de migração em produção** (§6.4). Você confirma a data e a lista.
- **F6-T08 · Reversão da virada.** `scripts/migrations/reverter-corte.mjs`, ensaiado na homologação (§6.1).
- **F6-T09 · Pontos de encaixe das expansões** (§2.6, D-65).
  - Campos reservados, coleções reservadas (declaradas, com regras que negam tudo), entradas atuais dos registros, portas sem implementação e a configuração de alertas desligada.
  - Um teste para cada expansão, que prova o encaixe sem construir a função (DoD-26). Exemplos:
    - um tipo `kit` registrado só no teste baixa dois componentes numa venda, sem mudar o caso de uso;
    - uma venda com dois pagamentos passa pelo domínio e pelas invariantes;
    - uma venda com `edicaoId` entra no `porEdicao` do resumo e aparece na consulta por edição;
    - uma fonte de alerta de teste, ligada pela configuração, devolve um lote que vence em 10 dias.
- **F6-T10 · Assinatura: planos, uso e limites** (D-59).
  - `Planos/interno`, sem limites, e a Crodiloja nele.
  - Contadores em `Uso` atualizados pelos casos de uso, e regras que aplicam os limites de cadastro.
  - Testes: um limite atingido nega o cadastro; uma venda acima do limite passa e é contada; mudar para um plano menor não apaga nada nem bloqueia leitura (DoD-28).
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
  - Lucro conforme a D-30, só para quem vê custo (§5.5), com o custo vigente na data da venda (D-29).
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

### F8. Segurança completa, equipe e novas empresas

- **F8-T01 · Equipe da empresa e das lojas** (D-57).
  - Telas para quem administra a equipe: membros da empresa e de cada loja, troca de papel e desativação, conforme a matriz do §5.5.
  - Ninguém muda o próprio papel; a empresa nunca fica sem titular, e nenhuma loja fica sem quem a administre.
  - Script `scripts/admin/plataforma.mjs` para a claim `plataformaAdmin`.
- **F8-T02 · Regras v2 com papéis em produção.**
  - Status: cancelada (R-0007). Absorvida pela F6-T06, porque o isolamento entre lojas depende dos papéis desde a virada.
- **F8-T03 · Interface por permissão.** `PermissaoGate` (D-47); ações e dados escondidos conforme a matriz do §5.5.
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
- **F8-T09 · Criar empresa e loja.**
  - Primeiro por script, depois por uma tela do admin da plataforma. O titular cria lojas novas na própria empresa, dentro do limite do plano.
  - Criar empresa grava a empresa (com o plano e os contadores de uso), a primeira loja, a configuração, o depósito padrão e o titular. É o mesmo caso de uso do cadastro sozinho futuro (E-17).
  - Aceite: E2E em que a empresa nova começa vazia, funciona de ponta a ponta e não vê nada da Crodiloja. Numa segunda loja da mesma empresa, um vendedor vê o catálogo, mas não as vendas da primeira loja (DoD-25).
- **F8-T10 · Exportar e encerrar empresa ou loja,** conforme a Q-16.
  - O titular exporta os dados da empresa, e o gerente os da loja (JSON e planilha), pelas mesmas coleções declaradas que o backup usa.
  - O encerramento é feito pela plataforma, com backup e confirmação.
- **F8-T11 · Contas e convites** (D-41), conforme a Q-15.
  - Quem administra a equipe convida pelo e-mail, com o papel na empresa ou nas lojas (§5.5); a pessoa cria a senha pelo link.
  - "Esqueci minha senha" usa o e-mail do próprio Firebase, que é gratuito.
  - Contas compartilhadas continuam aceitas (D-48).
  - No Spark, o convite exige religar o cadastro. Uma conta sem convite aceito não vê nada, e as regras e um teste garantem isso.
  - No Blaze, uma função cria a conta, e o cadastro público continua desligado.
- **F8-T12 · Situação e assinatura da empresa** (D-49, D-59).
  - Empresa suspensa fica só leitura; empresa encerrada, só o admin vê; loja encerrada fica só leitura.
  - Os recursos e limites do plano valem para a empresa toda, e o titular vê o uso.
  - Telas do admin para os planos (os níveis da Q-30) e para mudar a situação e o plano de cada empresa.
- **F8-T13 · Termos de uso e privacidade** (D-49).
  - O aceite fica em `Usuarios/{uid}.aceites`, com a versão do documento, e o app pede de novo quando a versão muda.
  - Os textos são seus (de preferência revisados por um advogado); a IA prepara o mecanismo.
- **Release R7.**

### F9. Desempenho, offline, PWA e acessibilidade

- **F9-T01 · Sincronização incremental** do catálogo e das configurações (§4.6).
- **F9-T02 · Vendas.**
  - Lista paginada por cursor.
  - KPIs pelos resumos diários (D-68). Com filtro de categoria ou coleção, por agregação (`count`/`sum`) ou por cálculo local sobre a réplica, conforme uma medição antes da implementação.
  - Índices do §5.4.
- **F9-T03 · Ranking de categorias do PDV** sem baixar o histórico, a partir do `porCategoria` dos resumos diários (D-68).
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
  - `npm run audit:tudo`: schema, invariantes, contadores e resumos, regras, cobertura, tamanho, acessibilidade, segredos e extensões (DoD-26, DoD-27).
  - Resultado em `docs/refatoracao/05-relatorio-final.md`, com a evidência de cada DoD.
- **F10-T04 · README novo e runbooks.**
  - Deploy, rollback, backup e restauração, migração e incidente.
  - Adicionar usuário e trocar papel.
  - Criar empresa e loja, convidar pessoas, planos e limites, exportar e encerrar empresa ou loja.
- **F10-T07 · Revisão completa de segurança** (D-40), antes do aceite final.
  - Histórico do git e visibilidade do repositório.
  - Regras, Auth, App Check e cabeçalhos.
  - Dependências (`npm audit`).
  - Tentativa de acesso entre empresas e entre lojas da mesma empresa.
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
| Definir os níveis de assinatura: nomes, limites, recursos e preços (Q-30) | **Você** | Antes de vender a primeira assinatura (F8-T12) |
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

**A cota é do projeto, não da empresa.** Todas as empresas e lojas dividem os mesmos limites; por isso o Blaze vem antes da segunda loja (D-50).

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
| Verificação de membro, empresa e contadores nas regras | cerca de 2 leituras por consulta aberta e por lote gravado | 2.900 |
| **Leituras** | | **≈ 12.300 (25%)** |
| **Escritas** | 300 vendas × 6 (venda, depósito, resumo, uso do mês, auditoria e folga) + 500 administrativas | **≈ 2.300 (12%)** |

**O que torna esses números possíveis**
1. O estoque fica separado do produto, num documento por depósito (D-43). O PDV não escuta estoque, e uma venda grava 5 documentos (venda, depósito, resumo, uso e auditoria), qualquer que seja o número de itens.
2. Sincronização incremental sobre o cache persistente, com verificação por contagem.
3. A aba Vendas usa paginação, agregações e os resumos diários (D-68), sem baixar o histórico.
4. Monitor de cota (F9-T08), com o consumo de cada empresa estimado pelos contadores de uso.

A meta da DoD-17 é usar no máximo 40% da cota. No pico, uma loja do porte da Crodiloja usa cerca de 25% das leituras e 12% das escritas. A partir da segunda loja, a meta só se mantém no Blaze (Q-19).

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
| RSK-13 | Vazamento de dados entre empresas ou entre lojas | Verificação de membro em toda regra, construtor único de caminhos, testes de isolamento nas regras e no E2E com duas empresas e duas lojas, e cache local apagado na troca de conta (DoD-25) |
| RSK-14 | Uma empresa consome a cota de todas | Monitor de cota, contadores de uso por empresa, limites do plano (D-59) e Blaze com alerta antes da segunda loja (D-50) |
| RSK-15 | O limite de 20 acessos das regras por lote estoura na venda (5 documentos, com membro, empresa, auditoria e uso) | Medição nos testes de regras com a maior venda real (F6-T06). Se passar, o contador de vendas do mês sai do lote e passa a ser calculado pelos resumos, sem mudar o resto |
| RSK-16 | A reversão depois da virada perde o que foi feito no modelo novo | `reverter-corte.mjs` ensaiado na homologação, janela sem feira e raiz intacta (§6.1) |
| RSK-17 | A arquitetura modular atrasa a entrega ou vira burocracia | "Prepare, não construa" (AGENTS.md, regra 14): um módulo só nasce com código real, os registros são mapas tipados simples, e cada fase continua entregando valor |
| RSK-18 | Contadores de uso e resumos divergem dos dados (falha, sincronização offline, script) | Incremento no mesmo lote da operação, invariantes no `audit:invariantes` (§5.3) e script de recálculo com simulação |
| RSK-19 | Um cliente fica acima do limite depois de mudar para um plano menor | As regras só bloqueiam cadastro novo: nada é apagado, nenhuma leitura é bloqueada, e a venda continua. A tela explica o que fazer |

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
| Empresa | O cliente que assina o sistema. É a fronteira de isolamento e de cobrança e guarda o que as lojas compartilham. A Crodiloja é a empresa `crodiloja` |
| Loja | Ponto de venda de uma empresa, com configurações, origens, edições, preços, vendas e resumos próprios. A loja da Crodiloja é a `principal` |
| Membro | Conta que participa de uma empresa, com papel na empresa (titular ou gerente) ou em lojas (gerente ou vendedor) |
| Titular | O dono da empresa no sistema: responde pela assinatura e pode tudo na empresa |
| Plataforma | O sistema como um todo, acima das empresas. O admin da plataforma acessa todas as empresas, cria empresas e define planos |
| Variante | A unidade que se vende e se estoca, como um tamanho ou uma cor de um produto. O produto simples tem uma variante só |
| Expansão (E-xx) | Função futura que já tem ponto de encaixe no código (§2.6) |
| Construtor de caminhos | O único arquivo que monta caminhos do Firestore (`plataforma/tenancy/caminhos.ts`) |
| Arquivo da raiz | As coleções v1 na raiz do banco, somente leitura depois da migração |
| Virada | O momento da janela em que o app e as regras v2 entram no ar |
| Edição | Uma ocorrência de uma origem num período, como a Shinobi nos dias x e y, com custos próprios (E-25) |
| Lote | Grupo de unidades de uma variante com a mesma validade e a mesma compra (E-13) |
| Plano | Nível de assinatura: limites numéricos e recursos ligados. A empresa guarda uma cópia do seu plano |
| Recurso | Função que um plano liga ou desliga, como variações ou edições |
| Uso | Contadores da empresa (produtos, lojas, vendas do mês…), comparados com os limites do plano |
| Resumo diário | Os totais de vendas de uma loja num dia, atualizados na própria venda |
| Módulo | Parte do app que cuida de um assunto de negócio (vendas, estoque…), com domínio, casos de uso, infraestrutura e telas próprios |
| Porta e adaptador | A porta é a interface de que um caso de uso precisa; o adaptador é a implementação (Firestore, memória ou serviço externo) |
| Ponto de extensão | Registro em que um módulo novo se encaixa sem editar os existentes (§4.8) |
| Evento de domínio | Registro de algo que aconteceu (venda registrada, estoque ajustado), gravado na `Auditoria` e lido por quem precisar reagir |
| Upcaster | Função do mapper que converte, na leitura, um documento de versão antiga para a atual |
