# Plano de refatoração do Crodiloja

**Data:** 2026-12-07
**Base:** commit `e08771e`, em produção desde o registro R-0003
**Branch de trabalho:** `refactor/arquitetura`
**Atualizações:** R-0006 (contenção executada), R-0007 (respostas do usuário e multi-loja obrigatório), R-0008 (segunda rodada de respostas e expansões futuras), R-0009 (terceira rodada: empresa acima das lojas, assinatura com limites, edições, lote e validade, todas as expansões preparadas e arquitetura modular extensível), R-0010 (quarta rodada: catálogo da empresa, limites, E-27 a E-30 e titular da Crodiloja), R-0011 (revisão final antes da F0: fases, trabalho com vários agentes, camadas, contadores, virada e custo), R-0012 (descontos das vendas legadas confirmados e início da F0), R-0183 (auditoria de conformidade de 2026-12-21 e fases de correção F11 a F15), R-0184 (Q-32 a Q-38 respondidas: D-88 a D-94), R-0223 (liberação da F14: D-100 a D-104 e os achados AF-48 a AF-53), R-0254 (liberação da F15: D-106 e os achados AF-54 e AF-55) e R-0268 (D-107 a D-109)

**Documentos relacionados**

| Documento | Conteúdo |
|---|---|
| [01-diagnostico.md](01-diagnostico.md) | Estado atual, bugs (A1–A10, M1–M21), checklist de regressão com 203 IDs (§9) e inspeção da produção (§10) |
| [REGISTRO.md](REGISTRO.md) | O que foi feito, passo a passo. Só recebe entradas novas |
| [MAPA.md](MAPA.md) | Para onde vai cada trecho do código antigo |
| [08-auditoria-de-conformidade.md](08-auditoria-de-conformidade.md) | Auditoria de 2026-12-21: achados `AF-01` a `AF-80` (os do `AF-48` ao `AF-59` são do mapeamento e da execução das fases F14 e F15; os do `AF-60` em diante, da auditoria final, F15-T05), cada um ligado à tarefa das fases F11 a F15 que o corrige |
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
| `AF-xx` | Achado da auditoria de conformidade (2026-12-21) | 08-auditoria-de-conformidade.md §3 |

### 0.2 Status das tarefas

Toda tarefa tem uma linha de status (nas fases F2 a F10, a falta dela quer dizer `planejada`):
- `planejada`
- `em andamento`
- `concluída (R-nnnn)`
- `cancelada (R-nnnn)`
- `bloqueada (motivo)`

Quem concluir a tarefa atualiza o status no mesmo commit da entrega.

**Ficha antes do código.** Antes de programar, quem pega a tarefa completa a ficha dela no plano, se faltar algo: objetivo, depende de, arquivos que cria e altera, linhas do MAPA, IDs (D, bugs, checklist, E), o que fica fora, aceite e divisão.

**Divisão.** Uma tarefa que toca mais de um módulo ou mais de cerca de 800 linhas de código antigo vira subtarefas `Fx-Tyy.a`, `Fx-Tyy.b`…, cada uma com commit e `R-nnnn` próprios.

**Aceite padrão** (vale para toda tarefa, além do aceite próprio):
- `npm run verify` verde (antes da F0-T09: `lint` e `build`);
- numa correção, um teste que falhava antes e passa depois; numa refatoração, a caracterização intacta;
- os E2E dos IDs do checklist tocados passando;
- matriz de verificação, MAPA, plano e REGISTRO atualizados no mesmo commit.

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
- **DoD-29** Auditoria de conformidade (D-85): todo achado `AF-xx` do [08-auditoria-de-conformidade.md](08-auditoria-de-conformidade.md) está corrigido, com um teste que falhava antes e passa depois, ou fechado por uma decisão registrada (`D-xx`) com o motivo. Uma auditoria nova e independente (F15-T05) não encontra desvio sem registro entre o plano, o REGISTRO e o código.

### Arquitetura e código
- **DoD-11** Módulos e camadas seguem as regras do §4.3. O dependency-cruiser roda no CI e precisa dar 0 violações e 0 ciclos.
- **DoD-12** 100% de `src/` está em TypeScript `strict`, com `allowJs` desligado e nenhum `any` implícito.
- **DoD-13** Limites de tamanho e estilo:
  - nenhum componente passa de 300 linhas e nenhum outro arquivo passa de 400;
  - não existe `style={{}}` com valor fixo;
  - nenhuma cor fica fora dos tokens de design.
- **DoD-14** Lint com 0 erros e 0 avisos. Prettier aplicado. O knip não encontra código morto.

### Testes
- **DoD-15** Cobertura e testes:
  - o `dominio/` de cada módulo e `plataforma/dominio` têm pelo menos 95% de cobertura de branches;
  - todo caso de uso (`aplicacao/`) tem teste em memória; cada adaptador passa numa suíte de contrato que roda em memória e no emulador; os fluxos críticos têm teste de integração no emulador;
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

### Onde cada critério ganha evidência

| Critério | Evidência produzida em |
|---|---|
| DoD-01 | F0-T12 (matriz) e o aceite padrão de cada tarefa (§0.2) |
| DoD-02, DoD-03 e DoD-28 | `scripts/audit` (F6-T04), na janela (F6-T07) e na F10-T03 |
| DoD-04 | F6-T02 e F10-T02; reaberta pela auditoria (AF-25): F13 |
| DoD-05 | `restaurar.mjs` (F0-T03) e o ensaio de restauração (F6-T05) |
| DoD-06 e DoD-25 | F6-T06 e F8-T09 |
| DoD-07 | M002 (F6-T07), F8-T07 e F8-T11 |
| DoD-08 | F8-T04 |
| DoD-09 | F8-T05 e F8-T06 |
| DoD-10 | F3-T03, F3-T10 e F6-T06 |
| DoD-11, DoD-13 e DoD-14 | `verify` (F0-T09), com a lista de exceções do código antigo vazia na F5-T08 |
| DoD-12 | F10-T02 |
| DoD-15 | F2-T10, F3-T06 e cada tarefa com caso de uso; reaberta (AF-35): F15-T01 |
| DoD-16 | F4-T04 e F9-T04 |
| DoD-17 | F9-T08: custo por operação medido na homologação × premissas do §10, e `ops:cota` numa feira; reaberta (AF-30): F14-T04, com o custo de cada fluxo medido no emulador e conferido pelo E2E `custoDeLeituras.spec.ts` (R-0235 a R-0239; a homologação não foi medida, por escolha do usuário) |
| DoD-18 | F9-T05 (E2E de venda sem rede) |
| DoD-19 | F9-T04 (Lighthouse) |
| DoD-20 | F5-T02 e F9-T07; reaberta (AF-37): F15-T03 |
| DoD-21 | `check:registro` (F0-T10) |
| DoD-22 | F5-T08 e F10-T03 |
| DoD-23 | F10-T04 |
| DoD-24 | F10-T05 |
| DoD-26 | F6-T09, F7-T04 e F7-T05 |
| DoD-27 | F4-T08, com um caso a cada registro novo; reaberta (AF-29): F14-T02 |
| DoD-29 | F15-T05 |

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
| D-29 | **Custo escondido de verdade** (Q-03 f, opção b):<br>• o custo fica em `ProdutosCustos`, que só gerente e admin leem;<br>• a venda não guarda custo;<br>• o lucro é calculado na leitura, por quem pode ver custo, com o custo vigente na data da venda.<br>Com os papéis da D-57, veem custo o admin, o titular e os gerentes (§5.5) | Usuário e IA | §5.2, §5.6, F7-T06 |
| D-30 | **Lucro**, em todo o sistema: `total − custo − taxa − comissão`. O total já desconta todos os descontos: promoções, regra da origem, forma de pagamento e manual. O "Lucro %" do card do produto continua sendo a margem do produto | Usuário (Q-02) | §5.6, F7-T06 |
| D-31 | **Ordem da cascata:** promoções → desconto padrão da regra da origem → desconto da forma de pagamento → desconto manual | Usuário (Q-01) | §5.6, F7-T01 |
| D-32 | **Seeds:**<br>• os botões "Carregar Produtos de Teste" e "Carregar Promoções Padrões" deixam de existir em todos os ambientes;<br>• dados de exemplo só entram por script, fora da produção.<br>Substitui a D-23 | Usuário (P-1) | F1-T02 |
| D-33 | O estoque só aceita números inteiros | Usuário (Q-10) | §5.1, §5.2 |
| D-34 | A coleção `Eventos` passa a se chamar `Origens`, com os mesmos IDs | Usuário (Q-06) | M004 |
| D-35 | **Dados de teste:** exclusão lógica na produção e cópia ativa na homologação.<br>• São a origem e a regra "evento teste", as 2 vendas de teste e o depósito "Testes".<br>• As 6 unidades do depósito "Testes" ficam zeradas na produção | Usuário (Q-05) | M008, M014, F0-T06 |
| D-36 | As 97 vendas antigas sem depósito recebem o depósito padrão na migração, sem mexer no estoque. Substitui a S-07 | Usuário | M012, F7-T04 |
| D-37 | As 3 promoções "Combo" são dados válidos e continuam valendo | Usuário (Q-09) | M010, F1-T02 |
| D-38 | **Contas:**<br>• as 3 contas da equipe são admin da loja Crodiloja;<br>• a conta `fir…` fica desabilitada até ser excluída na F8-T07;<br>• os ajustes de estoque de 28/11 ficam como estão.<br>Os papéis foram revistos pela D-45 (Q-24) e pela D-70 (S-13) | Usuário (Q-04, Q-07, Q-08) | R-0006, M002 |
| D-39 | A homologação `crodiloja-hml` fica no plano Spark, sem custo e sem tocar na produção | Usuário (Q-11) | F0-T08 |
| D-40 | **Repositório:**<br>• continua público por enquanto;<br>• a branch da refatoração pode ir para o GitHub;<br>• backups, sementes, segredos e e-mails completos nunca vão;<br>• uma revisão completa de segurança fecha o projeto (F10-T07) | Usuário (Q-12) | §12, F10-T07 |
| D-41 | **Sistema de contas melhor**, pedido junto com a C-1: convites, cadastro e recuperação de senha. Detalhado na D-48 | Usuário | F8-T11 |
| D-42 | **Migração por cópia:**<br>• os dados da raiz (v1) são copiados e transformados para `Empresas/crodiloja/…` (v2), com a loja `principal` (revisto pela D-56);<br>• a raiz fica congelada, como arquivo e como caminho de reversão;<br>• a partir da F6, o app só conhece o formato v2, sem leitura dupla | IA (técnica) | §6, F6 |
| D-43 | **Estoque num documento por depósito:**<br>• `Estoques/{depositoId}.porVariante` (D-51), com incrementos atômicos;<br>• a baixa de estoque fica dentro da própria venda;<br>• uma venda grava 3 documentos (venda, depósito e auditoria), qualquer que seja o número de itens.<br>Resultado: menos cota e menos verificações nas regras.<br>**Revista pelas D-59 e D-68:** a venda grava 5 documentos, com o uso do mês e o resumo do dia (§4.6) | IA (técnica) | §5.2, §10, RSK-15 |
| D-44 | **Configuração global separada da loja:**<br>• `Sistema/app` guarda o que vale para todos, como a versão mínima do app;<br>• `Empresas/{empresaId}` guarda o perfil, a situação e a assinatura da empresa, e `…/Lojas/{lojaId}` guarda o perfil da loja: nome, fuso, moeda e marca (revisto pelas D-56 e D-59) | IA (técnica) | §5.2, F4-T03 |
| D-45 | **Substituída pela D-57.** **Papéis.** Substitui a D-27.<br>• `admin` é papel da plataforma: acessa todas as lojas, cria e suspende lojas e cria o primeiro gerente de cada uma;<br>• `gerente` administra tudo de uma loja, inclusive equipe, pagamentos, auditoria e exportação;<br>• `vendedor`, conforme a D-46.<br>Uma conta pode participar de várias lojas, com papéis diferentes | Usuário (Q-14, Q-17) e IA (mecanismo) | §5.5, F6-T06, F8 |
| D-46 | **Vendedor.** Substitui a D-28.<br>• registra vendas e edita ou cancela **qualquer** venda da loja, sem prazo;<br>• ajusta, repõe e transfere estoque;<br>• dá desconto manual e desliga descontos automáticos.<br>Não cria origens, não vê custo nem lucro e não mexe em produtos, depósitos, categorias, coleções, preços, promoções, pagamentos nem equipe | Usuário | §5.5, F7-T04 |
| D-47 | **Permissões por ação:** o código e as regras perguntam "pode fazer X?" (`venda.editar`, `estoque.ajustar`…), nunca "é gerente?". A tabela papel → ações fica num lugar só (`plataforma/acesso`, D-62) e é espelhada nas regras, com teste de paridade. Um papel novo ou personalizado vira só uma linha nova.<br>**Completada pela D-71:** o membro guarda as permissões resolvidas, e um papel personalizado é só outro conjunto de grupos | IA (técnica) | §5.5, F2-T11, E-19 |
| D-48 | **Contas e convites:**<br>• nem toda pessoa precisa de conta própria; contas compartilhadas são aceitas, e a venda registra a conta que vendeu;<br>• admin e gerente convidam pelo e-mail para uma loja;<br>• existe "esqueci minha senha", enviado pelo próprio Firebase.<br>Com os papéis da D-57, convida quem administra a equipe, para a empresa ou para lojas (§5.5) | Usuário (Q-15) | F8-T11 |
| D-49 | **Pronto para clientes pagantes** (Q-16): a parte técnica fica preparada para cobrar.<br>• situação da loja (`ativa`, `em_teste`, `suspensa`, `encerrada`), aplicada pelas regras;<br>• plano e recursos por loja, para ligar e desligar funções;<br>• exportação e encerramento de loja;<br>• aceite dos termos de uso e da política de privacidade registrado;<br>• backups e PITR no Blaze.<br>A cobrança em si fica para depois (E-16).<br>**Revista pela D-59:** situação, plano e recursos passam a ser da empresa; a loja só fica ativa ou encerrada | Usuário e IA | §5.2, F8-T10, F8-T12, F8-T13 |
| D-50 | **Blaze quando entrar a segunda loja** (Q-19). Até lá, nada depende de Cloud Functions. Os serviços externos ficam atrás de interfaces, para que convites, cobrança e nota fiscal possam rodar no servidor depois, sem mudar telas | Usuário e IA | §4.2, D-05 |
| D-51 | **Variações de produto** (Q-22):<br>• todo produto tem pelo menos uma variante;<br>• estoque, custo, código de barras e itens de venda apontam para a variante;<br>• o produto simples tem uma variante única, com o mesmo id do produto, e a tela não mostra variação até o recurso existir | Usuário e IA | §5.2, M006, M012 |
| D-52 | **Cliente e nota fiscal**, só preparados (Q-21): a venda ganha `clienteId` e `documentoFiscal` vazios; a coleção `Clientes` e a interface `EmissorFiscal` ficam reservadas. A emissão vai exigir o Blaze e um serviço de emissão | Usuário e IA | §5.2, E-01, E-02 |
| D-53 | **Marca e temas** (Q-23):<br>• o sistema tem um nome geral, a escolher depois (Q-25, D-66);<br>• cada loja escolhe as cores entre opções básicas;<br>• todas as cores, espaçamentos e fontes são variáveis (tokens);<br>• o layout vai ser redesenhado em breve, então a refatoração não investe em design | Usuário | F5-T01, Q-26 |
| D-54 | **Um projeto, lojas independentes** (Q-13, Q-18): confirma a D-26. Lojas de clientes diferentes não compartilham nada | Usuário | §4.7 |
| D-55 | **Pagamento:** uma forma só por venda, como hoje (Q-20). O modelo guarda `pagamentos[]` com um item, para permitir divisão no futuro sem migração (E-03) | Usuário e IA | §5.2 |
| D-56 | **Empresa acima das lojas** (Q-27):<br>• o cliente que assina é uma **empresa** (`Empresas/{empresaId}`), com uma ou mais lojas em `Empresas/{empresaId}/Lojas/{lojaId}`;<br>• a empresa é a fronteira de isolamento e de cobrança: empresas diferentes não compartilham nada (D-25, D-54);<br>• dentro da empresa, cada membro só acessa as lojas em que tem papel;<br>• uma conta pode participar de várias empresas e lojas.<br>A Crodiloja é a empresa `crodiloja`, com a loja `principal`. Revisa a D-26, a D-42 e a D-44 | Usuário (Q-27) e IA (mecanismo) | §4.7, §5, §6, F3-T08 |
| D-57 | **Papéis com escopo.** Substitui a D-45.<br>• `admin`: plataforma; acessa todas as empresas, cria empresas e define planos;<br>• `titular`: dono da empresa; pode tudo nela, inclusive lojas, assinatura e gerentes da empresa;<br>• `gerente` da empresa (todas as lojas e o catálogo) ou de uma loja (só aquela loja);<br>• `vendedor`, por loja (D-46).<br>Pela Q-24, `eri…` é admin da plataforma, e `mar…` e `cro…` são gerentes da empresa Crodiloja. O titular está na S-13.<br>**Completada pela D-70:** o titular é `mar…` | Usuário (Q-14, Q-17, Q-24, Q-27) e IA (mecanismo) | §5.5, M002, F8-T01 |
| D-58 | **O que é da empresa e o que é da loja** (Q-29):<br>• empresa: catálogo (produtos, variantes, categorias, coleções, fotos e custos), promoções, depósitos, estoque, lotes, equipe, convites, uso e auditoria, e os futuros clientes, fornecedores e financeiro;<br>• loja: perfil, configurações, formas de pagamento, origens, edições, regras de preço, vendas, resumos e o futuro caixa;<br>• `disponivelEm` no produto e `lojaIds` no depósito permitem catálogos e estoques separados ou compartilhados, com o mesmo modelo | IA (proposta), confirmada pelo usuário (Q-29) | §5.2 |
| D-59 | **Assinatura com níveis e limites:**<br>• `Planos/{planoId}` guarda limites numéricos (`null` = sem limite) e recursos que ligam ou desligam funções;<br>• a empresa guarda a situação (`ativa`, `em_teste`, `suspensa` ou `encerrada`) e uma cópia resolvida do plano, lida pelas regras sem custo extra; a loja só fica ativa ou encerrada;<br>• contadores em `Uso/atual` e `Uso/{AAAA-MM}`, atualizados no mesmo lote de cada operação;<br>• as regras aplicam os limites de cadastro; a venda nunca é bloqueada, só contada, e o cancelamento não devolve a contagem do mês (confirmado na Q-30);<br>• a Crodiloja fica no plano `interno`, sem limites. Os níveis e valores são definidos depois (Q-30).<br>Revisa a D-49 | Usuário e IA | §5.2, §5.5, F2-T12, F6-T10, F8-T12 |
| D-60 | **Edições de origens** (E-25), preparadas:<br>• `Edicoes` na loja, com origem, nome, período e situação;<br>• a venda ganha `edicaoId`, e o resumo diário soma por edição;<br>• os custos da edição (mesa e outros) são `Lancamentos` com `edicaoId`, o mesmo mecanismo do financeiro (E-15), para não haver dois jeitos de registrar custo;<br>• resultado da edição = lucro das vendas da edição (D-30) − custos da edição.<br>Telas e cálculo entram quando você pedir | Usuário e IA | §5.2, F6-T09 |
| D-61 | **Lote e validade, com o aviso pronto para ligar** (E-13):<br>• `Lotes` na empresa, com validade; `controlaLote` na variante; `porLote` no estoque; `loteId` nos movimentos e no `estoqueAplicado`;<br>• política de saída de lote plugável (FEFO, quando for construída);<br>• aviso: porta `FonteDeAlerta`, configuração `Configuracoes/alertas.validade` (desligada) e índice por validade.<br>A função de aviso não é construída agora | Usuário | §5.2, F2-T13, F6-T09 |
| D-62 | **Monólito modular com módulos hexagonais:**<br>• o app é dividido em módulos de negócio (§4.2), cada um com domínio, aplicação (casos de uso e portas), infraestrutura (adaptadores) e UI;<br>• módulos só se falam pela API pública (`index.ts`), numa direção fixa e sem ciclos;<br>• casos de uso não dependem de React nem do navegador, para poderem rodar no servidor (D-50).<br>Substitui as camadas globais `domain/`, `data/`, `state/` e `features/` do plano anterior. O MAPA tem a tabela de equivalência.<br>**Completada pela D-72:** camadas também na plataforma, API pública por camada e duas raízes de composição | IA (técnica) | §4.1 a §4.4, MAPA |
| D-63 | **Pontos de extensão por registro** (aberto para extensão, fechado para modificação): tipos de promoção, pagamento, produto, movimento, status e canal; políticas de lote; etapas da cascata; elos de preço; contribuidores do lote de venda; assinantes de eventos; fontes de alerta; portas para serviços externos; módulos com rotas, menus, ações, recursos, coleções e regras. Expandir é registrar, e não editar (§4.8).<br>**Completada pela D-73:** só registra quem está acima do dono; slots de interface e inicializadores de empresa e loja | IA (técnica) | §4.8, F2-T14, F4-T08 |
| D-64 | **O modelo evolui sem quebra:**<br>• `schemaVersao` em cada documento, e mappers que leem versões antigas (upcasters) e gravam só a atual;<br>• escrita sempre parcial, para que um aparelho desatualizado não apague campos que não conhece;<br>• campos novos opcionais, regras antes do app e remoção em duas etapas (expand/contract, com `versaoMinimaApp`);<br>• enums abertos.<br>Migração grande só quando não houver outro jeito | IA (técnica) | §5.1, §6 |
| D-65 | **Todas as expansões preparadas** (Q-28, Q-31): E-01 a E-24; E-25 e E-26, pedidas pelo usuário; e E-27 a E-30, propostas pela IA e aprovadas. Preparar = ponto de encaixe com teste (AGENTS.md, regra 14). A E-18 (filiais) entra no próprio modelo (D-56) | Usuário | §2.6, F6-T09 |
| D-66 | **Nome e visual mantidos** (Q-25, Q-26): o nome continua o de hoje, guardado num só lugar (`plataforma/config/marca.ts`), até você escolher outro. A F5 reorganiza o código e os tokens sem redesenhar | Usuário | F5 |
| D-67 | **Brasil, reais e português** (S-11 confirmada): padrão `pt-BR`, `BRL` e `America/Sao_Paulo`, gravados no perfil de cada loja e usados por toda a formatação. Os textos ficam num catálogo (E-23) | Usuário | §5.2, F4-T07 |
| D-68 | **Resumo diário por loja** (E-14): `Resumos/{AAAA-MM-DD}`, atualizado por incremento nos lotes de venda, edição e cancelamento. KPIs e relatórios leem os resumos, e a auditoria confere com as vendas | IA (técnica) | §4.6, §5.2, §10 |
| D-69 | **Eventos de domínio no outbox:** toda operação grava um evento tipado (`VendaRegistrada`, `EstoqueAjustado`…) na `Auditoria`, no mesmo lote. Hoje nenhum assinante é obrigatório; no Blaze, uma função lê dali para notificações, integrações e nota fiscal, sem mudar o app | IA (técnica) | §4.4, F3-T10, E-20 |
| D-70 | **Contas da Crodiloja** (S-13):<br>• `mar…` é titular da empresa Crodiloja;<br>• `cro…` é gerente da empresa;<br>• `eri…` é só admin da plataforma: não é membro de nenhuma empresa e acessa as empresas dos clientes pela claim `plataformaAdmin`.<br>Completa a D-57 e revisa a D-38 | Usuário | §5.5, M001, M002 |
| D-71 | **Permissões resolvidas no membro** (revisão final):<br>• as ações são agrupadas em grupos de permissão, declarados pelos módulos; os papéis (titular, gerente e vendedor) são predefinições de grupos;<br>• `Membros` guarda os grupos resolvidos por escopo (`permissoes`), gravados pelo caso de uso de equipe;<br>• as regras conferem o grupo no documento do membro, que já é lido, sem leitura a mais;<br>• um papel personalizado (E-19) é só outro conjunto de grupos;<br>• o acesso do admin da plataforma a uma empresa de cliente fica registrado na auditoria dela.<br>Completa a D-47 | IA (técnica) | §5.2, §5.5, F2-T11, F6-T06, F8-T12, E-19 |
| D-72 | **Camadas também na plataforma, API pública por camada e duas raízes de composição** (revisão final):<br>• a plataforma segue as camadas dos módulos: as portas comuns (`UnidadeDeTrabalho`, `Relogio`, `GeradorDeId`, `ArmazenamentoLocal` e `ContadorDeUso`) ficam em `plataforma/aplicacao`, e os adaptadores, em `plataforma/infra`;<br>• `caminhos.ts` monta texto, sem Firebase, e só a infra o importa;<br>• cada módulo expõe uma entrada por camada (`publico/`) e se define em duas partes: dados (sem React, carregável pelos scripts) e interface;<br>• o schema do manifesto de dados é a fonte única do Zod e da estrutura validada nas regras;<br>• uma raiz de composição para o app e outra para a sessão, criada ao entrar numa loja e descartada ao sair;<br>• erros esperados voltam como valores (`Result`), com os códigos traduzidos na fronteira | IA (técnica) | §4.1 a §4.5, §5.5, F0-T09, F3-T09, F4-T01 |
| D-73 | **Extensão na direção das dependências** (revisão final):<br>• só registra num ponto de extensão quem está acima do dono no grafo, ou o `app/`; o dono chama diretamente o que está abaixo dele (a venda chama o estoque e o contador de uso);<br>• slots de interface, do módulo que desenha a tela, preenchidos pelos módulos de cima;<br>• portas do dono implementadas por quem está acima (KPIs e ranking: porta em vendas, implementação em relatórios);<br>• inicializadores de empresa e loja: cada módulo cria os próprios dados iniciais;<br>• cada coleção tem um dono (chave `escopo/Nome`); `Configuracoes` é declarada por documento; as reservadas ficam com a plataforma até o módulo dono nascer;<br>• motores do checkout com composição congelada | IA (técnica) | §4.3, §4.6, §4.8, §5.6, F2-T14, F8-T09, F9-T02 |
| D-74 | **Três tipos de documento** (revisão final):<br>• entidades editáveis: `versao` e auditoria por versão;<br>• registros só de criação: movimentos, auditoria e erros;<br>• contadores (`Estoques`, `Resumos` e `Uso`): só incremento, sem `versao`, com `ultimaOperacao`, a auditoria da operação que os mudou.<br>As regras amarram cada contador à operação do mesmo lote, e o contador do plano muda só em 1, conferido pela entidade contada: ninguém burla um limite editando o contador. A situação das lojas é copiada na empresa, para as regras não lerem mais um documento | IA (técnica) | §5.1 a §5.5, RSK-15 |
| D-75 | **Virada com a gravação v2 completa** (revisão final):<br>• antes da F6-T07 ficam prontos `Versoes`, `contextoPreco` e `versaoMotor`, contadores, resumos, regras, índices e auditorias (a F7-T03 foi absorvida pela F6-T02);<br>• a contagem física tem data e hora, e a M008 aplica por cima o que foi registrado depois dela;<br>• o ensaio final usa uma semente nova, posterior à R4.<br>**Revisa a S-04 (proposta da IA, vale enquanto você não se opuser):** desde o R-0003 a produção aplica promoções; numa venda legada, as promoções gravadas são mantidas como estavam, sem recálculo.<br>**Confirmada por você em 2026-12-08 (§2.4):** antes do R-0003 os descontos eram fixos no código, sem promoções configuráveis. Todo desconto gravado numa venda legada é mantido na migração, com o mesmo valor (M012) | IA (técnica e proposta) e Usuário (confirmação) | §5.7, §6, F6, F7-T03, F7-T04, S-04 |
| D-76 | **Releases e hotfix** (revisão final): todas as releases saem da `refactor/arquitetura`, a começar pela R1, e `main` avança até o commit publicado. O hotfix sai de `main` e, depois da R2, é refeito no destino que o MAPA indica. Entre a F6-T02 e a F6-T07, nada da branch é publicado | IA (técnica) | §6.1, §9, §12, F1-T11 |
| D-77 | **Trabalho com vários agentes** (revisão final): um coordenador integra, numera os registros e é o único que acessa a homologação e a produção; os executores trabalham em worktrees fora do OneDrive, com emulador próprio e arquivos exclusivos. Arquivos grandes são explorados por faixas do MAPA e cortados por um agente só, antes do trabalho em paralelo (AGENTS.md §9) | Usuário (pedido) e IA (protocolo) | §7.0, §12, AGENTS.md §9 |
| D-78 | **Operação com custo mínimo no Spark** (revisão final):<br>• backup incremental a partir da F6, e auditorias (`audit:*`) sobre o backup local, sem ler a produção;<br>• a auditoria da criação não copia o documento, e a da edição guarda só o que mudou;<br>• `ErrosApp` com id determinístico: um documento por erro, conta e dia;<br>• resumos diários com os recortes que os KPIs usam;<br>• lucro em período longo medido antes; se passar do orçamento, um resumo diário de custo entra numa tarefa própria;<br>• semente, dados do emulador e golden master fora do OneDrive | IA (técnica) | §3.4, §5.1, §5.2, §10, F0-T06, F6-T04, F7-T06 |
| D-79 | **Limite de tamanho do JavaScript na F3 e na F4** (pedido de 2026-12-09, na liberação da F3: "aumente o limite da forma que precisa, mas de forma otimizada ainda"):<br>• o cache offline do Firestore (D-20, A6), o Zod e as camadas novas aumentam o bundle antes da divisão em partes (F4-T04);<br>• a cada tarefa, o limite do `check:bundle` sobe só o que foi medido, com folga de até 1,5 kB, e só depois das otimizações possíveis (por exemplo, Auth só com e-mail e senha e `zod/mini`), anotadas no REGISTRO;<br>• na F4-T04, o `check:bundle` passa a medir o JavaScript da abertura, com a meta de 250 kB da DoD-16. Exceção à regra de que as linhas de base só descem (AGENTS.md §2, regra 8) | Usuário | F3, F4-T04, DoD-16 |
| D-80 | **Releases só quando necessárias** (pedido de 2026-12-10, na liberação da F4: "só publique se for necessário publicar. se não, vamos aguardar até estar tudo finalizado pra publicar"):<br>• a R2 (F3) não é publicada agora; o pedido de confirmação do R2 (código do `deploy:prod`) perde a validade;<br>• as próximas releases saem juntas, quando forem necessárias (por exemplo, antes da virada da F6, que exige o app novo na produção, ou para um hotfix) ou quando você pedir; cada uma segue o roteiro do §9 e o §6;<br>• uma fase cuja entrada cita uma release (F4: R2; F5: R3) começa quando a fase anterior termina; as fases que mexem em dados da produção (F6) continuam exigindo a release antes | Usuário | §7.0, §9, F3, F4, F5 |
| D-81 | **Como a F5 é feita** (2026-12-11, na liberação da F5: "Pode fazer do jeito que recomendou"):<br>• as capturas "antes" são tiradas localmente, sem a R3: build servido pelo `vite preview`, no emulador, com os dados sintéticos do E2E e o relógio fixo, nos temas claro e escuro e nos três layouts (tablet, celular em pé e celular deitado). Ficam fora do repositório, em `C:\Users\erick\crodiloja-dados\capturas\`, como o golden master, e são comparadas pelo `toHaveScreenshot` do Playwright (`npm run test:visual`, fora do `verify` e do CI, porque dependem da renderização desta máquina);<br>• um agente só, em sequência, sem executores em paralelo. Sem paralelo, o corte mecânico dos arquivos grandes (§7.0) deixa de ser um passo próprio: cada subtarefa tira a sua faixa do arquivo antigo direto para o código novo;<br>• `axe-core` (versão exata) nos testes de componente (F5-T02);<br>• o dinheiro continua escrito como hoje (`formatarReaisV1`: "R$ 1234,56", sem separador de milhares e sem espaço fixo). Trocar pela formatação da localidade (`formatacao`, R-0091) é uma decisão à parte, depois da F5 | Usuário | F5, §7.0 |
| D-82 | **As telas da F5 continuam no formato de hoje** (técnica, na liberação da F5): as telas novas leem as stores no formato que as telas antigas recebem (`ouvirParaTelaV1`), agora tipado em cada módulo. A troca para as entidades do domínio fica para a F6-T02, junto com os mappers v2 e o schema final (F6-T01): as entidades de hoje ainda não têm tudo o que as telas mostram (custo, estoque por depósito e campos legados), e trocar agora faria reescrever as telas duas vezes. Substitui a frase "as telas novas da F5 passam a usar o `ouvir` com os tipos do domínio" das decisões de implementação da F4<br>**Revista pela D-84; as telas usam as entidades desde a F13 (D-97).** | IA (técnica) | F5, F6-T02, DoD-04 |
| D-83 | **Empresa em teste depois do prazo** (pedido de 2026-12-14, ao liberar a R4: "Prazo vencido deixa uma notificação em tela mas nao bloqueia função"): uma empresa `em_teste` depois do `assinatura.testeAte` continua com o uso normal; o app só mostra um aviso na tela. Nenhuma função é bloqueada, nem pelas regras nem pelo app. Responde à pendência do R-0048; entra na F6-T06 (regras) e na F6-T10 (aviso) | Usuário | §5.5, F6-T06, F6-T10 |
| D-84 | **As telas continuam no formato de hoje durante a F6** (técnica, na liberação da F6): na F6-T02, os repositórios v2 entregam às telas o formato que elas recebem hoje, por um adaptador v2 → tela no `infra/` de cada módulo; cada tela troca para as entidades do domínio na tarefa da F7 que a refaz (T02, T04, T06 e T07). Revisa a D-82. O que o modelo v2 muda sozinho na tela (como o total real do estoque, A2) é registrado na F6-T02<br>**Cumprida na F13, e não na F7: AF-34 e D-97.** | IA (técnica) | F6-T02, F7, D-82, DoD-04 |
| D-85 | **Fases de correção F11 a F15** (pedido do usuário de 2026-12-21: "com base nessa análise consolidada, quero que gere novas fases de finalização/ correção para que sejam aplicadas e levem o projeto à finalização completa da refatoração. Adicione toda essa análise e gere novas fases "relâmpago", apenas para essas correções, seguindo as mesmas regras"):<br>• a auditoria de conformidade fica em `08-auditoria-de-conformidade.md`, com os achados `AF-01` a `AF-47`;<br>• as fases F11 a F15 só corrigem esses achados. Nada fora deles entra (AGENTS §2.12); um achado novo vira `AF` novo no 08 e tarefa nova, com registro;<br>• "relâmpago": tarefas curtas, uma por commit, cada uma com um teste que falhava antes e passa depois (aceite padrão, §0.2);<br>• valem todas as regras do AGENTS: produção só pelo §6, REGISTRO e MAPA no mesmo commit e `verify` verde;<br>• a refatoração só termina com a DoD-29<br>**As releases foram revistas pela D-99.** | Usuário | §7 (F11 a F15), DoD-29, 08-auditoria |
| D-86 | **A versão do app acompanha as releases** (técnica, AF-13):<br>• o `package.json` leva a versão semântica de cada release (R9 = `2.0.1`, R10 = `2.0.2`, R11 = `2.0.3`, R12 = `2.1.0`; numeração revista pela D-99), que o build grava como `appVersao` e o app mostra;<br>• o `versaoMinimaApp` de `Sistema/app` só sobe quando uma release muda o formato gravado ou as regras de um jeito que a versão anterior não aceita, sempre pelo protocolo do AGENTS §6 | IA (técnica) | D-44, F11-T09, §9 |
| D-87 | **Excluir tem volta** (técnica, AF-01; cumpre o §4.6, "restaurar consome de novo"):<br>• as regras aceitam a restauração de um documento excluído (`excluido: true → false`, com `versao + 1` e auditoria) por quem pode criar aquela entidade, e a restauração consome o limite do plano de novo;<br>• recriar a regra de preço de uma origem e reanexar uma foto gravam o conteúdo novo sobre o documento excluído, como uma restauração;<br>• nada é apagado de vez (AGENTS §2.10) | IA (técnica) | F11-T01, §4.6, §5.5 |
| D-88 | **Teto de estoque por lote** (resposta à Q-32, AF-02):<br>• a F11-T02 mede, com a maior venda real, os limites de acessos e de expressões das regras;<br>• se a medição comportar essa venda com folga, o teto sobe;<br>• se não comportar, a baixa de estoque de uma venda, edição ou cancelamento acima do teto é gravada em mais de uma auditoria, no mesmo lote;<br>• impedir no PDV a venda acima do teto não entra; só com nova pergunta ao usuário | Usuário (recomendação da IA aceita) | F11-T02, §4.6, §5.5, RSK-24 |
| D-89 | **Loja encerrada só volta pelo admin** (resposta à Q-33, AF-14):<br>• só o admin da plataforma reativa uma loja encerrada, com o acesso registrado (D-71);<br>• o titular só encerra;<br>• a cópia `situacaoLojas` em `Empresas` só muda junto com o documento da Loja correspondente, no mesmo lote, e só para uma Loja que existe | Usuário (recomendação da IA aceita) | F12-T01, F8-T10, DoD-28 |
| D-90 | **Convite com o cadastro público desligado** (resposta à Q-34, AF-19):<br>• o cadastro público continua desligado;<br>• quem ainda não tem conta recebe uma conta criada pelo admin; o convite só liga uma conta que já existe, e a tela de convite explica isso;<br>• o `email_verified` entra no aceite do convite se as contas criadas pelo admin puderem nascer verificadas;<br>• religar o cadastro (F8-T11) só depois do *Enforce* do App Check (F8-T04), e então com o `email_verified` obrigatório no aceite | Usuário (recomendação da IA aceita) | F12-T05, F8-T04, F8-T11 |
| D-91 | **Lucro do período sob pedido** (resposta à Q-35, AF-30):<br>• para quem vê custo, o lucro do período é calculado só quando a pessoa pede, num botão, com o período limitado;<br>• o tamanho máximo do período é proposto pela F14-T04, com a medição de custo, e confirmado com o usuário;<br>• nada novo é gravado no lote da venda, que já usa 17 dos 20 acessos das regras;<br>• é uma mudança visível: a F14-T04 atualiza o checklist e a matriz<br>**O período ficou decidido na D-105: até 92 dias.** | Usuário (recomendação da IA aceita) | F14-T04, F9-T02, §10, DoD-17 |
| D-92 | **Devolução do texto apagado do REGISTRO** (resposta à Q-36, AF-39):<br>• o texto original das entradas R-0115, R-0116 e R-0117 volta, tirado do histórico do git. É a única exceção ao AGENTS §2.11, para desfazer uma edição indevida, e uma entrada nova registra a devolução;<br>• a alteração não commitada da cópia de trabalho, que apaga duas linhas da R-0115, é descartada;<br>• as duas coisas são feitas na F15-T04, ou antes, se o usuário pedir. Até lá, nenhum commit inclui aquela alteração | Usuário (recomendação da IA aceita) | F15-T04, AGENTS §2.11 |
| D-93 | **Titularidade transferida só pelo admin** (resposta à Q-37, AF-16):<br>• cada empresa ativa tem exatamente um titular ativo (§5.3, item 6);<br>• só o admin da plataforma transfere a titularidade, por script ou pelo painel, com registro;<br>• a transferência pelo próprio titular não entra agora; pode virar uma expansão, se o usuário pedir | Usuário (recomendação da IA aceita) | F12-T03, §5.3 |
| D-94 | **Gerente de loja vê só a equipe das suas lojas** (resposta à Q-38, AF-24):<br>• o gerente de uma loja lê só os membros e os convites das lojas em que é gerente;<br>• o titular e o gerente da empresa continuam vendo todos;<br>• se isso não couber no limite de acessos das regras, a F12-T07 traz a medição e o usuário decide de novo | Usuário (recomendação da IA aceita) | F12-T07, AGENTS §2.13 |
| D-95 | **Exclusão de depósito retomável** (2026-12-21, F11-T07.a, AF-08):<br>• até 15 variantes com saldo (7 na transferência), tudo num lote só;<br>• acima disso, o estoque sai antes, em lotes auditados dentro do teto das regras (`TETO_DO_ESTOQUE_DELTA`), e o último lote desliga as origens, troca o padrão, exclui o depósito e devolve o uso, juntos;<br>• uma falha no meio deixa o depósito ativo, com as origens e o padrão, e repetir a exclusão termina o que faltou;<br>• não muda regra de negócio | Usuário (recomendação da IA aceita) | F11-T07.a, R-0199 |
| D-96 | **O padrão excluído passa a outro depósito ativo** (2026-12-21, F11-T07.a, AF-08):<br>• com transferência, o padrão vai para o destino;<br>• sem ela, para o primeiro dos outros depósitos ativos da loja, em ordem alfabética;<br>• sem nenhum outro, a exclusão é recusada com um aviso (a loja precisa de um depósito) | Usuário (recomendação da IA aceita) | F11-T07.a, R-0199 |
| D-97 | **Como a F13 tira o formato de tela v1** (2026-12-22, na liberação da F13; revisa a ordem da D-84 para a F13):<br>• **A:** a F13-T01 troca de uma vez os listeners e as stores da sessão para as entidades, porque as stores são compartilhadas entre os módulos; as telas que ainda leem o formato de hoje recebem listas calculadas das entidades por conversores provisórios no `ui/` do módulo dono (exportados pelo `publico/ui`), que o `app/` junta quando a lista vem de dois módulos; da F13-T02 à T06, cada módulo tira a sua conversão, e a T07 confere que não sobrou nenhuma;<br>• **B:** os testes E2E, visuais, de golden master e diferenciais ficam intactos; os de integração e de unidade passam para o listener tipado, com os mesmos cenários e valores, e cada troca fica listada no REGISTRO;<br>• **C:** o critério da F13-T07 pega todos os tipos e conversores do formato v1 (`ObjetoDeTelaV1`, `ListaDeTelaV1`, `ObjetoDaTelaV1`, `*ParaTelaV1`, `*ParaTelaV2`, `*DeLegado` e os `legado.ts`), não só os nomes da ficha; o código v1 que só as migrações e os testes usam vai para `scripts/migrations/lib/v1/`; o `formatarReaisV1` e a digitação em reais continuam (D-81);<br>• **D:** o sentinela `'all'` do depósito (`TODOS_OS_DEPOSITOS`, proibido pelo AGENTS §2.15) sai na F13-T03, convertendo o valor já guardado no aparelho | Usuário (propostas da IA aceitas: "pode começar a F13 pela T01 com as propostas") | F13, R-0213 |
| D-98 | **Base do `test:visual` na F13 e a fase sem pausa entre as tarefas** (2026-12-23, na liberação da F13-T02):<br>• a F13 compara as telas com as capturas de `crodiloja-dados\capturas\f13-base` (172 capturas do `1d98423`, gravadas na F13-T01, R-0213), com `CRODILOJA_CAPTURAS=f13-base npm run test:visual`; as capturas "antes" não são refeitas;<br>• o teste visual "PDV › descontos" (`tests/visual/telas.spec.ts`), que espera o texto da promoção de antes da F7 e falha também no `1d98423`, é corrigido na F15-T03;<br>• a F13 segue da T02 à T07 sem parar entre as tarefas, com um commit e uma entrada do REGISTRO por tarefa | Usuário ("Nao precisa refazer as capturas e siga como voce recomentou. Execute a fase 13 por completo") | F13, F15-T03, R-0214 |
| D-99 | **A F13 vai para a produção sozinha, na R11 `v2.0.3`** (2026-12-28, pedido do usuário depois da F13: "publique tudo da f13. deixe 100% pra ir pra fase 14. Não inicie a fase 14, só publique o que falta em homologação, produção e etc"; revisa as releases da D-85 e da D-86):<br>• a F13 sai sozinha na R11 `v2.0.3` (F13-T08), pelo roteiro do §9 e com o protocolo do AGENTS §6, sem UAT;<br>• a release final das fases de correção passa a ser a R12 `v2.1.0` (F14 e F15, com a UAT; F15-T06);<br>• só o Hosting muda: desde a R10 (`47fda34`), a F13 não mexe no `firestore.rules`, no `firestore.indexes.json` nem no formato gravado, e o `versaoMinimaApp` fica em `2.0.2` (D-86: só sobe quando a versão anterior deixa de ser aceita);<br>• a versão `2.0.3` (correção, como a R9 e a R10) é escolha técnica da IA | Usuário (versão: IA, técnica) | §2.1, §7.0, §9, F13-T08, F15-T06 |
| D-100 | **Validação de esquema no app** (2026-12-28, na liberação da F14: "Execute a fase 14", depois do resumo da IA com as recomendações; revisa a nota da F11-T06 em `relatorios/colecoes.ts`, que deixava o zod fora do app):<br>• os mappers v2 validam o documento lido com o esquema `zod/mini` da coleção e convertem as versões antigas (upcasters) pela `schemaVersao`, que passa a ser declarada por coleção;<br>• os esquemas entram no pacote carregado depois do login; o limite dessa parte no `check:bundle` sobe só o que for medido, com folga de até 1,5 kB e registro (D-79); a abertura não muda | Usuário (recomendação da IA aceita) | F14-T01, D-64, D-79 |
| D-101 | **Achados do mapeamento da F14** (2026-12-28, mesma liberação):<br>• o mapeamento do código feito antes da F14 achou defeitos que a auditoria não lista; eles viram os achados AF-48 a AF-53 do `08-auditoria-de-conformidade.md` (D-85);<br>• cada um é corrigido, com teste, na tarefa da F14 que já mexe nos mesmos arquivos;<br>• o `disponivelEm` (AF-32), que a ficha da F14-T06 não cita, entra nela | Usuário (recomendação da IA aceita) | F14, D-85, DoD-29 |
| D-102 | **Quem lê o uso do plano** (F14-T03, AF-28, AF-49):<br>• `Uso/atual` passa a ser lido também por quem pode criar um cadastro com limite (produto, foto, depósito, membro ou loja), para a tela mostrar "N de M" antes de salvar;<br>• o `Uso/{AAAA-MM}` continua só com quem vê o plano (`assinatura.ver`) | Usuário (recomendação da IA aceita) | F14-T03, §4.6, §5.5 |
| D-103 | **Peças do §4.2 que já têm equivalente** (F14-T06, AF-32):<br>• a `CentralDeAvisos` (reservada, D-61) é a faixa de avisos do shell (`BannersDoShell`), que passa a mostrar também os alertas das fontes montadas (F14-T02); o `SeletorEmpresaLoja` é a escolha do `EmpresaLojaGate` (`TelaDeEscolha`, rota `/escolher`); o `AuthProvider` é a porta `Autenticacao`, com o `observarConta` no `App.tsx`. Não se criam componentes com esses nomes (AGENTS §2.12 e §2.14), e o §4.2 passa a citar os equivalentes;<br>• o `plataforma/i18n/formatacao.ts` sai: usá-lo mudaria o jeito de escrever o dinheiro, que a D-81 mantém. A formatação pela localidade volta como decisão própria, quando for pedida | Usuário (recomendação da IA aceita) | F14-T06, §4.2, D-61, D-81 |
| D-104 | **Vendas lê os outros módulos por porta** (F14-T07, AF-33, AF-53; revisa o texto da F14-T07):<br>• a regra `infra-nao-usa-outros-modulos` do dependency-cruiser proíbe a `infra` de importar outro módulo, até pelo `publico/`;<br>• o que a venda precisa ler do catálogo, da precificação, das promoções, dos pagamentos e do estoque passa a ser uma porta em `vendas/aplicacao`, implementada pela infra de cada módulo dono e ligada no `app/`;<br>• a `vendas/infra` deixa de ler os campos gravados das coleções dos outros módulos | Usuário (recomendação da IA aceita) | F14-T07, §4.3, D-72 |
| D-105 | **Período do histórico e do lucro** (2026-12-29, respostas do usuário na F14-T04 à proposta da D-91: "por padrão fica em 31 dias mas pode ser expandido até 92" e, sobre pedir confirmação acima de 31 dias, "sem ficar dando aviso desnecessário. O usuário aumenta pelo período que quer analisar"):<br>• o histórico abre nos últimos 31 dias até hoje (VENHIS-02; antes, 90);<br>• o lucro do período é calculado no botão "Calcular lucro", direto, sem confirmação, para o período do filtro de até 92 dias (o fim menos o início); acima disso, ou sem uma das datas, o botão fica desligado com o motivo;<br>• o valor calculado vale para o filtro em que foi pedido; uma venda, edição ou cancelamento no período depois do cálculo o mantém na tela com o botão "Recalcular", sem reler as vendas sozinho;<br>• sem configuração nova, por empresa ou por plano | Usuário | F14-T04, D-91, §10, DoD-17 |
| D-106 | **Escolhas da F15** (2026-12-30, liberação da fase: "pode começar a fase 15 pela T01, com as recomendações"):<br>• **aparência (T03):** as 6 janelas da F8 que ficaram sem fundo e sem painel ganham os dois, e as abas de Equipe e Admin passam ao padrão do kit; o resto fica igual;<br>• **escopo do kit (T03):** janelas, campos, abas e carregamento. Botões, indicadores e buscas ficam como estão;<br>• **base visual (T03):** capturas novas antes da tarefa, para separar o efeito da F14 do da F15;<br>• **suíte de contrato (T01):** só para as portas que rodam nos dois bancos;<br>• **backup parcial (T02):** o incremental e o de uma empresa nunca valem como `--backup-antes`; antes de escrever na produção, o backup continua sendo o completo;<br>• os achados do mapeamento da F15 entram na tarefa que mexe nos mesmos arquivos (AF-54 na T03 e AF-55 na T02) | Usuário (recomendação da IA aceita) | F15, D-85, DoD-29 |
| D-107 | **Encaixes que nascem com a expansão** (AF-76, AF-78):<br>• os registros de canais de venda, de relatórios e de tipos de movimento guardam o ponto de encaixe e o contrato, e nenhum caso de uso os lê hoje. A expansão que precisar deles os liga (E-08, E-14, E-10 e E-13);<br>• um tipo novo de promoção ou de movimento entra no registro, no esquema, nas regras e nos textos, as regras antes do app. Uma versão do app que não conhece o tipo de uma promoção não a aplica, mostra isso no card e mantém o valor gravado;<br>• o slot `vendas.pdv.*` não existe. Ele nasce, numa tarefa própria, com a primeira expansão que o usar (E-01, E-04, E-05 ou E-21);<br>• o "adapter" da foto (D-21) é a porta do repositório de produtos (`lerFoto` e a gravação da foto). As telas só recebem um endereço de imagem, então a troca para o Storage fica no `infra` do catálogo. Completa a D-21 e a D-73 | IA (técnica) | §4.8, F15-T05.g |
| D-108 | **Quais operações têm evento tipado** (AF-76). Venda (registrar, editar e cancelar) e estoque (ajustar, definir, repor, transferir e excluir depósito com saldo) têm evento declarado, com o formato dos dados e o resumo da auditoria, e avisam os assinantes depois de gravar. As demais gravam na `Auditoria` o nome do evento (empresa, loja, membro, convite, plano e acesso do admin) ou só `entidade` e `acao` (cadastros). Uma expansão que precise reagir a uma delas declara o evento no módulo dono. Completa a D-69 | IA (técnica) | §4.4, §4.8, F15-T05.g |
| D-109 | **`Sistema/app.manutencao` fica reservado** (AF-78). O campo existe no esquema e nas regras, e o app não o lê: para tirar uma versão de uso, vale a `versaoMinimaApp`, e para parar uma empresa, a situação dela. Mostrar um aviso de manutenção seria uma função nova, com tarefa própria | IA (técnica) | §5.2, F15-T05.g |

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
| Baixa | Validações, moeda, rótulos, acessibilidade e lote acima de 500; preço riscado quando a regra é mais cara; PNG grande no Safari; formato e classificação dos logs de auditoria | F2-T01, F3-T03, F3-T04, M013, F5-T02, F7-T06, F7-T10, F9-T06 e F9-T07 |

### 2.3 Suposições

O usuário validou as suposições em 2026-12-07 ("o resto ok"), com uma exceção: a S-07 virou a D-36. A S-11 foi confirmada em 2026-12-08 (D-67). A S-12 deixou de afetar permissões (D-46). A S-13 foi rejeitada em 2026-12-08: o titular da Crodiloja é `mar…` (D-70). A S-04 foi revista em 2026-12-08 (D-75), por um fato novo: desde o R-0003, a produção aplica promoções. Você confirmou a revisão no mesmo dia (§2.4).

| ID | Suposição | Situação | O que muda se estiver errada |
|---|---|---|---|
| S-01 | Ninguém precisa excluir dados definitivamente pelo app; tudo é exclusão lógica. Conferido: o código não usa `deleteDoc` nem `batch.delete` | Confirmada; aplicada nas regras (R-0006) | As regras precisariam de exceções para `delete` |
| S-02 | O sistema não guarda dados pessoais de clientes, só os da equipe | Confirmada (pode mudar com a Q-21) | Seria preciso tratar a LGPD (anonimização e retenção) |
| S-03 | Ao trocar a origem numa edição, os preços dos itens continuam os mesmos. Um botão manual, "Reaplicar preços da nova origem", recalcula se você quiser | Confirmada | Os preços passariam a mudar sozinhos com a origem |
| S-04 | Vendas anteriores à v2 são editadas em **modo legado**:<br>• sem promoções, porque a versão que estava em produção não aplicava promoções;<br>• taxa e desconto da forma de pagamento: os gravados na venda, ou a configuração de quando a migração rodar, se a forma mudar;<br>• comissão pela versão 1 da regra | Confirmada. **Revista pela D-75 e confirmada por você em 2026-12-08:** antes do R-0003 os descontos eram fixos no código; depois, vieram das promoções configuradas. Em toda venda legada, os descontos gravados são mantidos como estavam, sem recálculo (M012) | Seria preciso reconstruir o contexto antigo |
| S-05 | Para datas anteriores ao início do histórico de versões, o "preço da época" é a versão 1, gravada na migração. Quando os `historicoLogs` permitirem, a versão 1 é reconstruída a partir deles | Confirmada | Idem |
| S-06 | `ativo: null` quer dizer ativo, como o app já trata hoje | Confirmada | A migração mudaria o status de 11 produtos |
| S-07 | Nas 97 vendas antigas sem depósito, editar ou cancelar mexe no depósito padrão, com aviso na tela | **Substituída pela D-36** | — |
| S-08 | Os tablets têm internet pelo menos no começo do dia, para login e sincronização. Na feira, a venda precisa funcionar sem rede, mas edição e cancelamento podem exigir conexão | Confirmada | Edição e cancelamento teriam de funcionar offline |
| S-09 | Cada loja tem um só depósito padrão por vez. Origens sem depósito vinculado usam o padrão, como hoje | Confirmada | O modelo de depósito mudaria |
| S-10 | As promoções continuam sem vigência, prioridade ou exclusividade. A única novidade é a ordem da cascata (D-31) | Confirmada | Seriam necessários campos novos em `Promocoes` |
| S-11 | Todas as lojas ficam no Brasil e usam reais, português e o horário de Brasília. Mesmo assim, fuso e moeda ficam gravados no perfil de cada loja | Confirmada (D-67) | Formatação, datas e relatórios teriam de variar por loja |
| S-12 | Nas vendas antigas, `criadoPor` (o e-mail de quem registrou) identifica o vendedor. A migração o converte em `vendedorUid`, usado na regra "o vendedor edita as próprias vendas". Hoje são 73 vendas da `mar…`, 42 da `cro…` e 3 da `eri…` | Não afeta mais permissões, porque o vendedor edita qualquer venda (D-46). Serve só para histórico e relatórios | — |
| S-13 | O titular da empresa Crodiloja (D-57) é a sua conta (`eri…`), que também é admin da plataforma. `mar…` e `cro…` são gerentes da empresa (Q-24) | **Rejeitada:** o titular é `mar…`, e `eri…` não é membro de nenhuma empresa (D-70) | — |

### 2.4 Perguntas respondidas

Respostas do usuário em 2026-12-07 (primeira rodada) e 2026-12-08 (da segunda à quarta rodada e a resposta à revisão final). As citações são literais.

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
| Q-29 | Catálogo da empresa | "q29 ok" | D-58 confirmada |
| Q-30 | Limites da assinatura | "q30 ok" | D-59 confirmada. Os níveis, limites e preços ficam para a F8-T12 |
| Q-31 | Expansões E-27 a E-30 | "q31 sim" | §2.6 e D-65 |
| S-13 | Titular da Crodiloja | "s13 não, é a mar... eu não sou proprietário de nada, só admin do sistema todo, não tenho ligação com nenhuma conta" | D-70 |
| S-04 | Descontos das vendas legadas | "é só que antes as promoções eram hardcodadas, não tinha o negocio de configurar as promoções antes. mas mantém os descontos que ele tava dando antes quando fizer a migração." | D-75 confirmada; M012 |
| — | Início da F0 | "No mais, se estiver pronto, pode iniciar com a fase 0" | F0 em andamento (R-0012) |
| Q-32 | Teto de estoque por lote (AF-02) | "todas as perguntas podem seguir o recomendado. nao execute nada, só registre as decisoes" (2026-12-21): opção (a), e a (b) se a medição não comportar | D-88 |
| Q-33 | Reativar loja encerrada (AF-14) | Mesma resposta: opção (a) | D-89 |
| Q-34 | Convite para quem não tem conta (AF-19) | Mesma resposta: (a) agora, e (b) com o *Enforce* do App Check | D-90 |
| Q-35 | Lucro do período para quem vê custo (AF-30) | Mesma resposta: opção (b) | D-91 |
| Q-36 | Entradas apagadas do REGISTRO (AF-39) | Mesma resposta: opção (a) | D-92 |
| Q-37 | Transferência da titularidade (AF-16) | Mesma resposta: opção (a) | D-93 |
| Q-38 | Equipe vista pelo gerente de loja (AF-24) | Mesma resposta: opção (a) | D-94 |

### 2.5 Perguntas em aberto

- **Q-39 · Cor dos três botões principais no tema claro** (AF-58, DoD-20). "Entrar no Sistema", a barra do carrinho no celular e "Finalizar" têm texto branco sobre um degradê azul-claro. O contraste vai de 2,1:1 a 4,1:1, e a WCAG AA pede 4,5:1. O axe não avalia texto sobre degradê, e a D-106 mantém os botões como estão; por isso a F15-T03.d não mexeu neles.
  - (a) Trocar o degradê pelos tokens da cor primária (`--primary` e `--primary-hover`): no tema claro, os três ficam no azul mais escuro que os outros botões já usam (5,9:1 ou mais). No escuro, o degradê é o mesmo de hoje, e só o texto branco da barra e do "Finalizar" passa a escuro. **Recomendada.**
  - (b) Manter como está e registrar a exceção na DoD-20.
- **Q-40 · Quem lê o estoque de outra loja da mesma empresa** (AF-71, D-25, D-56, D-58). O estoque é da empresa (D-58), e hoje qualquer membro lê os depósitos, os saldos e os movimentos de todas as lojas dela. Pela D-25 e pela D-56, cada membro só acessa as lojas em que tem papel. Sem efeito enquanto a Crodiloja tiver uma loja só.
  - (a) O gerente de loja e o vendedor leem só o estoque dos depósitos das suas lojas; o titular e o gerente da empresa leem tudo, como na equipe (D-94). É feito numa tarefa própria, antes da segunda loja. **Recomendada.**
  - (b) Todo membro continua lendo o estoque da empresa inteira, o que fica registrado como decisão.
- **Q-41 · Textos dos Termos de Uso e da Política de Privacidade** (AF-78, D-49, F8-T13). O app pede o aceite de textos provisórios, de uma frase cada. Os textos finais são seus. Quando existirem, a versão do documento sobe, e cada conta aceita de novo.

As Q-29 a Q-31 e a S-13 foram respondidas em 2026-12-08. As Q-32 a Q-38, abertas pela auditoria de conformidade (R-0183), foram respondidas em 2026-12-21: todas seguem a recomendação da IA (D-88 a D-94, R-0184). Veja o §2.4.

Ficaram para depois, por decisão do usuário:
- os níveis de assinatura, com limites, recursos e preços (Q-30 a), até a F8-T12 (§8);
- o nome do sistema (Q-25, D-66);
- o redesenho do layout (Q-26, D-66).

### 2.6 Expansões futuras

**Preparar** quer dizer deixar o ponto de encaixe pronto (um campo, um tipo, uma coleção reservada, uma porta ou um registro), com um teste que o usa, sem construir a função (AGENTS.md, regra 14). Assim, a expansão vira um acréscimo, e não uma reescrita. O §4.8 explica como cada tipo de expansão entra.

**Decisão do usuário (Q-28, 2026-12-08):** preparar todas, de E-01 a E-24, inclusive lote e validade com o aviso de validade pronto para ser ligado (E-13) e o financeiro (E-15). As E-25 e E-26 vieram de pedidos feitos na mesma resposta. As E-27 a E-30 foram propostas pela IA e aprovadas pelo usuário (Q-31).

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
| E-19 | Papéis personalizados, como "caixa" ou "estoquista" | Permissões por ação com escopo (D-47, D-57), resolvidas no membro (D-71): um papel personalizado é só outro conjunto de grupos, sem leitura a mais nas regras; `Papeis` reservada na empresa | F2-T11, F6-T06 | Preparar (decidido) |
| E-20 | Notificações (e-mail, WhatsApp, push) e integrações (API, webhooks) | Eventos de domínio no outbox da `Auditoria` (D-69); registro de assinantes; porta `Notificador` | F3-T10 | Preparar (decidido) |
| E-21 | Impressora de cupom, leitor de código de barras e balança | Porta `Periferico`; código de barras por variante (D-51); quantidade em gramas para a balança (E-12) | F6-T09 | Preparar (decidido) |
| E-22 | Aplicativo instalado (Android e iOS) | PWA (F9-T04); casos de uso sem APIs do navegador; armazenamento local atrás de uma porta | F3-T09, F9-T04 | Preparar (decidido) |
| E-23 | Outros idiomas e moedas | Catálogo de textos (`t()`), formatação pela localidade da loja e moeda gravada na loja (D-67) | F4-T07 | Preparar (decidido) |
| E-24 | Verificação em duas etapas para admin, titular e gerentes | Cada ação pode exigir segundo fator (`exigeSegundoFator` na tabela de ações), aplicado quando o Identity Platform for ligado. Exige Blaze | F2-T11 | Preparar (decidido) |
| E-25 | **Edições de origens** (eventos): datas, custo da mesa, outros custos e quanto a edição rendeu | D-60: `Edicoes` reservada na loja, `edicaoId` na venda, `porEdicao` no resumo, custos como `Lancamentos` com `edicaoId` e índice por edição. As vendas antigas podem ser atribuídas depois, por origem e período | F6-T01, F6-T09 | Preparar (pedido do usuário) |
| E-26 | **Níveis de assinatura com limites** (produtos, vendas e outros) | D-59: `Planos`, assinatura na empresa, contadores de `Uso` e limites aplicados pelas regras. O mecanismo é construído agora, porque os contadores precisam existir desde o primeiro dado; os níveis e valores vêm depois (Q-30) | F2-T12, F6-T10, F8-T12 | Mecanismo construído (pedido do usuário) |
| E-27 | Estoque mínimo e aviso de reposição | `estoqueMinimo` opcional por variante e depósito, e uma fonte de alerta pelo mesmo mecanismo da validade | F6-T09 | Preparar (decidido, Q-31) |
| E-28 | Importar e exportar planilhas (produtos, estoque e vendas) | Casos de uso em lote, com o mesmo schema de validação e relatório de erro por linha; exportação pelo catálogo de coleções | F8-T10 | Preparar (decidido, Q-31) |
| E-29 | Inventário pelo app: contagem por depósito, com conferência | Movimento `INVENTARIO` (já existe); `Inventarios` reservada na empresa | F6-T09 | Preparar (decidido, Q-31) |
| E-30 | Pedidos de LGPD dos clientes: acesso, correção e exclusão | Dados pessoais só em `Clientes`; a venda guarda só o `clienteId`; a anonimização mexe só no documento do cliente, sem tocar nas vendas | F6-T01 | Preparar (decidido, Q-31) |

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
  - **Incremental a partir da F6** (D-78; construído na F15-T02.a): depois de um backup completo, cada backup lê só o que mudou desde o anterior (`atualizadoEm`, ou `em` nas coleções só de inclusão) e confere a contagem de cada coleção com `count()`. Um backup completo, com dezenas de milhares de documentos, gastaria boa parte da cota diária do Spark. Antes de escrever na produção, só o completo vale (D-106).
  - Os scripts `audit:*` rodam sobre o backup local, sem ler a produção (D-78).
  - Depois da F6, percorre as coleções globais e `Empresas/*`, guiado pelas coleções declaradas pelos módulos (§4.8), e também pode rodar para uma empresa só (`--empresa`). A mesma rotina serve à exportação de uma empresa ou loja (F8-T10).
- **Quando fazer backup:**
  - antes de qualquer escrita em produção (obrigatório);
  - antes de cada release;
  - semanalmente, durante a refatoração. A IA faz quando estiver trabalhando no projeto. Agendar uma tarefa no Windows é opcional (F9-T08).
- **Restauração:** `scripts/ops/restaurar.mjs`.
  - Restauração seletiva, por coleção ou por IDs, a partir de um backup ou de um arquivo de desfazer gerado pela migração.
  - É ensaiada no emulador (DoD-05) e só roda em produção com confirmação.
  - Simula por padrão e só grava com `--confirmar <código>`, em lotes atômicos com pré-condição em cada documento. Nunca apaga (R-0017).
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
| `publico/` | A API pública, com uma pasta por camada: `dominio/`, `aplicacao/`, `ui/` e `infra/`. Outro módulo importa só daqui, e só a camada que pode usar (§4.3); a `infra/` é só para `app/` e `scripts/` | Arquivos internos das camadas |
| `modulo.dados.ts`, `modulo.ui.ts`, `modulo.esquemas.ts` e `regras.rules` | A definição do módulo (`ModuloDef`, §4.8). Dados: coleções, eventos, ações, recurso do plano e inicializadores, sem React, carregável no Node pelos scripts. Interface: seções, abas e slots. Os esquemas Zod e o trecho das regras ficam em arquivos próprios. Só `app/` e `scripts/` os importam (D-72). As migrações ficam em `scripts/migrations`, e os textos, em `plataforma/i18n/textos` | — |

### 4.2 Estrutura de pastas

```
src/
  app/
    main.tsx  App.tsx  router.tsx
    modulos.ts     lista dos módulos ativos; cada um traz rotas, menus, ações, recursos e extensões (§4.8)
    composicao.ts  raízes de composição (D-72): a do app (Firebase, Auth e registros imutáveis) e a da sessão,
                   criada ao entrar em /e/:e/l/:l e descartada ao sair (repositórios, casos de uso, stores, listeners)
    providers/     Tema e Conexao. A conta é a porta Autenticacao, com o observarConta no App.tsx (D-103); os textos
                   (t()), os avisos (toast) e a confirmação (confirmDialog) são funções da plataforma, sem provider
    gates/         EmpresaLojaGate, TermosGate, VersionGate, ErrorBoundary (sem conta, o App.tsx mostra o login; o PermissaoGate e o RecursoGate ficam na
                   plataforma/ui, para as telas dos módulos, F14-T02.d). A escolha da empresa e da loja é a
                   TelaDeEscolha do EmpresaLojaGate, na rota /escolher (o SeletorEmpresaLoja, D-103)
    layout/        AppShell, Navbar, SeletorOrigem, BannersDoShell (a faixa de avisos, com os alertas das fontes
                   montadas: a CentralDeAvisos da D-61, D-103) e useCorDaLoja (a cor da loja, D-53)
  plataforma/
    dominio/       dinheiro (Centavos, Bp, Ajuste), quantidade (unidade e casas, E-12), datas, texto (busca
                   sem acento), ordenacao (collator pt-BR), ids, Result, erros de domínio, EventoDeDominio
    acesso/        ações com escopo, papéis e pode(acao, contexto) (D-47, D-57); fonte das funções das regras
    assinatura/    recursos e limites do plano: temRecurso(), verificarLimite() (D-59)
    aplicacao/     portas comuns (D-72): UnidadeDeTrabalho (criar, atualizarParcial, incrementar, exigirVersao e
                   emTransacao), Relogio, GeradorDeId, ArmazenamentoLocal e ContadorDeUso; contexto da sessão
    tenancy/       caminhos.ts, o ÚNICO construtor de caminhos: monta texto, sem Firebase, e só a infra o importa
    eventos/       base e registro dos eventos de domínio; cada módulo define os seus. A gravação na Auditoria,
                   no mesmo lote, é do adaptador da infra (D-69, D-72)
    alertas/       tipo Alerta, porta FonteDeAlerta e registro de fontes, vazio no início (D-61)
    registros/     criarRegistro<T>() e ModuloDef, a base de todos os pontos de extensão (§4.8)
    infra/         firebase/ (client e errors), auth/, adaptadores da UnidadeDeTrabalho (Firestore e memória), RepositorioBase
                   (metadados, exclusão lógica, versão, schemaVersao e auditoria), sync/ e armazenamento
                   local (chaves por conta, empresa e loja)
    i18n/          t() e catálogo pt-BR. A formatação pela localidade da loja (D-67) saiu na F14-T06 sem ter sido
                   usada (D-103) e volta como decisão própria, quando for pedida
    ui/            componentes base (Field, Modal, BottomSheet, Lightbox, Tabs, SegmentedControl,
                   ToggleSwitch, CurrencyInput, PercentInput, SearchInput, KpiCard, AvisoDeFalha,
                   MultiSelect, AdjustmentField, Spinner, Toast, ConfirmDialog), hooks genéricos
                   (useMediaQuery, useEscapeKey, useAsyncAction, useOnline),
                   tokens.css, base.css e temas (D-53); sessao/: a store da sessão, os hooks e o PermissaoGate e o
                   RecursoGate (F14-T02.d)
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
    <modulo>/      dominio/  aplicacao/  infra/  ui/  publico/  modulo.dados.ts  modulo.ui.ts  regras.rules (§4.1, §5.5)
scripts/
  ops/         backup-prod (inteiro ou por empresa), restaurar, contas (somente leitura), cota
  admin/       empresas e lojas (criar, suspender), membros, planos e plataforma (claim); exigem --confirmar
  migrations/  executor + M001…M016 + reverter-corte.ts; os mappers v1 ficam só aqui
  modelo/      executor dos scripts em TypeScript, caminhos v2 e validação dos documentos
  build/, deploy/, emu/ e qualidade/   versão do build, publicação com travas, emulador e as conferências do verify
  seed/        backup → emulador e homologação (anonimizado), com uma segunda empresa fictícia de duas lojas
  audit/       schema, invariantes, isolamento, contadores de uso, resumos e estoque
  rules/       monta o firestore.rules: estrutura gerada dos schemas, permissões geradas das ações e trechos dos módulos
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
| `dominio` | o próprio `dominio`; `plataforma/{dominio,registros}`; `publico/dominio` dos módulos de que depende | React, Firebase, `aplicacao`, `infra`, `ui` |
| `aplicacao` | o próprio `dominio`; `plataforma/{dominio,aplicacao,acesso,assinatura,eventos,alertas,registros}`; `publico/{dominio,aplicacao}` dos módulos de que depende | React, Firebase, `infra`, `ui`, APIs do navegador |
| `infra` | a própria `aplicacao` e o próprio `dominio`; `plataforma/{dominio,aplicacao,infra,tenancy}`; Firebase | `ui`; outros módulos |
| `ui` | a própria `aplicacao` e o próprio `dominio`; `plataforma/{dominio,aplicacao,ui,i18n,acesso,assinatura}`; `publico/{dominio,aplicacao,ui}` dos módulos de que depende; React | Firebase; qualquer `infra`; `plataforma/tenancy` |

**Entre módulos**
- Um módulo só importa outro pelo `publico/` dele, e só a camada que pode usar: `X/<camada>` importa `Y/publico/<mesma camada ou inferior>` quando X depende de Y. Importar um arquivo interno de outro módulo é erro. O `modulo.dados.ts` e o `modulo.ui.ts` só são importados por `app/` e `scripts/`.
- As dependências formam um grafo sem ciclos, com direção fixa:

| Módulo | Pode depender de |
|---|---|
| `catalogo`, `pagamentos`, `equipe`, `empresa` | nenhum outro módulo |
| `estoque` | `catalogo` |
| `origens` | `estoque` (só o id e o nome do depósito) |
| `promocoes` | `catalogo`, `origens` (o escopo da promoção cita origens) |
| `precificacao` | `catalogo`, `origens` |
| `vendas` | `catalogo`, `estoque`, `precificacao`, `promocoes`, `pagamentos`, `origens` |
| `relatorios` | `vendas`, `catalogo`, `estoque`, `origens` |
| `admin` | `empresa`, `equipe` |
| módulos futuros | os que já existem |

- **Os módulos antigos nunca dependem dos novos.** Um módulo novo (clientes, caixa, fiscal…) se encaixa pelos registros e eventos dos antigos (§4.8), sem que eles precisem importá-lo. É isso que evita o puxadinho.

**Plataforma e app**
- `plataforma/` não importa nada de `modulos/` nem de `app/`. Ela conhece os módulos só pelos registros, em tempo de execução.
- A plataforma tem as mesmas camadas dos módulos (D-72): `dominio` (dinheiro, quantidade, datas, ids, `Result`, erros e a base dos eventos); regras e mecanismos puros (`acesso`, `assinatura`, `alertas` e `registros`); `aplicacao` (portas comuns e contexto da sessão); `infra` (adaptadores, Firebase e `tenancy/caminhos.ts`); e interface (`ui` e `i18n`).
- `app/` pode importar tudo: é a raiz de composição.

**Regra do isolamento (D-25, D-56)**
- Só `plataforma/tenancy/caminhos.ts` monta caminhos do Firestore, e só para coleções declaradas por algum módulo (§4.8).
- O script `check:caminhos`, que roda no `verify`, falha se encontrar `collection(`, `doc(` ou `collectionGroup(` fora de `plataforma/infra`, um caminho montado fora de `caminhos.ts` ou um nome de coleção escrito fora da declaração do módulo. Até a F5-T08, o código antigo fica numa lista de exceções que só diminui.
- `collectionGroup` só é permitido em `Membros`.

### 4.4 Padrões de projeto

| Padrão | Onde | Por quê |
|---|---|---|
| Monólito modular | `modulos/` | Contextos de negócio separados num único app, sem o custo de vários serviços. Um módulo pode virar serviço depois, porque já fala por portas |
| Portas e adaptadores (hexagonal) | `aplicacao/` (portas) e `infra/` (adaptadores) | Casos de uso sem Firebase: testados em memória e prontos para rodar no servidor (D-50) |
| Raízes de composição | `app/composicao.ts` | A do app monta Firebase, Auth e os registros, imutáveis. A da sessão monta repositórios, casos de uso, stores e listeners de uma empresa e loja e é descartada na troca, sem deixar dados de uma loja em outra (D-72) |
| Registro (plugin) e Strategy | `plataforma/registros` e os registros dos módulos (§4.8) | Tipos novos (promoção, pagamento, produto, movimento, status) entram registrando uma estratégia, sem `if` espalhado; o valor novo também entra no esquema, nas regras e nos textos (D-107) |
| Pipeline | etapas da cascata, em `modulos/vendas/dominio/checkout` | Cada desconto é uma etapa pura. Uma etapa nova entra numa posição declarada, numa versão nova do motor |
| Chain of Responsibility | cadeia de preço, em `modulos/precificacao` | Preço unitário: produto → coleção → categoria → tabela. Um elo novo (preço por loja ou por cliente) entra sem mexer nos outros |
| Repository e Factory | `infra/` de cada módulo, sobre `plataforma/infra/RepositorioBase` | Metadados, exclusão lógica, versão e auditoria num lugar só (hoje o bloco de auditoria aparece 33×) |
| Mapper / Anti-Corruption Layer, com upcasters | `infra/mappers` de cada módulo | O formato gravado não vaza. Documentos de versões antigas são lidos e convertidos para a atual (D-64) |
| Unit of Work | porta em `plataforma/aplicacao`, adaptadores em `plataforma/infra` | Cada operação é um lote ou uma transação atômica, mesmo quando vários módulos contribuem: venda, estoque, resumo, uso e auditoria. O caso de uso declara intenções (criar, atualizar, incrementar, exigir versão), sem conhecer o Firestore |
| Eventos de domínio com outbox | `plataforma/eventos` → `Auditoria` | Toda operação grava na `Auditoria`, no mesmo lote, o que aconteceu; venda e estoque, com evento tipado (D-108). Notificações, integrações e nota fiscal leem dali depois, sem mudar quem gerou o evento (D-69) |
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
| Erros como valores | `plataforma/dominio` e a infra de cada módulo | Falha esperada volta como `Result<T, ErroApp>`, com `codigo` (`modulo.motivo`), `detalhes` e `causa`; exceção só para bug. A infra traduz os códigos do Firebase: `permission-denied` → `acesso.negado`; `aborted` e `failed-precondition` → `concorrencia.conflito`; `unavailable` → `rede.indisponivel`; `resource-exhausted` → `cota.esgotada`. A tela mostra `t(codigo)`, e o ErrorBoundary trata só o inesperado e grava em `ErrosApp` (D-72) |

**Convenções de código** (D-72)
- O caso de uso `registrarVenda.ts` exporta `criarRegistrarVenda(deps)`. A porta é `RepositorioVendas`, e os adaptadores, `RepositorioVendasFirestore` e `RepositorioVendasEmMemoria`.
- Atalhos de importação `@app`, `@plataforma` e `@modulos`. O `tsconfig` liga `strict`, `noUncheckedIndexedAccess` e `exactOptionalPropertyTypes` desde a F0-T09.
- Os schemas Zod ficam em arquivos sem Firebase, para servirem ao app, às regras e aos scripts.
- Cada dono de registro exporta um kit de teste de contrato, que toda entrada usa.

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
| Scripts | Node 24 e firebase-admin com a credencial do dono vinda do firebase-tools, mantida só em memória (sem chave de conta de serviço). Os que usam código de `src/` são TypeScript, rodados com `tsx` |

As versões exatas são as estáveis no momento da instalação e ficam anotadas no REGISTRO.

### 4.6 Fluxos críticos

**Entrar e escolher a empresa e a loja**

1. Login no Auth.
2. O app consulta as participações da conta: `collectionGroup('Membros').where('uid', '==', uid)`. Cada documento é de uma empresa e diz o papel na empresa e as lojas da conta. As regras só devolvem os documentos da própria conta. O admin da plataforma também vê a lista de empresas.
3. Com uma loja só, entra direto. Com mais de uma, na mesma empresa ou em empresas diferentes, mostra a escolha e lembra a última (`Usuarios/{uid}.ultimoContexto`). O botão "Trocar de loja" da barra volta à escolha (F15-T05.d).
4. A empresa e a loja ficam na URL (`/e/{empresaId}/l/{lojaId}/pdv`). O `EmpresaLojaGate` confere a participação, a situação da empresa e da loja e os recursos do plano. Se faltar algo, mostra "sem acesso", "empresa suspensa" ou "recurso fora do plano". Com a loja aberta, a sessão continua acompanhando o membro (F12-T04) e a situação da empresa e da loja (F15-T05.d).
5. Se a conta que entrou for diferente da anterior neste aparelho, o cache local do Firestore e os rascunhos são apagados antes de carregar qualquer dado. Apagar o cache também apagaria as vendas ainda não enviadas: por isso, a saída e a troca de conta só acontecem sem envios pendentes (`waitForPendingWrites`), e sem rede o app bloqueia a troca com um aviso. Só então encerra o Firestore e limpa o cache (F4-T06).

**Registrar venda (funciona offline)**

1. O carrinho ganha um `vendaId`, gerado no aparelho, assim que recebe o primeiro item. O id fica no rascunho persistido, separado por conta, empresa e loja.
2. `calcularCheckout` (domínio de vendas) produz os itens, os ajustes, os totais, as comissões, o `contextoPreco` e o `estoqueAplicado`, com o lote quando a variante controla lote (D-61).
3. `registrarVenda` abre uma `UnidadeDeTrabalho` e monta **um único `writeBatch`, sem nenhuma leitura** (D-43):
   - cria `Empresas/{empresaId}/Lojas/{lojaId}/Vendas/{vendaId}`;
   - incrementa `Empresas/{empresaId}/Estoques/{depositoId}`, um campo por variante e, se houver, por lote (D-51, D-61);
   - incrementa `…/Lojas/{lojaId}/Resumos/{AAAA-MM-DD}`, o resumo do dia no fuso da loja (D-68);
   - incrementa `Empresas/{empresaId}/Uso/{AAAA-MM}.vendas` (D-59);
   - cria `Empresas/{empresaId}/Auditoria/Venda-{vendaId}-1`, com o evento `VendaRegistrada` e o `estoqueDelta` (D-69).

   O incremento do estoque vem do módulo de estoque, que a venda chama diretamente, porque depende dele (§4.3); o do uso do mês vem da porta `ContadorDeUso`, ligada pelo `app/`. O resumo do dia vem de um **contribuidor do lote de venda** registrado pelo módulo de relatórios, que fica acima de vendas (§4.8, D-73). Um módulo futuro, como o caixa (E-05), entra do mesmo jeito. Um contribuidor não lê nada: só declara criações e incrementos na `UnidadeDeTrabalho`.
4. O commit é aplicado no cache local na hora. A tela mostra **"Venda registrada"**, com o indicador **"pendente"** até a confirmação do servidor.
5. **Duplicidade é impossível:**
   - os ids são determinísticos;
   - as regras só permitem criar `Vendas` e `Auditoria`;
   - um reenvio vira atualização, que as regras negam, e o lote inteiro é rejeitado, inclusive os incrementos.

   Até a virada (F6), as regras de contenção ainda aceitariam um reenvio. Por isso, desde a R2, o rascunho é limpo logo depois do commit local.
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

**Sincronização incremental (F9-T01, F11-T05)**

- **Catálogo e configurações:**
  1. A lista vem do cache persistente, ouvido só no aparelho. O que o próprio aparelho cria, edita ou exclui aparece na hora, também sem rede (F11-T05, AF-06).
  2. No servidor, escuta só `where('atualizadoEm', '>', ultimaSync − margem)`. Essas mudanças chegam ao cache e, por ele, à lista.
  3. Quando esse delta fica em dia com o servidor, confere a contagem com `count()` (1 leitura). Se divergir, relê a coleção inteira, o que também atualiza o cache. Os erros dessa conferência vão para o `ErrosApp`, sem parar a tela.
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
- Quando outra conta entra no aparelho, o cache local do Firestore é apagado antes de carregar dados, e só sem envios pendentes (§4.6).

**Até a F6**
- Os dados continuam na raiz, no formato v1. `caminhos.ts` usa o layout `raiz`, com o contexto fixo `crodiloja` e `principal`. As participações vêm de um adaptador v1 fixo: as 3 contas da equipe, com os papéis da D-70.
- A troca para o layout `empresas` acontece na migração (§6), sem mexer em telas nem em casos de uso.

**O que muda para quem usa a Crodiloja:** nada visível, enquanto ela tiver uma loja só. A escolha de loja só aparece para quem participa de mais de uma.

### 4.8 Extensibilidade: crescer sem puxadinho (D-62 a D-65)

**Objetivo.** Nas palavras do usuário, o código precisa "receber diversos tipos de expansões no futuro sem a necessidade de puxadinhas". Nenhum código é imutável, mas uma expansão não pode obrigar a refazer o que existe. Por isso, toda expansão prevista tem um **ponto de encaixe** (§2.6), e toda expansão imprevista segue uma das receitas abaixo.

**Princípios**
1. **Aberto para extensão, fechado para modificação.** Uma função nova entra registrando-se nos pontos de extensão do que já existe. Se for preciso editar um módulo existente para encaixar outro, falta um ponto de extensão: ele é criado primeiro, numa tarefa própria, e só então a função entra.
2. **Dependências numa direção só** (§4.3): os módulos novos dependem dos antigos, nunca o contrário. Só registra num ponto de extensão quem está acima do dono no grafo, ou o `app/`; o dono chama diretamente o que está abaixo dele (D-73). Esta seção vale para as expansões: durante as fases, as tarefas do plano editam os módulos normalmente.
3. **Os dados evoluem por acréscimo** (D-64): campos novos são opcionais e têm valor padrão; nada é renomeado no lugar; o que sai, sai em duas etapas.
4. **As regras de negócio ficam fora da tela e do banco:** domínio puro e casos de uso por portas, prontos para rodar no servidor (D-50).
5. **Tudo o que muda de um cliente para outro é dado, não código:** plano, recursos, limites, papéis, tema e formas de pagamento. Nunca `if (empresaId === …)`.

**Pontos de extensão (registros)**

Cada registro é um mapa tipado criado por `criarRegistro<T>()` (`plataforma/registros`). Registrar uma chave repetida é erro, e cada registro tem um teste de contrato que toda entrada precisa passar. Os registros são montados uma vez, na raiz de composição do app, e ficam imutáveis; o domínio os recebe por parâmetro, e uma entrada pode exigir um recurso do plano (`requerRecurso`). Uma variação que só o próprio módulo usa pode ser um `Record` exaustivo; ela vira registro quando outro módulo precisar estender (D-73).

| Registro | Dono | O que se registra | Já registrado na v2 | Exemplos futuros |
|---|---|---|---|---|
| Módulos (`ModuloDef`) | `app/modulos.ts` | Em duas partes (D-72). Dados: coleções, eventos, ações, recurso do plano e inicializadores, com os esquemas e o trecho das regras em arquivos próprios. Interface: seções do menu, abas e slots. E as extensões abaixo | Os 11 módulos | Clientes, fiscal, caixa, compras, financeiro |
| Coleções | cada módulo, no manifesto de dados; a plataforma declara as suas | Chave `escopo/Nome`, schema e versão atual. `Configuracoes` é declarada por documento, cada um pelo seu dono (D-73) | Todas as do §5.2. A plataforma declara `Sistema`, `Planos`, `Usuarios`, `ErrosApp`, `Migracoes`, `Empresas`, `Lojas`, `Membros`, `Uso` e `Auditoria`, e guarda a lista das reservadas até o módulo dono nascer | `Clientes`, `Caixas`, `Lancamentos` |
| Tipos de promoção (Strategy) | `promocoes` | Elegibilidade, cálculo, descrição e versão | `lote` e `atingiu`, por valor ou percentual | "Leve 3, pague 2"; desconto progressivo |
| Motores e etapas da cascata (Pipeline) | `vendas` | Etapa pura `id@versão`. Um motor `checkout@N` é uma lista congelada de etapas: registrar uma etapa nunca muda um motor que já existe, e uma etapa desligada devolve ajuste 0 (D-73) | `checkout@1` na F2; as etapas da D-31 e o `checkout@2` na F7-T01 | Desconto de cliente ou de fidelidade (E-01) |
| Elos da cadeia de preço | `precificacao` | Resolvedor de preço unitário, com prioridade | Produto, coleção, categoria e tabela | Preço por loja; preço de atacado ou por cliente |
| Formas de pagamento | `pagamentos` | Id, rótulo, se tem taxa, se aceita parcelas e o provedor | Pix, dinheiro, débito e crédito | Vale-troca (E-06), fiado (E-01), Pix integrado (E-04) |
| Tipos de produto | `catalogo` | Como o item baixa estoque e como aparece no PDV | `simples` | `kit` e `servico` (E-11), `pesavel` (E-12) |
| Políticas de lote | `estoque` | De que lote sai cada unidade | "sem lote" | FEFO, o que vence primeiro sai primeiro (E-13) |
| Tipos de movimento de estoque | `estoque` | Sinal, se exige motivo e que ação o permite | Ajuste, definição, reposição, saída e entrada de transferência, inventário e migração, com as chaves gravadas em `MovimentosEstoque.tipo` (D-107) | Entrada de compra (E-10); perda e vencimento (E-13) |
| Status da venda (máquina de estados) | `vendas` | Estados, transições permitidas e se o estado consome estoque | `ativa` e `cancelada` | Orçamento e pedido (E-07); devolvida (E-06) |
| Canais de venda | `vendas` | Id e regras do canal | `pdv` | Loja virtual e marketplace (E-08) |
| Contribuidores do lote de venda | `vendas` | Função pura que acrescenta criações ou incrementos ao lote da venda, da edição e do cancelamento. Só módulos acima de vendas registram (D-73) | Resumo diário (relatórios). Estoque e uso do mês não são contribuidores: a venda os chama diretamente (§4.6) | Caixa (E-05); histórico do cliente (E-01) |
| Assinantes de eventos | `plataforma/eventos` | Reação a um evento de domínio. No app, só efeito local e repetível, sem gravar nada (o que grava entra como contribuidor do lote); no servidor, no Blaze | Nenhum obrigatório | Notificação (E-20), nota fiscal (E-02), webhook |
| Fontes de alerta | `plataforma/alertas` | `avaliar(contexto) → Alerta[]`, ligada por configuração | Nenhuma ligada | Validade (E-13); estoque mínimo (E-27) |
| Portas para serviços externos | o módulo que usa | Interface, com o adaptador escolhido em `app/composicao.ts`. As portas de serviços que ainda não existem reservam só o nome e o evento que as dispara; os métodos são definidos quando a função for construída | Firestore e Auth | `EmissorFiscal`, `ProvedorPagamento`, `ProvedorCobranca`, `Notificador`, `Periferico` |
| Ações e grupos | cada módulo, no manifesto de dados; o mecanismo e os papéis ficam em `plataforma/acesso` | Ação com escopo (empresa ou loja), agrupada em grupos de permissão; os papéis são predefinições de grupos (D-71) | A matriz do §5.5 | Papéis personalizados (E-19) |
| Recursos e limites | `plataforma/assinatura` | Recurso liga/desliga ou limite numérico, com o contador | Os do plano `interno` | Novos planos e recursos (E-26) |
| Relatórios | `relatorios` | Consulta, permissão e recurso exigido | Os KPIs atuais | Relatórios avançados (E-14); resultado de edição (E-25) |
| Migrações | `scripts/migrations` | `Mnnn`, com simulação, aplicação, verificação e desfazer | M001 a M016 | Qualquer mudança de dados |
| Textos e temas | `plataforma/i18n` e `plataforma/ui` | Catálogo de textos por idioma e opções de tema | pt-BR e os temas básicos (D-53) | Outros idiomas (E-23); o layout novo |
| Slots de interface | o módulo que desenha a tela | Componente que um módulo de cima põe num ponto declarado da tela: `catalogo.produto.card`, `catalogo.produto.formulario` e `vendas.historico.kpis` (D-73). Os do PDV nascem com a primeira expansão que os usar (D-107) | O estoque no card e no formulário do produto (F7-T08); os KPIs dos resumos no histórico (F9-T02) | Cliente e pagamento integrado no PDV (E-01, E-04); caixa (E-05); periféricos (E-21) |
| Participantes da exclusão de depósito | `estoque` | Quem usa o depósito e precisa saber da exclusão: confere antes e desliga o vínculo no mesmo lote | Origens, que tiram o depósito excluído (F11-T07) | Compras (E-10) |
| Inicializadores de empresa e loja | `plataforma` | O que cada módulo cria numa empresa ou loja nova (D-73) | Depósito padrão e configuração de estoque; formas de pagamento | Dados iniciais de módulos novos (F8-T09) |

**Receitas**

- **Módulo novo** (por exemplo, o caixa):
  1. criar `modulos/caixa/`, com as camadas do §4.1;
  2. declarar o `ModuloDef`: seções, abas, ações, recurso do plano, coleções e eventos, com os esquemas e o trecho das regras;
  3. registrar as extensões: contribuidor do lote de venda, slots de interface, inicializadores, assinantes de eventos e fontes de alerta;
  4. acrescentar uma linha em `app/modulos.ts`;
  5. testar: domínio, casos de uso em memória, regras com um membro de outra empresa e de outra loja (AGENTS.md, regra 13) e E2E.

  Nenhum arquivo de outro módulo é editado.
- **Campo novo:** opcional, com padrão no mapper. A `schemaVersao` da coleção sobe, e o upcaster converte os documentos antigos na leitura. As regras passam a aceitar o campo **antes** do app que o grava (expand). Remover ou renomear só depois que todos os aparelhos atualizaram (contract, com `versaoMinimaApp`).
- **Coleção nova:** declarada no `ModuloDef`, com escopo. Ganha os metadados do §5.1, o trecho de regras e os testes de isolamento. Backup, exportação e auditoria passam a incluí-la sozinhos, porque leem o mesmo registro.
- **Tipo novo** (promoção, pagamento, produto, movimento, status, canal): uma entrada no registro correspondente, com o teste de contrato, e o valor novo no esquema, nas regras e nos textos, com as regras antes do app (D-107). Os documentos antigos não mudam.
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
- **teste de extensibilidade** (DoD-27): um módulo de exemplo, que só existe em `tests/extensao/`, registra uma rota, uma ação, um recurso, uma coleção, um contribuidor do lote de venda, um slot de interface, um assinante de evento, uma fonte de alerta e um tipo de promoção, e funciona sem que nenhum arquivo de `modulos/` seja editado;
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
  | Auditoria | `{Entidade}-{id}-{versao}`. Uma operação sem entidade versionada (ajuste, transferência) usa o movimento: `Movimento-{id}-1`. Os logs migrados usam `{Entidade}-{id}-legado-{n}` (M013), sem colidir com as versões novas |
  | ErrosApp | `{uid}-{AAAA-MM-DD}-{hash do erro}`: o mesmo erro, da mesma conta, no mesmo dia, vira um documento só. O aparelho não reenvia o que já enviou |

- **Dinheiro:** inteiro em centavos, sempre com o sufixo `Centavos`. Nunca float.
- **Percentual:** inteiro em pontos-base (1% = 100), com o sufixo `Bp`.
- **Quantidade:** sempre inteira, na menor unidade do item (D-33). Na Crodiloja, unidades. Um produto pesável (E-12) guarda gramas, com `unidade` e `casasDecimais` na variante.
- **Ajuste configurável:** `{ modo: 'percentual', bp } | { modo: 'valor', centavos }`.
- **Tempo:**
  - `criadoEm` e `atualizadoEm` vêm sempre de `serverTimestamp()`. As regras exigem `== request.time`.
  - Vendas e movimentos também guardam `registradaEm`/`registradoEm`, com o relógio do aparelho no momento do fato. Isso é essencial para vendas offline.
  - Datas de calendário (validade, período de edição, chave do resumo) são texto `AAAA-MM-DD`, no fuso da loja.
- **Três tipos de documento** (D-74):
  1. **entidades editáveis** (produtos, regras, promoções, vendas, configurações…): metadados completos, `versao` e auditoria por versão; as versionadas também gravam `Versoes`;
  2. **registros só de criação** (`MovimentosEstoque`, `Auditoria` e `ErrosApp`): autor e horário, e nunca mudam;
  3. **contadores** (`Estoques`, `Resumos` e `Uso`): só incremento, sem `versao` nem auditoria própria. Guardam `atualizadoEm` e `ultimaOperacao`, o id da auditoria da operação que os mudou (por exemplo, `Venda-{vendaId}-1`). O `audit:invariantes` confere os valores, e um script os recalcula.
- **Metadados de toda entidade editável:**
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
  - um documento com versão maior do que o app conhece é aberto só para leitura: salvar é recusado, e a mensagem pede para atualizar o app (F15-T05.g; os planos, F15-T05.h). Os contadores, que só somam, e o aceite dos termos em `Usuarios/{uid}`, que só acrescenta, não passam por essa conferência;
  - toda escrita é parcial (`update`, ou `set` com `merge`), para que um aparelho desatualizado nunca apague um campo que não conhece;
  - enums são abertos: um valor desconhecido aparece como "desconhecido", sem quebrar a tela;
  - `Empresas/{empresaId}.formatoDosDados` guarda o formato geral da empresa, usado pelas migrações grandes. O app só abre uma empresa num formato que conhece. (F6-T01.a, R-0120: o campo tinha o nome `schemaVersao`, que já é o metadado do formato do próprio documento; ganhou nome próprio para nenhum campo ter dois significados.)
- **Campos reservados:** os das expansões (§2.6) já entram com valor neutro (`null`, `[]`, `'pdv'`, `'simples'`), para que documentos novos e migrados tenham sempre o mesmo formato.

### 5.2 Coleções

Os dados de negócio ficam dentro de uma empresa (D-56). O que as lojas compartilham fica na empresa; o que é de um ponto de venda fica na loja (D-58, Q-29). Fora das empresas existem só os documentos globais.

As permissões são por ação (D-47), e o admin da plataforma pode tudo em qualquer empresa (D-57). Nas tabelas, "quem administra" segue a matriz do §5.5.

**Globais**

| Coleção | Campos (além dos metadados) | Quem escreve | Observações |
|---|---|---|---|
| `Sistema/app` | `versaoMinimaApp`, `manutencao: { ativa, mensagem }` (reservado, D-109) | só scripts | Leitura: qualquer conta logada, porque o VersionGate roda antes da escolha da loja (D-44) |
| `Planos/{planoId}` | `nome`, `publico` (aparece para contratar), `limites: { lojas, produtos, depositos, membros, fotos, vendasMes }` (`null` = sem limite), `recursos: { [recurso]: boolean }`, `testeDias`, `ordem` + `Versoes/{n}` | admin | Leitura: qualquer conta logada. A empresa guarda uma cópia resolvida do plano (D-59) |
| `Usuarios/{uid}` | `nome`, `ultimoContexto: { empresaId, lojaId }`, `preferencias`, `aceites: [{ documento, versao, em }]` (termos de uso e privacidade, D-49) | a própria conta, só esses campos | Perfil global. Os papéis ficam em `Membros`; o de admin fica na claim |
| `ErrosApp` | `em`, `uid`, `empresaId`, `lojaId`, `appVersao`, `rota`, `mensagem`, `pilha` (≤ 8 KB), `contexto` | qualquer conta logada (só criação) | Leitura: admin da plataforma. Ajuda a achar erros de execução |
| `Migracoes` | `id`, `empresaId`, `ambiente`, `executadaEm`, `executadaPor`, `status`, contagens, `backup`, `verificacao` | só scripts | Controla quais migrações já rodaram em cada empresa |

**Da empresa (`Empresas/{empresaId}` e `Empresas/{empresaId}/…`)**

| Coleção | Campos (além dos metadados) | Quem escreve (§5.5) | Observações |
|---|---|---|---|
| `Empresas/{empresaId}` | `nome`, `documento` (CNPJ ou CPF, reservado para E-02), `situacao` (`ativa`, `em_teste`, `suspensa` ou `encerrada`), `assinatura: { planoId, planoVersao, limites, recursos, testeAte, desde }`, `titularUid`, `situacaoLojas: { lojaId: 'ativa' \| 'encerrada' }` (cópia da situação de cada loja, lida pelas regras sem leitura extra, D-74), `schemaVersao` | admin. O titular muda só `nome` e, ao criar ou encerrar loja, `situacaoLojas` | Leitura: membros da empresa. A situação vale para todas as lojas, e a `assinatura` é a cópia do plano que as regras leem (D-59) |
| `Membros/{uid}` | `uid`, `nome`, `papelEmpresa` (`titular`, `gerente` ou `null`), `lojas: { lojaId: 'gerente' \| 'vendedor' }`, `permissoes: { empresa: [grupo], lojas: { lojaId: [grupo] } }` (resolvidas dos papéis, D-71), `ativo` | quem administra a equipe; o titular e os gerentes da empresa só pelo titular | Leitura: o próprio membro e quem administra a equipe. Ninguém muda o próprio papel, e a empresa nunca fica sem titular ativo (D-57) |
| `Convites/{id}` | `email`, `papelEmpresa`, `lojas`, `situacao`, `expiraEm` | quem administra a equipe | F8-T11 (D-48) |
| `Uso/atual` | `lojas`, `produtos`, `depositos`, `membros`, `fotos`: contagem de itens ativos | por incremento, no mesmo lote do cadastro | Base dos limites de cadastro (D-59). Leitura: titular e gerentes |
| `Uso/{AAAA-MM}` | `vendas` (registradas no mês) | por incremento, no lote da venda | O limite de vendas só avisa (Q-30) |
| `Configuracoes/alertas` | `validade: { ativo: false, diasAntecedencia }`, e as próximas fontes de alerta (`estoqueMinimo`, E-27) | só na criação da empresa, pelo admin | D-61: pronta para ligar quando o aviso for construído. A escrita pelo gerente entra nas regras junto com a tela do aviso |
| `Categorias`, `Colecoes` | `nome`, `nomeBusca` | gerente da empresa | Fim do `Nome` duplicado |
| `Produtos` | `nome`, `nomeBusca`, `tipo` (`simples`; registro, E-11), `controlaEstoque` (`true`), `precoCentavos`, `categoriaId`, `colecaoId`, `disponivelEm` (`null` = todas as lojas, Q-29), `canais` (`['pdv']`, E-08), `opcoes` (eixos de variação, como Tamanho e Cor; vazio hoje), `variantes: [{ id, atributos, sku, codigoBarras, precoCentavos \| null, unidade ('un'), casasDecimais (0), controlaLote (false), ativo }]`, `componentes` (`[]`, para kits, E-11), `ativo` (bool), `miniatura` (WebP ≤ 8 KB), `temFoto` + `Versoes/{n}` (`vigenteDesde`) | gerente da empresa | Sem custo (D-29) e sem estoque. Todo produto tem pelo menos uma variante; a do produto simples tem o mesmo id do produto, e a tela não mostra variação (D-51) |
| `ProdutosCustos/{produtoId}` | `porVariante: { varianteId: { custoCentavos, historico: [{ desde, custoCentavos }] } }` (o histórico só acrescenta) | gerente da empresa | **Leitura: só quem vê custo** (D-29). O histórico dá o custo vigente na data de cada venda |
| `FotosProdutos/{produtoId}` | `dataUrl` (WebP 600 px, ≤ 300 KB), `bytes`, `largura`, `altura` | gerente da empresa | Lida sob demanda (D-21) |
| `Promocoes` | `nome`, `ativo`, `tipo` (registro de tipos; hoje `quantidade`, F6-T01.b, R-0122), `tipoAlvo`, `alvoIds[]`, `quantidadeMinima`, `modoAplicacao` (lote ou atingiu), `desconto` (Ajuste), `escopo: { lojaIds, origemIds }` (`null` = todas), `ordem` + `Versoes/{n}` | gerente da empresa | Fim do sentinela `['todas']` |
| `Depositos` | `nome`, `descricao`, `lojaIds[]` | gerente da empresa | O depósito padrão de cada loja fica na configuração da loja |
| `Estoques/{depositoId}` | `porVariante: { varianteId: inteiro }` (D-33), `porLote: { varianteId: { loteId: inteiro } }` (só variantes com lote, D-61), `lojaIds[]` (cópia do depósito, lida pelas regras) | quem tem permissão de estoque numa loja do depósito, só por incremento. "Definir" roda em transação | Um documento por depósito (D-43). Variante ausente vale 0. O total é a soma dos depósitos |
| `MovimentosEstoque` | `produtoId`, `varianteId`, `depositoId`, `loteId`, `lojaId`, `delta` (≠ 0), `tipo` (registro), `motivo`, `refId`, `uid`, `em`, `registradoEm` | idem (só criação) | Movimentos fora de venda: AJUSTE, DEFINICAO, REPOSICAO, TRANSFERENCIA_SAIDA, TRANSFERENCIA_ENTRADA, INVENTARIO e MIGRACAO. O efeito das vendas fica na própria venda e na auditoria dela |
| `Lotes` | `produtoId`, `varianteId`, `codigo`, `validade` (`AAAA-MM-DD` ou `null`), `fabricacao`, `fornecedorId` (`null`), `custoUnitarioCentavos` (`null`) | gerente da empresa | Reservada até o recurso ser ligado (D-61) |
| `Auditoria` | `entidade`, `entidadeId`, `lojaId` (`null` para dados da empresa), `acao`, `evento` (tipo do evento de domínio, D-69), `versao`, `uid`, `em`, `appVersao`, `origem` (app, script ou migracao), `resumo`, `alteracoes` (≤ 20 KB), `estoqueDelta` (nas vendas) | todos (só criação) | Leitura: titular e gerente da empresa (tudo); gerente da loja (só a loja). É o outbox dos eventos. Na criação, não copia o documento criado: guarda o `resumo` e, na venda, o `estoqueDelta`. Na edição, guarda só os campos alterados, com o antes e o depois |
| Reservadas | `Clientes` (E-01), `Fornecedores` (E-10), `Lancamentos` (E-15 e E-25), `Papeis` (E-19), `Inventarios` (E-29) | — | Declaradas, com regras que negam tudo até o recurso existir. `Clientes` traz a LGPD (S-02, E-30) |

**Da loja (`Empresas/{empresaId}/Lojas/{lojaId}` e abaixo)**

| Coleção | Campos (além dos metadados) | Quem escreve (§5.5) | Observações |
|---|---|---|---|
| `Empresas/{empresaId}/Lojas/{lojaId}` | `nome`, `situacao` (`ativa` ou `encerrada`), `localizacao: { pais: 'BR', moeda: 'BRL', idioma: 'pt-BR', fusoHorario: 'America/Sao_Paulo' }` (D-67), `marca: { logo, tema }` (D-53) | titular. O gerente da loja muda só `nome` e `marca` | Leitura: quem tem papel na loja ou na empresa. `tema` é uma das opções básicas (D-53) |
| `Configuracoes/estoque` | `depositoPadraoId` | gerente da loja | Do módulo de estoque (D-73). Substitui o `padrao` espalhado pelos depósitos (A3, M14) |
| `Configuracoes/formasPagamento` | `metodos.{formaId}: { habilitado, taxa: {ativo, ...Ajuste}, desconto: {ativo, ...Ajuste} }` + `Versoes/{n}` | gerente da loja | As formas vêm do registro de pagamentos. Fim do formato antigo misturado (M5, REGRA-32) |
| `Origens` (ex-`Eventos`, D-34) | `nome`, `nomeBusca`, `depositoId` (`null` = padrão) | gerente da loja | Mesmos IDs de hoje |
| `Edicoes` | `origemId`, `nome`, `inicio` e `fim` (`AAAA-MM-DD`), `situacao` (`planejada`, `em_andamento` ou `encerrada`), `observacoes` | gerente da loja | Reservada até o recurso ser ligado (D-60). Os custos ficam em `Lancamentos`, com `edicaoId` |
| `RegrasPreco/{origemId}` | `nome`, `ativo`, `comissao` (Ajuste ou `null`), `descontoPadrao` (Ajuste ou `null`, automático), `precosPorCategoriaCentavos`, `precosPorColecaoCentavos`, `precosPorProdutoCentavos` + `Versoes/{n}` | gerente da loja | O id igual ao da origem garante uma regra por origem (M4) |
| `Vendas` | Ver abaixo | todos os papéis da loja criam, editam e cancelam (D-46) | Exclusão é sempre cancelamento |
| `VendasCustos/{vendaId}` | `itens: [{ produtoId, varianteId, custoUnitarioCentavos }]`, `custoCentavos` | só a migração | **Leitura: só quem vê custo.** Guarda o custo gravado nas 118 vendas antigas (D-13) sem mostrá-lo ao vendedor |
| `Resumos/{AAAA-MM-DD}` | `vendas`, `canceladas`, `itensQtd`, `subtotalCentavos`, `subtotalTabelaCentavos` (pelo preço de tabela, sem o desconto), `semRegraCentavos` (o "faturamento sem regra", VENHIS-05, pela conta do histórico; `schemaVersao` 3, F11-T06, R-0190), `descontoCentavos`, `totalCentavos`, `taxaCentavos`, `comissaoCentavos` e os mapas `porOrigem`, `porEdicao`, `porPagamento`, `porCategoria`, `porColecao` e `porVendedor`, cada entrada com `vendas`, `itensQtd`, `totalCentavos`, `subtotalTabelaCentavos` e `semRegraCentavos`. Nos mapas de categoria e coleção entram só os itens daquela categoria ou coleção (M11); os itens sem uma ou outra ficam em `semCategoria` e `semColecao` | por incremento, nos lotes de venda, edição e cancelamento | D-68. Sem custo, porque o vendedor grava. O `audit:invariantes` confere com as vendas, e um script recalcula |
| Reservada | `Caixas` (E-05) | — | Idem às reservadas da empresa |

**Venda v2 (`Empresas/{empresaId}/Lojas/{lojaId}/Vendas/{id}`)**

- **Identificação:** `codigo` (código curto de exibição: 8 caracteres gerados para a venda, à parte do id; nas vendas migradas, os 6 primeiros do id), `status` (máquina de estados; hoje `ativa` ou `cancelada`, E-07), `versao`, `schemaVersao`, `registradaEm`, `criadoEm`, `vendedorUid` (a conta que vendeu; pode ser compartilhada, D-48), `vendedorNome`, `appVersao`, `versaoMotor` (`checkout@2`), `canal` (`pdv`, E-08).
- **Contexto:**
  - `origemId`, `origemNome`, `edicaoId` (`null` até as edições existirem, D-60), `depositoId`, `depositoNome`, `caixaId` (`null`, E-05);
  - `pagamentos: [{ forma, valorCentavos, parcelas, transacao }]`, com um único item (D-55) e `transacao: null` até existir pagamento integrado (E-04);
  - `contextoPreco: { regra: {id, versao} | null, promocoes: [{id, versao}], pagamentos: {versao} }`, com **todas** as promoções ativas no momento (de qualquer origem), para que a edição possa trocar a origem;
  - `descontosDesligados: [chave]` (D-12);
  - `clienteId: null` e `documentoFiscal: null`, reservados (D-52).
- **Itens (`itens[]`):** `produtoId`, `varianteId`, `produtoVersao`, `tipoProduto`, `nome`, `varianteDescricao`, `categoriaId`, `categoriaNome`, `colecaoId`, `colecaoNome`, `unidade`, `quantidade`, `precoTabelaCentavos`, `precoUnitarioCentavos`, `origemPreco`, `subtotalCentavos`, `descontoAlocadoCentavos` e `totalCentavos`. **Sem custo** (D-29).
  - Valores de `origemPreco`: `TABELA`, `REGRA_PRODUTO`, `REGRA_COLECAO`, `REGRA_CATEGORIA` e `MANUAL`.
- **Ajustes (`ajustes[]`), na ordem da cascata:** `chave`, `tipo`, `refId`, `nome`, `config` (Ajuste), `baseCentavos`, `valorCentavos` e `automatico`.
  - Valores de `tipo`: `PROMOCAO`, `DESCONTO_REGRA`, `FORMA_PAGAMENTO` e `MANUAL`. Nas vendas migradas, também `LEGADO`, o desconto sem auditoria (R-0012), que a edição delas mantém (R-0266).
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
5. `depositoPadraoId` aponta para um depósito não excluído que a loja usa. Só fica vazio na loja que ainda não tem nenhum depósito (aviso, F15-T02).
6. **Equipe e catálogo:**
   - toda empresa ativa tem exatamente um titular ativo;
   - toda loja ativa tem quem a administre (gerente da loja ou da empresa);
   - todo membro aponta para uma conta existente;
   - todo produto tem pelo menos uma variante (D-51).
7. **Contadores e resumos (D-59, D-68):**
   - `Uso/atual` é igual à contagem dos itens ativos;
   - `Uso/{AAAA-MM}.vendas` é igual ao número de vendas registradas no mês;
   - cada `Resumos/{dia}` é igual à soma das vendas daquele dia, no fuso da loja;
   - `Empresas.situacaoLojas` é igual à situação de cada loja, e as `permissoes` de cada membro correspondem aos papéis dele (D-71, D-74).
8. Todo documento está numa coleção declarada por um módulo e só tem valores conhecidos nos enums (`audit:schema`, R-0266). Todo documento editável tem os metadados completos, `versao ≥ 1` e uma `schemaVersao` conhecida. Toda versão de uma entidade versionada tem seu documento em `Versoes`.
9. Referências órfãs aparecem no relatório, como avisos. Desde a F15-T05.e (R-0266), isso vale também para o que citam os movimentos, as promoções, os custos, as fotos, os preços das regras e as edições. Referências a itens excluídos são aceitas. Um movimento num depósito que não existe é erro, porque o saldo ficaria certo sem ele.
10. Nenhum documento passa de 900 KB. O limite do Firestore é 1 MiB. Os maiores previstos são `Estoques/{depositoId}`, com cerca de 30 bytes por variante e por lote, e `Resumos`, que cresce com categorias e vendedores.

### 5.4 Índices (`firestore.indexes.json`)

Os índices valem para a coleção de mesmo nome em todas as empresas e lojas (escopo de coleção). Índices de um campo só são automáticos. O de grupo de coleções de `Membros` **não** é: sem ele, ninguém entra depois da virada. Por isso os índices v2 nascem na F6-T06 e são publicados e conferidos (`READY`) antes da virada (§6.4). O ensaio na homologação os usa, porque o emulador não cobra índices.

| Coleção | Campos | Uso |
|---|---|---|
| Vendas | `status` ↑, `registradaEm` ↓ | Lista e KPIs por período |
| Vendas | `origemId` ↑, `status` ↑, `registradaEm` ↓ | Filtro por origem |
| Vendas | `edicaoId` ↑, `status` ↑, `registradaEm` ↓ | Vendas e resultado de uma edição (E-25) |
| Vendas | `vendedorUid` ↑, `status` ↑, `registradaEm` ↓ | "Minhas vendas" e comissão por vendedor (E-09) |
| Vendas | `categoriaIds` (array), `status` ↑, `registradaEm` ↓ | Filtro por categoria |
| Vendas | `colecaoIds` (array), `status` ↑, `registradaEm` ↓ | Filtro por coleção |
| MovimentosEstoque | `produtoId` ↑, `em` ↓ | Histórico do produto até a v2.0.3; fica para o rollback (R-0266) |
| MovimentosEstoque | `produtoId` ↑, `depositoId` ↑, `em` ↓ | Histórico do produto nos depósitos da loja (AF-71, R-0266) |
| Lotes | `produtoId` ↑, `validade` ↑ | Saída por validade e lotes a vencer (E-13) |
| Edicoes | `origemId` ↑, `inicio` ↓ | Edições de uma origem (E-25) |
| Auditoria | `entidade` ↑, `entidadeId` ↑, `em` ↓ | Histórico da entidade |
| Auditoria | `lojaId` ↑, `em` ↓ | Auditoria de uma loja |
| Membros (grupo de coleções) | `uid` ↑ | Empresas de que a conta participa. É a única consulta entre empresas, e as regras só devolvem os documentos da própria conta |

**Isenções de índice** (para economizar escrita e espaço; um campo que nenhuma consulta usa fica isento, e uma consulta nova acrescenta o índice antes): `Vendas.itens`, `Vendas.ajustes`, `Vendas.comissoes`, `Vendas.estoqueAplicado`, `Estoques.porVariante`, `Estoques.porLote`, `Produtos.variantes`, `Produtos.componentes`, `ProdutosCustos.historico`, `Resumos.porOrigem`, `Resumos.porEdicao`, `Resumos.porPagamento`, `Resumos.porCategoria`, `Resumos.porColecao`, `Resumos.porVendedor`, `Resumos.semCategoria`, `Resumos.semColecao`, `Auditoria.alteracoes`, `Auditoria.estoqueDelta`, `FotosProdutos.dataUrl`, `Produtos.miniatura` e `ErrosApp.pilha`.

### 5.5 Regras de segurança e papéis

**Papéis (D-57)**
- **admin:** papel da plataforma. Acessa todas as empresas, cria empresas, define planos, muda situação e plano e cria o titular de cada empresa. Vem da claim `plataformaAdmin == true`, dada por script; no Blaze, por uma função.
- **titular:** o dono da empresa, quem assina. Pode tudo na empresa: lojas (dentro do limite do plano), equipe (inclusive os gerentes da empresa), plano e uso, auditoria e exportação. Toda empresa tem um titular ativo.
- **gerente da empresa:** pode tudo nas lojas da empresa e também no catálogo, no estoque e na equipe, menos mexer no titular e nos outros gerentes da empresa.
- **gerente da loja:** pode tudo numa loja: origens, edições, regras de preço, formas de pagamento, perfil e tema, vendedores da loja, custo e lucro, auditoria da loja. Não edita o catálogo da empresa (Q-29).
- **vendedor:** vende e cuida do dia a dia de uma loja (D-46).

O papel efetivo numa loja é o maior entre o papel na empresa e o papel naquela loja. Na Crodiloja (Q-24, D-70), `mar…` é titular, `cro…` é gerente da empresa, e `eri…` é só admin da plataforma, sem ser membro de nenhuma empresa.

**Princípios das regras v2 (F6-T06)**
- Tudo é negado por padrão.
- **Isolamento (D-25, D-56):**
  - todo acesso a `Empresas/{empresaId}/…` exige `Empresas/{empresaId}/Membros/{request.auth.uid}` ativo ou a claim de admin;
  - todo acesso a `…/Lojas/{lojaId}/…` exige papel naquela loja ou papel na empresa;
  - nos documentos de estoque, a permissão vale quando o membro tem permissão de estoque numa das lojas em `lojaIds`;
  - membro de outra empresa, conta sem empresa e membro de outra loja da mesma empresa (sem papel na empresa) são sempre negados.
- **Permissão por ação (D-47, D-71):** as regras usam uma função `pode(acao, lojaId)`, que confere se o grupo da ação está nas `permissoes` do membro, documento que já é lido. As funções são **geradas** a partir das ações declaradas pelos módulos (`scripts/rules`). Os testes usam a matriz deste §5.5 escrita como dado independente, para não confirmarem a si mesmos.
- **Situação (D-59):**
  - empresa `ativa` ou `em_teste`: uso normal. Depois do `testeAte`, o app mostra um aviso na tela, sem bloquear nenhuma função (D-83);
  - empresa `suspensa`: só leitura;
  - empresa `encerrada`: só o admin acessa;
  - loja `encerrada`: só leitura em tudo o que é dela. No documento da loja, o titular ainda corrige o nome e a marca, e só o admin devolve a situação (D-89).
- **Recursos e limites (D-59):**
  - a coleção de um recurso desligado nega escrita;
  - um cadastro com limite exige, no mesmo lote, o incremento em `Uso/atual`, e o valor depois do lote (`getAfter`) precisa estar dentro de `assinatura.limites` (limite `null` = sem limite);
  - a venda exige o incremento em `Uso/{AAAA-MM}`, sem bloqueio (Q-30).
- Cada coleção tem lista de campos permitidos (`keys().hasOnly`), tipos, faixas, campos imutáveis e as `schemaVersao` aceitas, **gerados do mesmo schema Zod** do manifesto de dados (D-72). Os trechos escritos à mão ficam só para permissões e regras entre documentos. O teste de paridade, no emulador, grava documentos gerados a partir do schema (aceitos) e versões alteradas de propósito (negadas).
- Carimbos de horário obrigatórios: `criadoEm`/`atualizadoEm == request.time`. `registradaEm` e `registradoEm`, que vêm do relógio do aparelho, não podem estar no futuro (tolerância de 5 minutos).
- O autor é obrigatoriamente quem está logado: `*PorUid == request.auth.uid`.
- `versao` precisa ser a anterior + 1.
- Toda escrita de entidade exige a auditoria correspondente no mesmo lote (`existsAfter(/Empresas/{empresaId}/Auditoria/{Entidade}-{id}-{versao})`).
- **Contadores (D-74):** só aceitam incrementos e só mudam junto com uma operação nova do mesmo lote: a auditoria citada em `ultimaOperacao` não existia antes e passa a existir depois (`!exists` e `existsAfter`). A verificação de membro, empresa e permissão fica na operação principal, que o lote atômico amarra aos contadores.
- **Limites à prova de adulteração:** cada escrita em `Uso/atual` muda um só contador, em exatamente 1, e a regra da entidade contada confere o próprio contador (`getAfter` igual a `get` mais ou menos 1) e o limite. Ninguém, nem quem administra a empresa, muda um contador sem a operação correspondente.
- `delete` é negado em tudo. As coleções reservadas negam tudo até o recurso existir.
- **Fora das empresas:**
  - `Sistema` e `Planos` são só leitura;
  - `Usuarios/{uid}` só para a própria conta;
  - `ErrosApp` só aceita criação;
  - `Migracoes` fica fora do alcance do cliente.
- **Montagem:** o `scripts/rules` gera a estrutura (dos schemas) e as permissões (das ações) e as junta, com as funções comuns e os trechos escritos à mão de cada módulo (`regras.rules`), num `firestore.rules` só, que é versionado e revisado no diff.
- **Leituras extras nas regras:**
  - a operação principal usa no máximo 5: membro, empresa, auditoria e, quando há contador do plano, o valor antes e depois (`get` e `getAfter`). A situação das lojas vem da cópia na empresa (`situacaoLojas`), sem mais uma leitura;
  - cada contador e a auditoria usam 1 ou 2, porque só conferem a operação do lote;
  - a venda grava 5 documentos e fica em 13 acessos no pior caso (venda 4, estoque 4, resumo 2, uso 2, auditoria 1), contra o limite de 20 por lote, e cada contribuidor futuro soma 2 (até 3 cabem). O lote que mais usa é o que cria ou encerra uma loja, com 17 (loja 6, empresa 5, uso 4 e duas auditorias). As duas contas estão no cabeçalho gerado do `firestore.rules` (RSK-24). O protótipo (F6-T06.a, R-0121) dava 12 na venda; as conferências da F12 mudaram a conta. Medido com a maior venda real: no emulador, as leituras repetidas e as de documentos do próprio lote não contam, e o lote usa 3. As regras seguem o pior caso, porque a documentação do Firestore só garante que "algumas" chamadas vêm do cache (RSK-15).
- O App Check é aplicado no nível do serviço (F8-T04).
- **Testes:**
  - permissão e negação para cada coleção × papel × operação, inclusive com um membro de outra empresa, um membro de outra loja da mesma empresa, uma conta sem empresa, uma empresa suspensa, um recurso desligado e um limite atingido;
  - cobertura de regras de 100% (DoD-06, DoD-25, DoD-28).

**Matriz de permissões** (D-46, D-57)

| Ação | admin | titular | gerente da empresa | gerente da loja | vendedor |
|---|---|---|---|---|---|
| Ver todas as empresas; criar empresas; definir planos; mudar situação e plano | sim | não | não | não | não |
| Ver o plano e o uso do mês da empresa | sim | sim | sim | não | não |
| Ver o uso atual, para o "N de M" de um cadastro com limite (D-102) | sim | sim | sim | sim | não |
| Criar e encerrar lojas da empresa, dentro do limite | sim | sim | não | não | não |
| Equipe: gerentes da empresa | sim | sim | não | não | não |
| Equipe: o titular (criar, mudar, desativar ou transferir; D-93) | sim | não | não | não | não |
| Equipe: gerentes de loja e vendedores | sim | sim | sim | só os vendedores da própria loja | não |
| Ver a equipe (membros e convites) da própria loja (D-94) | sim | sim | sim | sim | não |
| Ver a equipe (membros e convites) de outra loja e da empresa (D-94) | sim | sim | sim | não | não |
| Catálogo: produtos, variantes, categorias, coleções, fotos, promoções, depósitos e lotes | sim | sim | sim | não (Q-29) | não |
| Ver custo e lucro | sim | sim | sim | sim, na loja | não (D-29) |
| Origens, edições, regras de preço, formas de pagamento, perfil e tema da loja | sim | sim | sim | sim | não |
| Entrar, escolher a origem e vender no PDV | sim | sim | sim | sim | sim |
| Dar desconto manual e desligar descontos automáticos | sim | sim | sim | sim | sim |
| Ver o histórico de vendas | sim | sim | sim | sim | sim, sem custo e lucro |
| Editar ou cancelar qualquer venda da loja, sem prazo | sim | sim | sim | sim | sim |
| Ajustar, definir, repor e transferir estoque nos depósitos da loja | sim | sim | sim | sim | sim |
| Auditoria e exportação | sim | sim, da empresa | sim, da empresa | sim, da loja | não |

Hoje não existe tela de auditoria nem de escolha de tema da loja. Elas ficam preparadas (ação, permissão e dados) e entram quando você pedir, junto com o layout novo (D-66). A exportação é a F8-T10.

**Regras de contenção (F1-T01)**
- **Encerradas:** as regras v2 as substituíram na janela da F6 (R-0142). O que segue é o histórico.
- Ficaram em produção de 2026-12-07 às 19:59Z (R-0006) até a janela.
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
- A venda guarda `versaoMotor`, e o registro de motores escolhe o cálculo certo para cada venda. Cada motor é uma lista congelada de etapas (D-73).
- Um teste diferencial compara o código antigo (copiado sem mudança, como referência) com o `checkout@1`, em carrinhos gerados pelo fast-check (F2-T09).
- As etapas vêm do registro da cascata (§4.8). Uma etapa nova, como o desconto de cliente (E-01), entra numa posição declarada e cria uma versão nova do motor; as vendas antigas continuam com o motor delas.

### 5.7 Edição e cancelamento de venda

**Quem pode (D-46):** qualquer papel edita e cancela qualquer venda da loja, sem prazo. Tudo fica na auditoria.

**Edição** (exige conexão; D-13, D-14, D-15)
1. Carrega a venda e as versões referenciadas no `contextoPreco`. Uma venda legada usa o modo legado (S-04, revista pela D-75 e confirmada por você: os descontos gravados são mantidos). As 97 vendas antigas sem depósito já chegam com o depósito padrão, atribuído na migração (D-36).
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

1. **Preparar (F6-T01 a F6-T06, F6-T08, F6-T10 e a parte de dados e regras da F6-T09).** O app v2 multiempresa e as regras v2 ficam prontos e testados, com a gravação v2 completa desde o primeiro dia (D-75): `Versoes`, `contextoPreco`, contadores, resumos, índices e auditoria. As migrações e a reversão são ensaiadas no emulador e na homologação.
2. **Congelar a raiz.** No começo da janela, as regras deixam a raiz somente leitura. Um tablet com versão antiga recebe erro ao gravar; basta recarregar (F1-T09).
3. **Copiar (M001–M014 e M016).** Backup, depois cada migração com simulação, aplicação e verificação.
4. **Virar.** Deploy do app v2 e das regras v2. `Sistema/app.versaoMinimaApp` sobe até a v2.
5. **Arquivar (F10-T01, M015).** Depois de pelo menos 14 dias estáveis, a raiz fica como arquivo somente leitura. Removê-la de vez é opcional e exige nova confirmação.

Entre a F6-T02 e a F6-T07, a `refactor/arquitetura` só roda com dados v2: nada dela é publicado nesse intervalo, e um hotfix sai de `main` (D-76).

**Por que copiar em vez de transformar no lugar**
- A reversão fica simples: os dados antigos continuam intactos na raiz.
- O app novo não precisa ler dois formatos. Os mappers v1 ficam só nos scripts de migração (DoD-04).
- A mesma rotina serve para importar os dados de uma loja nova que já tenha histórico.

**Reversão depois da virada (F6-T08)**
1. Republicar o app e as regras anteriores, com a raiz liberada para escrita.
2. Copiar de volta para a raiz, no formato v1, as vendas e os movimentos de estoque feitos depois da virada. O script é `scripts/migrations/reverter-corte.ts`, ensaiado na homologação.

### 6.2 Executor de migrações (`scripts/migrations/`)

- **Parâmetros:** `--env emulator|hml|prod` e `--empresa <empresaId>`. Usa o firebase-admin com a credencial do dono, mantida só em memória.
- **Simulação por padrão (`--dry-run`):** gera um relatório com quantos documentos serão criados e exemplos do resultado.
- **`--apply`:**
  - em produção, exige `--confirmar <código mostrado na simulação>`;
  - faz um backup automático antes;
  - grava a lista do que foi criado, para o desfazer, que também só roda com confirmação;
  - escreve em lotes de no máximo 400 operações.
- **Idempotência:** os IDs de destino são os mesmos da origem, então rodar de novo regrava o mesmo conteúdo. Cada migração registra seu estado em `Migracoes/{id}`.
- **Versão e auditoria:** os documentos migrados começam com `versao: 1`, e a auditoria da migração usa o id `…-1`. Os logs antigos usam `…-legado-{n}` (M013). Assim, a primeira edição depois da virada cria a versão 2 sem colidir.
- **Cota:** a simulação estima quantas escritas a migração fará, comparadas com a cota diária do Spark.
- **`--verify`:**
  - valida com Zod v2 e com as invariantes (§5.3);
  - compara as contagens da raiz com as da empresa;
  - grava o resultado em `Migracoes/{id}` e no REGISTRO.
- **Testes:** cada migração tem teste sobre a semente anonimizada no emulador. O ensaio completo, com a virada e a reversão, também roda na homologação.

### 6.3 Lista de migrações

Todas leem da raiz e escrevem em `Empresas/crodiloja/…` (dados da empresa) e em `Empresas/crodiloja/Lojas/principal/…` (dados da loja), conforme o §5.2, a não ser quando indicado.

| ID | O que faz | Depende de |
|---|---|---|
| M001 | Cria:<br>• `Sistema/app` (`versaoMinimaApp`) e `Planos/interno` (sem limites), globais;<br>• `Empresas/crodiloja` (perfil, situação `ativa`, assinatura do plano `interno`, titular `mar…` (D-70), `situacaoLojas` e `schemaVersao: 2`);<br>• a loja `principal` (perfil com `pt-BR`, `BRL` e `America/Sao_Paulo`, D-67);<br>• `Configuracoes/estoque` da loja, com `depositoPadraoId` (o depósito com `padrao:true`; havendo mais de um, o mais antigo, com aviso);<br>• `Configuracoes/alertas` da empresa, com tudo desligado (D-61) | — |
| M002 | Cria os `Membros` da empresa Crodiloja (`mar…` titular e `cro…` gerente da empresa, com as `permissoes` resolvidas, D-71) e os `Usuarios/{uid}` das 3 contas, e dá a claim `plataformaAdmin` a `eri…`, que não é membro de nenhuma empresa (D-57, D-70) | M001 |
| M003 | Categorias e coleções: `nome` único (com `Nome` como reserva), `nomeBusca` e metadados v2 | — |
| M004 | `Eventos` vira `Origens`, com os mesmos IDs e campos v2 (D-34) | — |
| M005 | Depósitos com metadados v2 e `lojaIds: ['principal']`. O campo `padrao` sai, porque o padrão fica no M001 | M001 |
| M006 | Produtos:<br>• centavos, com arredondamento half-up e relatório de qualquer valor com mais de 2 casas;<br>• `categoriaId` e `colecaoId` como string (hoje `colecao` é DocumentReference);<br>• `ativo` booleano (`null` vira `true`, S-06);<br>• `nomeBusca` e `Versoes/1`, reconstruída dos logs quando possível (S-05);<br>• uma variante única por produto, com o id do produto (D-51), `unidade: 'un'`, `casasDecimais: 0` e `controlaLote: false`;<br>• `tipo: 'simples'`, `controlaEstoque: true`, `disponivelEm: null`, `canais: ['pdv']` e `componentes: []` (§2.6);<br>• o custo vai para `ProdutosCustos` (D-29) | — |
| M007 | Fotos: `fotoUrl` vai para `FotosProdutos/{id}`, e uma miniatura de 96 px é gerada. Os fallbacks `foto`, `imagemUrl` e `imagem` são incluídos | — |
| M008 | Estoque: cria `Estoques/{depositoId}` (com `lojaIds` e `porLote` vazio) a partir da **conferência física** (F6-T03), com um movimento INVENTARIO para cada par (produto, depósito). A contagem tem data e hora, e os movimentos e as vendas registrados depois dela são aplicados por cima, com relatório (D-75). Antes, o relatório mostra a diferença entre o contado e o calculado. O depósito "Testes" fica zerado (D-35) | F6-T03, M005, M006 |
| M009 | Regras de preço: id = `origemId` (corrige M4), valores em centavos e `Versoes/1`. `idLegado` é preservado | M004 |
| M010 | Promoções: `desconto` como Ajuste, `escopo` (`lojaIds: null` e as origens de hoje, com `null` no lugar de `['todas']`), `tipo`, `ordem` e `Versoes/1`. As 3 "Combo" continuam ativas (D-37) | M004 |
| M011 | Formas de pagamento: schema v2 (fim do formato antigo misturado) e `Versoes/1` | — |
| M012 | Vendas, com `legado: true`:<br>• `status`, `versao`, `registradaEm`, centavos e `ajustes`;<br>• os `ajustes` vêm de `auditoriaDesconto`. Na venda sem ele, o `desconto` gravado vira um ajuste do tipo `legado`, com o mesmo valor e sem recálculo (D-75). No backup de 2026-12-07, são 21 das 118 vendas, todas de outubro;<br>• a verificação confere, venda a venda, que subtotal, desconto e total são os mesmos da raiz;<br>• `contextoPreco` legado, campos de consulta e `pagamentos[]`;<br>• `vendedorUid` a partir de `criadoPor` (S-12);<br>• depósito padrão nas 97 vendas sem depósito, sem mexer no estoque (D-36);<br>• `varianteId` igual ao `produtoId` e `estoqueAplicado` a partir dos itens, com `loteId: null`;<br>• `comissoes[]` a partir da comissão gravada, `canal: 'pdv'`, `edicaoId: null` e `caixaId: null`;<br>• o custo gravado vai para `VendasCustos` (D-29);<br>• `versaoMotor: checkout@1`, com os descontos gravados mantidos para o modo legado (D-75) | M001, M004–M006, M009–M011 |
| M013 | `historicoLogs` vai para `Auditoria`, com `origem: migracao`, o horário original e o id `{Entidade}-{id}-legado-{n}`, que não colide com as versões novas | — |
| M014 | Dados de teste recebem exclusão lógica (D-35): a origem e a regra "evento teste", as 2 vendas de teste e o depósito "Testes". Na homologação, eles continuam ativos (vêm da semente, F0-T06) | M004, M005, M009, M012 |
| M015 | **Arquivo:** a raiz fica somente leitura, só para o admin da plataforma. Remoção definitiva só com nova confirmação. Acontece depois de pelo menos 14 dias estáveis | F10-T01 |
| M016 | **Contadores e resumos** (D-59, D-68): calcula `Uso/atual` e `Uso/{AAAA-MM}` a partir dos dados migrados e cria os `Resumos/{AAAA-MM-DD}` a partir das vendas, no fuso da loja. Roda na janela, depois da M014 | M001, M002, M005–M007, M012, M014 |

### 6.4 Janela de migração em produção (F6-T07)

1. Você escolhe um dia **sem feira** e avisa a equipe. O mais simples é fazer a contagem física (F6-T03) nesse mesmo dia, antes de abrir.
2. **Ensaio final na homologação**, com uma semente nova, tirada de um backup posterior à R4: M001–M014 e M016, virada e reversão, com relatório no REGISTRO. Depois, a semente de teste é recarregada, porque a M014 desativa os dados de teste.
3. **Véspera:** `--dry-run` contra a produção (só leitura), estimativa de escritas dentro da cota do Spark, `firebase login:list` válido e índices v2 publicados (com confirmação) e `READY`.
4. A IA envia o pedido de confirmação com a lista **exata** das ações. Se algo fugir do previsto, ela para e pergunta de novo.
5. Backup da produção.
6. Regras que deixam a raiz somente leitura.
7. M001 → M014 e M016, cada uma com simulação, aplicação e verificação.
8. `audit:schema`, `audit:invariantes` e contagens da raiz × empresa sem erros.
9. Índices conferidos (`READY`). Deploy do app v2 e das regras v2; `versaoMinimaApp` elevada.
10. Smoke test (IA), com a entrada de cada papel e a claim `plataformaAdmin` (a conta sai e entra de novo para renovar o token), e teste de aceitação (você).
11. Registro completo, com o caminho do backup e a lista do que foi criado.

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
| F11 | Correções de dados e vendas (relâmpago, D-85) | Deploy do app e das regras; dados só se a F11-T06 exigir recálculo dos resumos | R9 (`v2.0.1`) |
| F12 | Regras, acesso e sessão (relâmpago) | Deploy do app e das regras | R10 (`v2.0.2`) |
| F13 | Fim do formato de tela v1 (D-84, DoD-04) | Deploy do app (só o Hosting; D-99) | R11 (`v2.0.3`) |
| F14 | Plataforma: esquemas, extensões, limites e custo de leituras | Não (homologação; produção na R12) | junto com a R12 |
| F15 | Testes, operação, documentos e fechamento | Deploy do app e das regras | R12 (`v2.1.0`) + UAT |

**Dependências**

- A F1-T01 foi concluída (R-0006).
- Caminho principal: F0 → F1 → F2 → F3 → F4 → F5 → F6 → F7 → F9 → F10.
- A F8-T04 a F8-T08 e a F8-T13 podem começar depois da R3. A F8-T01, a F8-T03 e a F8-T09 a F8-T12 dependem da R5, porque usam os membros e as regras v2 (F6-T06). A F8-T11 (religar o cadastro) exige antes o App Check obrigatório (F8-T04) e o `ErrosApp` limitado (F8-T08).
- A F3-T08 (caminhos por empresa e loja) já tem as respostas de que precisava (Q-13, Q-27).
- Nas fases F2 a F10, uma tarefa sem linha de status está `planejada`.
- **Fases de correção (D-85):** F11 → F12 → F13 → F14 → F15.
  - A F11 e a F12 corrigem defeitos no código de hoje, com testes que a F13 preserva (RSK-25).
  - Dentro de cada fase, as tarefas sem dependência entre si podem andar em paralelo (D-77).
  - A F10-T05 (UAT da v2.0.0) continua em aberto e pode ser feita a qualquer momento. Se você preferir, ela se junta à UAT da R12 (F15-T06; D-99).
- A F6-T03 (conferência de estoque) tem data e hora, e a M008 aplica por cima o que foi registrado depois dela. O mais simples é contar no dia da janela (§6.4).

**Entrada, saída e ordem de cada fase** (D-77)

"→" indica sequência, e "∥", trabalho em paralelo. Valem também a ficha e o aceite padrão de cada tarefa (§0.2).

| Fase | Começa quando | Termina quando | Ordem e paralelo |
|---|---|---|---|
| F0 | Depois desta revisão (R-0011), com o seu "pode começar" | `verify` verde no CI; semente no emulador e na homologação; E2E de caracterização verde e matriz criada; `deploy:prod` com trava | T01 → T03 → T04 → T05 → T09 → T06; T07 e T14 ∥; T08 depois da T04 e da T06; T10 depois da T09; T11 depois da T08; T12 por seção do checklist; T13 depois da T12 |
| F1 | F0-T04, T05, T06, T09 e T12 | R1 publicada; testes dos bugs invertidos | (T02 + T07 + T08) ∥ T03 ∥ (T04 + T06) ∥ T05 ∥ T09; T11 por último |
| F2 | F0 (a F2-T10 só depois da R1) | Domínio com pelo menos 95% de branches; golden master e teste diferencial sem diferença não explicada | T01 → T02; depois T03 a T08 e T11 a T14 ∥; T06 → T09 → T10, uma subtarefa por arquivo |
| F3 | F2 | R2 publicada, com roteiro curto de teste nos tablets | T01 → T08 → T09 → T02 → T03 → T10 → T04 (uma subtarefa por correção) → T05 ∥ T07 → T06 |
| F4 | F3 (D-80: sem esperar a R2) | Tarefas concluídas, com o VersionGate pronto; a release (R2 + R3, com `Sistema/app` criado com confirmação) sai quando for necessária ou pedida (D-80) | T01 → T02 → (T03 ∥ T05 ∥ T06 ∥ T07 ∥ T08) → T04 |
| F5 | F4 (D-80) e as capturas "antes" | R4 e UAT; checklist verde; legado removido | T01 (infraestrutura) → T02 → corte mecânico dos arquivos grandes → T03 ∥ T04 ∥ T05.a–e ∥ T06 ∥ T07 → T08. **D-81:** com um agente só, em sequência e sem o corte como passo próprio: T01 → T02 → T07 → T03 → T04 → T05 → T06 → T08 |
| F6 | R4 e o protótipo do lote de venda nas regras (RSK-15) | Virada concluída (§6.4) e estável | T01 → (T02 ∥ T04 ∥ T06 ∥ T08 ∥ T09 ∥ T10) → T05 → T03 → T07 |
| F7 | R5 estável | R6 e UAT | T01 → (T02 ∥ T04 ∥ T05 ∥ T06) → T07 a T10 |
| F8 | Ver as dependências acima | R7 publicada; App Check obrigatório; cabeçalhos ativos | T04 a T08 ∥; T11 depois da T04 e da T08 |
| F9 | R6 | R8 e UAT; metas da DoD-16 à DoD-20 medidas | Tudo ∥ |
| F10 | R8 e pelo menos 14 dias estáveis depois da virada | v2.0.0 e o seu aceite | (T01 ∥ T02 ∥ T04) → T03 → T07 → T05 → T06 |
| F11 | Este plano revisto (R-0183) e o seu "pode começar" | R9 publicada; cada `AF` da fase fechado com teste | (T01 ∥ T03 ∥ T04 ∥ T06 ∥ T08 ∥ T09) → T05 → T07; T02 segue a D-88; T10 por último |
| F12 | R9 | R10 publicada; `test:rules` com 100% e os casos novos de outra empresa e de outra loja negados | Regras em sequência, porque dividem o limite de acessos (RSK-24): T02 → T01 → T03 → T07. Em paralelo: T04 → T06 → T05. T08 por último. T01, T03, T05 e T07 seguem as D-89, D-93, D-90 e D-94 |
| F13 | R10 | Nenhum `telaV1`, `ParaTelaV1`, `DaTelaV1` ou `*DeLegado` em `src/`; E2E, `test:visual` e `test:golden` sem diferença não explicada; homologação atualizada | T01 → T02 → T03 → T04 → T05 → T06 → T07, um módulo por vez (D-81) |
| F14 | F13 (a T03 e a T06 podem começar junto com ela) | DoD-17 e DoD-27 com evidência; `check:bundle` dentro dos limites (D-79); homologação atualizada | T01 → T02 → (T03 ∥ T04 ∥ T05 ∥ T06) → T07 |
| F15 | F14 | R12 (`v2.1.0`) publicada, o seu aceite e a DoD-29 | (T01 ∥ T02 ∥ T03 ∥ T04) → T05 → T06 |

**Arquivos grandes** (faixas do MAPA, no commit `e08771e`)
- **Explorar** é só leitura e pode acontecer a qualquer momento: 2 ou 3 agentes por arquivo, um por faixa. Cada um entrega uma ficha com estado, efeitos, handlers, IDs do checklist e ligações com as outras faixas.
- **Cortar** é trabalho de um agente só, antes do trabalho em paralelo: cada faixa vai para um arquivo próprio, sem mudar a lógica, com o E2E verde. Depois, cada executor fica com os arquivos de uma faixa (AGENTS.md §9).

| Arquivo | Divisão |
|---|---|
| `ProdutosManager.jsx` (3.875 linhas) | a) base e filtros: 48–369 e 725–940, primeiro; b) lista e formulário: 370–506, 941–1521 e 2888–3247; c) estoque e reposição: 507–627, 1522–2438 e 3248–3760; d) categorias e coleções: 628–724 e 2439–2887; e) depósitos: `DepositosModal` e 3761–3769. O Lightbox (3770–3875) vai para `plataforma/ui` |
| `PDVView.jsx` (2.107 linhas) | a) estado e checkout: 34–309 e 415–652, primeiro; b) carrinho: 690–1149 e 1674–1875; c) catálogo: 310–414 e 1150–1673. O responsivo acompanha b e c |
| `firestoreService.js` (1.376 linhas) | Por módulo de destino, depois da base (19–67) |
| `RegrasPrecoView`, `RegraPrecoModal`, `EditSaleModal`, `VendasList` e `DepositosModal` | Um agente por arquivo |

**Quando um UAT reprova:** a release não sai, e cada falha vira uma tarefa, com teste.

### F0. Fundação (sem impacto em produção)

- **F0-T00 · Diagnóstico, inspeção, baseline e plano.** Resp.: IA.
  - Status: concluída (R-0001 a R-0005).
- **F0-T01 · Fins de linha.** Resp.: IA.
  - Fazer: criar `.gitattributes` (`* text=auto eol=lf`) e normalizar todos os arquivos num commit só de whitespace. O índice do git já está todo em LF (conferido no R-0011), então a tarefa se resume ao `.gitattributes`.
  - Aceite: `git diff -w` vazio; build idêntico.
  - Status: concluída (R-0013).
- **F0-T02 · `.gitignore` ampliado.** Resp.: IA.
  - Status: concluída (R-0005).
- **F0-T03 · Scripts de leitura da produção versionados.** Resp.: IA.
  - Fazer:
    - `scripts/ops/backup-prod.mjs`: lista fechada de métodos (GET e listagem), saída fora do repositório, SHA-256, nunca imprime token;
    - `scripts/ops/contas.mjs`: atividade das contas com e-mail mascarado;
    - `scripts/ops/restaurar.mjs`: restauração seletiva (§3.4), testada só no emulador (DoD-05).
  - Aceite: backup completo gerado e comparado com o de 07/12, com as diferenças explicadas.
  - Divisão: a) `backup-prod`, `contas` e `comparar-backups`; b) `restaurar.mjs`, depois da F0-T05, porque é testado no emulador.
  - Status: concluída (R-0014 e R-0017).
    - O backup também lê as subcoleções, em qualquer nível. A produção não tem nenhuma.
    - `npm run ops:restaurar` fez a primeira restauração completa no emulador a partir de um backup de produção (DoD-05).
    - O caminho de escrita na nuvem é ensaiado na homologação (F0-T08), antes de qualquer uso na produção. O arquivo de desfazer da migração entra na F6-T04.
- **F0-T04 · Separação de ambientes no app.** Resp.: IA.
  - Fazer:
    - a configuração passa a vir de `import.meta.env`;
    - arquivos `.env.production`, `.env.emulator` e `.env.hml`;
    - `npm run dev` usa o emulador;
    - o modo dev se recusa a rodar com o `projectId` de produção.
  - Aceite: build de produção com comportamento idêntico; `dev` sem emulador falha com mensagem clara.
  - Status: concluída (R-0015). O `.env.hml` é preenchido na F0-T08, e a abertura do app no emulador é conferida na F0-T05.
- **F0-T05 · Emulator Suite.** Resp.: IA.
  - Fazer: configurar Auth, Firestore e UI no `firebase.json`, com portas padrão, e aceitar a base das portas e o projeto (`demo-…`) por variável de ambiente, para vários agentes rodarem emuladores ao mesmo tempo (AGENTS.md §9); criar `npm run emu`.
  - Aceite: app sobe no emulador.
  - Status: concluída (R-0016).
    - Portas padrão no `firebase.json`: Firestore na 8180, porque a 8080 já é usada por outro serviço desta máquina; Auth na 9099; interface na 4000.
    - `CRODILOJA_EMU_INSTANCIA` (0 a 9) soma 10 vezes o número a todas as portas, e `CRODILOJA_EMU_PROJETO` escolhe o projeto `demo-…`. O `npm run dev` lê as mesmas variáveis.
    - `npm run emu:parar` encerra só a instância indicada, pelo PID que ela gravou.
- **F0-T06 · Semente anonimizada.** Resp.: IA.
  - Fazer:
    - `scripts/seed/` lê o backup local;
    - troca e-mails por `usuarioN@teste.local`;
    - mantém os IDs, inclusive os UIDs, criando contas de teste com os mesmos UIDs;
    - inclui os dados de teste da produção, ativos (D-35);
    - separa a semente de teste, congelada e usada pelos E2E, da semente de ensaio, gerada de um backup novo antes de cada ensaio de migração;
    - exporta para `C:\Users\erick\crodiloja-dados\seed\`, fora do repositório e do OneDrive (RSK-11), apontada por variável de ambiente. Os dados do emulador e o golden master (F2-T09) ficam na mesma pasta.
  - Aceite: no emulador aparecem 182 produtos e 118 vendas; nenhum e-mail real no seed.
  - Status: concluída (R-0019).
    - `npm run seed:gerar -- --backup <pasta> --tipo teste|ensaio` grava a semente em `seed/<nome>`, com manifesto e SHA-256, e nunca sobrescreve. A de teste (`seed/teste`) é a congelada.
    - `npm run emu:seed` apaga o emulador da instância e carrega a semente (ou a de `CRODILOJA_SEMENTE`), conferindo as contagens.
    - `npm run emu:exportar` exporta o emulador em execução para `crodiloja-dados/emulador/`, e `CRODILOJA_EMU_IMPORTAR` o sobe com esses dados.
- **F0-T07 · Regras e índices versionados.** Resp.: IA.
  - Fazer: `firestore.rules` com cópia exata das regras atuais e `firestore.indexes.json` vazio. Sem deploy.
  - Aceite: diff contra o backup vazio.
  - Status: concluída (R-0021). As regras foram versionadas e publicadas no R-0006. O `firestore.indexes.json` vazio é igual à configuração da produção, lida com `firebase firestore:indexes`.
- **F0-T08 · Projeto de homologação `crodiloja-hml`.** Resp.: IA. A Q-11 liberou, desde que não gere custo nem perca dados (D-39).
  - Fazer:
    - criar o projeto pela CLI, no Spark e sem conta de faturamento, com Firestore em `southamerica-east1`;
    - Auth por e-mail e senha, com cadastro desligado;
    - carregar a semente;
    - hosting próprio;
    - destino `hml` no `ops:restaurar`, com um ensaio de restauração. É o primeiro teste do caminho de escrita na nuvem (R-0017).
  - Aceite: o app de homologação abre nos tablets.
  - Status: concluída (R-0025, R-0030).
    - Feito: projeto `crodiloja-hml` (Spark, sem faturamento), Firestore em `southamerica-east1`, app web, `.env.hml`, regras e índices iguais aos da produção, hosting em https://crodiloja-hml.web.app, os 357 documentos da semente (`ops:restaurar --semente … --destino hml`) e o ensaio de restauração na nuvem.
    - Concluído no R-0030: o usuário inicializou o Auth no console (a API de inicialização exige faturamento); a IA rodou `hml:configurar` (cadastro desligado) e `hml:contas`, publicou o commit final da F0 e validou o app em tela de tablet (retrato e paisagem).
- **F0-T09 · Ferramentas de qualidade.** Resp.: IA.
  - Fazer:
    - instalar TypeScript (`allowJs` na transição), Vitest, Testing Library, fast-check, Playwright, rules-unit-testing, Prettier, dependency-cruiser, knip, size-limit, gitleaks e lefthook;
    - criar os scripts `typecheck`, `test`, `test:rules`, `test:e2e` e `verify`;
    - o `verify` roda lint (com a linha de base), typecheck, testes unitários, dependency-cruiser, `check:caminhos`, tamanho dos arquivos (DoD-13) e size-limit. O código antigo fica numa lista de exceções que só diminui e fica vazia na F5-T08. O knip só gera relatório até a F10-T03.
  - Aceite: `npm run verify` passa. Os avisos atuais ficam registrados como linha de base.
  - Status: concluída (R-0018).
    - O `verify` também confere a formatação do Prettier (DoD-14) e roda o build antes do size-limit.
    - As linhas de base ficam em `scripts/qualidade/` e só diminuem: 123 avisos do lint, 12 arquivos acima do limite de tamanho e 48 chamadas que montam caminhos, todas em `firestoreService.js`.
    - O `check:caminhos` está na versão de base: `collection(`, `doc(` e `collectionGroup(` só em `plataforma/infra`. A F3-T08 o completa.
    - O hook de pre-commit roda o `verify`. O gitleaks roda à mão (`npm run check:segredos`) até a F8-T06.
- **F0-T10 · CI (GitHub Actions) rodando `verify`.** Resp.: IA.
  - O CI roda o `verify`, o `check:registro` (DoD-21) e o `test:rules` com dados sintéticos. O E2E, com os dados sintéticos de `tests/e2e/suporte/dados.ts`, roda localmente.
  - O CI não faz deploy e não tem segredos.
  - Liberado pela D-40: a branch de refatoração já pode ir para o GitHub.
  - Status: concluída (R-0022). `.github/workflows/verify.yml`, com dois jobs: `verify` + `check:registro`, e `test:rules`. O `check:registro` (`npm run check:registro`) confere a sequência e o índice do REGISTRO e que todo commit desde o `e08771e` cita uma entrada existente; `(R-????)` só vale em `agente/*`.
- **F0-T11 · Deploy com trava.** Resp.: IA.
  - Fazer:
    - `predeploy: npm run build` (hoje o deploy não roda o build);
    - `deploy:hml` livre;
    - `deploy:prod` exige confirmação e faz backup antes.
  - Aceite: `deploy:prod` sem confirmação aborta.
  - Status: concluída (R-0026).
- **F0-T12 · Caracterização E2E e matriz de verificação.** Resp.: IA.
  - Fazer:
    - testes Playwright no emulador cobrindo os fluxos críticos do jeito que funcionam hoje, inclusive os bugs, marcados com seu ID;
    - criar `docs/refatoracao/04-matriz-verificacao.md`, ligando os 203 itens a um teste automatizado, a um passo de UAT ou a "pendente".
  - Aceite: suíte passando contra o código atual.
  - Status: concluída (R-0027). Os passos de UAT da matriz ainda precisam da sua aprovação (DoD-01).
- **F0-T13 · Código e arquivos mortos.** Resp.: IA.
  - Fazer: remover o que a busca comprovar sem uso:
    - `App.css` e os assets do template;
    - `public/icons.svg`;
    - exports, imports e ícones não usados.
  - Aceite: build e E2E passando; MAPA atualizado.
  - Status: concluída (R-0028).
- **F0-T14 · Versão do app visível.** Resp.: IA.
  - Fazer: `VITE_APP_VERSION` com versão e SHA do commit, exibida no app. Liga um bug relatado ao commit e à entrada do REGISTRO.
  - Status: concluída (R-0020). O texto é `v<versão>+<SHA>`, com `.mod` num build feito com mudanças não commitadas. Aparece no rodapé do login e ao lado do nome na barra (com largura ≥ 900 px). Item novo do checklist: SHELL-27.

### F1. Contenção e correções urgentes (produção, com confirmação)

Os hotfixes F1-T02 a F1-T08 invertem o teste de caracterização do bug (F0-T12): o teste que registrava o bug passa a exigir o comportamento certo, e a matriz é atualizada.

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
  - Status: concluída (R-0031).
- **F1-T03 · Hotfix A5** (origem trocada sozinha). Resp.: IA.
  - Status: concluída (R-0034).
- **F1-T04 · Hotfix A8** (Enter salva a venda). Resp.: IA.
  - Status: concluída (R-0035).
- **F1-T05 · Hotfix M9** (ReferenceError em "Limpar filtros"). Resp.: IA.
  - Status: concluída (R-0037).
- **F1-T06 · Hotfix M1.** Resp.: IA.
  - O cancelamento roda em transação que só estorna se a venda ainda estiver ativa.
  - Botão travado durante a operação.
  - Status: concluída (R-0036).
- **F1-T07 · Hotfix M5** (rótulo "PIX (R$ undefined)"). Resp.: IA.
  - Status: concluída (R-0032).
- **F1-T08 · Hotfix M8.** Resp.: IA.
  - Erro de listener vira aviso na tela.
  - Uma lista vazia por erro não oferece mais seeds.
  - Status: concluída (R-0033). Os seeds já tinham saído do app na F1-T02 (R-0031).
- **F1-T09 · Cabeçalhos de cache.** Resp.: IA.
  - `index.html` com `no-cache`; `/assets/**` com `immutable` por um ano. Os tablets pegam a versão nova ao recarregar.
  - Status: concluída (R-0038). Conferido na homologação: `/`, `/index.html`, as rotas e os arquivos da raiz com `no-cache`; `/assets/*` com `public, max-age=31536000, immutable`.
- **F1-T10 · Proteção contra exclusão do banco.** Resp.: IA, com confirmação.
  - Status: concluída (R-0006).
- **F1-T11 · Release R1.** Resp.: IA, com sua confirmação.
  - A R1 sai da `refactor/arquitetura`, depois da F0 e das F1-T02 a F1-T09. A F0 não muda o comportamento do app, e a `main` não tem as ferramentas da F0 (emulador, testes e `verify`) para testar os hotfixes.
  - Passos:
    1. `verify` e E2E no emulador;
    2. homologação;
    3. confirmação;
    4. deploy em produção;
    5. `main` avança até o commit publicado e recebe a tag (§9).
  - Status: concluída (R-0039). Commit `daf8a3c` publicado no Hosting em 2026-12-09 às 16:48:49Z (versão `d8ec8e23013762f2`; rollback `b9c40f53eca8a369`), tag `prod-20261209-1`.

### F2. Domínio puro (sem mudar comportamento)

- **F2-T01 · Dinheiro (`plataforma/dominio/dinheiro`).**
  - Centavos e bp.
  - Parse pt-BR de "1.234,56", "12,5" e "12.50".
  - Formatação com `Intl` em BRL, com separador de milhar.
  - Arredondamento half-up.
  - Os testes incluem os casos atuais, como 1,25% de 10,00.
  - Status: concluída (R-0040). O formato com milhar (`formatarMoeda`) fica pronto, mas as telas antigas continuam com "R$ 1234,56" até a F5, que move os textos e formatos de cada tela (F4-T07): trocar na F2-T10 mudaria o que aparece na tela (D-18). Para a F2-T10, `dinheiroLegado.ts` reproduz os formatos de hoje.
- **F2-T02 · Utilitários comuns** (`plataforma/dominio`): `datas`, `texto` (busca sem acento), `ordenacao` (collator pt-BR) e `ids`.
  - Status: concluída (R-0040). A busca sem acento fica pronta, mas as telas antigas continuam com a busca de hoje (`contemTermoV1`) até a F5, pelo mesmo motivo.
- **F2-T03 · Precificação (`modulos/precificacao/dominio`).**
  - `resolverRegraAtiva` (hoje: a primeira ativa; a divergência M4 fica documentada).
  - `resolverPrecoUnitario` (PDVVEN-10), com os elos da cadeia de preço num registro (§4.8).
  - Status: concluída (R-0041). Também `resolverRegraAtivaPelaUltima` (a escolha da VendasList, M4, até a M009) e o formato de hoje em `legado.ts`, que vai para o mapper v1 na F3-T02. O teste diferencial contra a cópia do código de hoje fica em `tests/unidade/diferencial/`, porque `src/` não importa `tests/`.
- **F2-T04 · Promoções v1 (`modulos/promocoes/dominio`).**
  - Estratégias idênticas às de hoje (PDVVEN-11).
  - `descreverPromocao` vindo da própria estratégia, o que corrige o texto desalinhado.
  - Status: concluída (R-0042). Em centavos, o meio centavo arredonda para cima; o código de hoje, em float, às vezes arredonda para baixo (10% de R$ 0,35 dá R$ 0,03 hoje e R$ 0,04 no domínio). É a única diferença, explicada no teste diferencial.
- **F2-T05 · Pagamentos (`modulos/pagamentos/dominio`).**
  - Normalização legado → novo: 4 cópias viram uma.
  - Taxa e desconto.
  - Lista única de formas de pagamento.
  - Status: concluída (R-0043). As formas ficam no registro `pagamentos.formas` (Pix, Dinheiro, Débito e Crédito, na ordem de hoje), e a normalização é a da tela de formas de pagamento, a mais completa das 4. Desconto e taxa em centavos; o meio centavo arredonda para cima, como nas promoções. O desconto da forma ainda é aplicado pelo PDV até a F2-T10, pelo `checkout@1` (F2-T06).
- **F2-T06 · Checkout com `checkout@1` (`modulos/vendas/dominio/checkout`).** Reproduz o PDV atual: substituição manual, natureza do desconto, comissão, taxa e líquido. É o único motor da F2, com composição congelada; o registro de etapas nasce na F7-T01 (D-73).
  - Status: concluída (R-0044). Em `modulos/vendas/dominio`: `checkout/carrinho.ts` (operações do carrinho), `checkout/campoDeDesconto.ts` (a máquina do campo, com o M6, num reducer puro no lugar das 3 refs e dos 2 efeitos), `checkout/checkoutV1.ts` (automático, campo, total, comissão, taxa, líquido, natureza e depósito da venda) e `edicao/edicaoV1.ts` (a normalização e os totais da edição de hoje, com A9 e M19). O motor recebe o depósito padrão já resolvido; a regra do padrão é da F2-T07. O diferencial contra o código de hoje é da F2-T09.
- **F2-T07 · Estoque v1 (`modulos/estoque/dominio`).** `consultarEstoque` atual (A2 documentado) e planejamento de movimentos.
  - Status: concluída (R-0045). `estoqueV1.ts` (consulta com o A2, depósito padrão, ordem dos depósitos, valor em estoque e resumo do depósito) e `movimentosV1.ts` (as escritas de hoje como planos: somar ou definir, no total e no depósito, com as bases diferentes de venda e da aba Produtos, A1 e M3; e a diferença da edição, que serve à prévia e à escrita). O estoque legado do card da aba Produtos (PROD-11) é leitura direta de `estoque` e fica para a F2-T10.
- **F2-T08 · Catálogo (`modulos/catalogo/dominio`).** Filtros, agrupamentos e as semânticas atuais de "sem categoria".
  - Status: concluída (R-0046). `catalogoV1.ts`: o agrupamento da aba Produtos numa implementação só (eram dois ramos espelhados), os filtros da aba Produtos, do Estoque e da reposição, as opções dos seletores e o catálogo do PDV (ranking de 6 meses com "agora" injetado). O filtro da lista de vendas (M11) fica em `modulos/vendas/dominio/filtroDeVendasV1.ts`. As 4 semânticas de "sem categoria" e as sentinelas de hoje ficam como estão até a F7-T09. O estoque do filtro da aba Estoque chega por função, porque o catálogo não depende do estoque (§4.3).
- **F2-T09 · Golden master.**
  - Recalcula as 118 vendas reais da semente com `checkout@1` e compara com o que está gravado.
  - O teste é local e não vai para o git, porque contém dados de negócio.
  - As diferenças são explicadas no REGISTRO.
  - Como as vendas reais quase não têm promoção, um teste diferencial compara o código antigo (copiado sem mudança, como referência) com o `checkout@1`, em carrinhos gerados pelo fast-check. Esse teste não usa dados reais e vai para o git.
  - Status: concluída (R-0051). O golden master (`tests/golden/checkoutV1.golden.test.ts`, `npm run test:golden`, fora do `verify`) vai para o git sem nenhum dado: lê a semente local na hora e grava o relatório em `crodiloja-dados/golden/`; sem a semente, é pulado. Nas 118 vendas (226 itens), 0 diferenças. O diferencial (`tests/unidade/diferencial/checkout.test.ts`, 3.000 casos) roda contra a cópia literal do PDV em `tests/referencia/v1/checkout.js`; além do meio centavo, achou uma segunda diferença explicada pelo §5.6: com desconto em % que dá fração de centavo, hoje a comissão e a taxa saem do total sem arredondar (até 1 centavo).
- **F2-T10 · Trocar as cópias inline pelo domínio.**
  - Arquivos: PDV, VendasList, EditSaleModal, RegrasPrecoView, RegraPrecoModal, FormasPagamentoConfig e ProdutosManager, uma subtarefa por arquivo, depois da R1.
  - Aceite: E2E de caracterização passando; o `dominio/` dos módulos e `plataforma/dominio` com pelo menos 95% de cobertura de branches.
  - Status: concluída (R-0052 a R-0056). F2-T10a (PDV): concluída (R-0052); F2-T10b (VendasList): concluída (R-0053); F2-T10c (EditSaleModal): concluída (R-0054); F2-T10d (RegrasPrecoView, RegraPrecoModal e FormasPagamentoConfig): concluída (R-0055); F2-T10e (ProdutosManager e DepositosModal): concluída (R-0056).
- **F2-T11 · `plataforma/acesso`.** Tabela de ações com escopo (empresa ou loja) e os papéis que as têm (D-47, D-57), com `exigeSegundoFator` reservado (E-24). Ações agrupadas em grupos de permissão, e papéis como predefinições de grupos (D-71). É usada pelo app e é a fonte das funções geradas nas regras; o teste de paridade entra na F6-T06, quando as regras forem geradas.
  - Status: concluída (R-0047). `plataforma/acesso/acesso.ts`: 15 grupos com escopo (6 de empresa e 9 de loja), 31 ações da matriz do §5.5 num registro, papéis da empresa (titular, gerente) e da loja (gerente, vendedor) como predefinições de grupos, `resolverPermissoes` (o que o membro guarda), `pode(ator, acao, lojaId)` e `exigeSegundoFator` (reservado). O teste confere a matriz do §5.5 escrita como dado independente. Nenhuma tela usa ainda: o app de hoje não tem papéis (as 3 contas da equipe podem tudo, R-0006).
- **F2-T12 · `plataforma/assinatura`** (D-59). `temRecurso` e `verificarLimite`, com os planos como dados. Testes com plano sem limites, limite atingido e recurso desligado.
  - Status: concluída (R-0048). `plataforma/assinatura/assinatura.ts`: limites conhecidos (`lojas`, `produtos`, `depositos`, `membros`, `fotos`, `vendasMes`), `PLANO_INTERNO` (sem limites), `resolverAssinatura` (a cópia que a empresa guarda, com o fim do teste), `temRecurso` (recurso que o plano não cita fica desligado), `verificarLimite` (confere o uso depois da operação, como o `getAfter` das regras; `vendasMes` só avisa) e `cabeNoLimite`. Um limite ausente no plano vale como sem limite, para que um limite novo entre como campo opcional (§4.8). O efeito da situação da empresa (`suspensa`, `encerrada`, teste vencido) fica para as regras v2 (F6-T06) e para a F6-T10.
- **F2-T13 · Quantidade e encaixes do estoque** (E-11, E-12, E-13).
  - `Quantidade` com unidade e casas decimais, guardada como inteiro.
  - `estoqueAplicado` com `loteId` e política de saída de lote plugável (hoje, "sem lote").
  - Baixa decidida pelo tipo de produto, para que um kit possa baixar componentes.
  - Só domínio e testes, com tipos e políticas de mentira. A Crodiloja continua com unidade inteira e sem lote.
  - Status: concluída (R-0049). `plataforma/dominio/quantidade.ts` (`Quantidade` inteira na menor unidade, `UnidadeDeMedida`, conversão de e para decimal e formatação); `modulos/catalogo/dominio/tiposDeProduto.ts` (registro `catalogo.tiposDeProduto`, só com `simples`, que baixa a própria variante quando o produto controla estoque); `modulos/estoque/dominio/estoqueAplicado.ts` (registro `estoque.politicasDeLote`, só com `sem_lote`, e `planejarEstoqueAplicado`, que passa cada linha pelo tipo do produto e, se a variante controla lote, pela política). O kit e a política FEFO existem só nos testes.
- **F2-T14 · Registros de extensão** (D-63, §4.8).
  - `criarRegistro<T>()` e `ModuloDef`.
  - Registros de tipos de promoção, formas de pagamento, tipos de produto, políticas de lote, tipos de movimento, status da venda, canais, motores (só o `checkout@1`), fontes de alerta, slots de interface e inicializadores de empresa e loja (D-73), com as entradas de hoje e teste de contrato.
  - As estratégias atuais passam a ser entradas dos registros sem mudar nenhum resultado (golden master da F2-T09).
  - Status: concluída (R-0041 e R-0050). A base (`criarRegistro`, `entradasDisponiveis` e o kit `conferirContrato`, em `plataforma/registros/registro.ts`) entrou no R-0041. No R-0050: `ModuloDef` com `conferirModulos` e `ordenarModulos`, slots de interface (`criarPontosDeSlot`, sem contribuição hoje), inicializadores de empresa e loja (`documentosIniciais`; entradas: depósito principal e configuração de estoque, formas de pagamento), fontes de alerta (`plataforma/alertas`, nenhuma hoje), tipos de movimento (`estoque.tiposDeMovimento`), status da venda (`ativa` → `cancelada`), canais (`pdv`) e motores (`checkout@1`, com `motorDaVenda`). Os registros de promoções (R-0042), formas de pagamento (R-0043), tipos de produto e políticas de lote (R-0049) e elos de preço (R-0041) já existiam. A montagem na raiz de composição (`app/modulos.ts`) é da F4-T08.

Status das tarefas da F2 sem linha de status: planejada.

**Ordem (R-0040):** a base da F2-T14 (`criarRegistro<T>()` e `ModuloDef`) vem logo depois da F2-T02, porque a F2-T03 já usa um registro (os elos da cadeia de preço). A cobertura do domínio (pelo menos 95%, DoD-15) é conferida pelo `verify` desde a F2-T01 (`npm run test:cobertura`).

### F3. Camada de dados (schema v1, mesmo comportamento visível)

**Liberada pelo usuário em 2026-12-09** (R-0058), com a D-79. Trabalho de um agente só, uma tarefa ou subtarefa por commit; o estado de cada tarefa fica na linha "Status" dela.

**Como as telas antigas usam a camada nova (R2 e R3):** o `firestoreService.js` vira uma fachada com as mesmas assinaturas, que chama os casos de uso; na F4, cada tela antiga ganha um contêiner que lê as stores e repassa as mesmas props. Os dois entram no MAPA e saem na F5-T08. A ordem de execução está no §7.0.

- **F3-T01 · `plataforma/infra/firebase`.**
  - Cache persistente com várias abas.
  - Emuladores.
  - App Check preparado, ainda desligado.
  - `errors.ts` traduz os códigos para português, no lugar dos 36 `err.message`.
  - Status: concluída (R-0058).
    - `plataforma/infra/firebase/cliente.ts` substitui o `src/services/firebase.js`: Firestore com `persistentLocalCache` e `persistentMultipleTabManager`, Auth só com e-mail e senha (`initializeAuth`, sem o popup e o redirecionamento do `getAuth`) e App Check preparado pela variável `VITE_APP_CHECK_CHAVE_SITE`, vazia (fora do build).
    - Erros: `Result` e `ErroApp` em `plataforma/dominio/erros.ts`; `erroDoFirebase` em `plataforma/infra/firebase/erros.ts`; textos em `plataforma/i18n/erros.ts`. As telas antigas usam `mensagemParaTela`, reexportada pela fachada, em 32 pontos; o login continua com o mapa dele até a F3-T05.
- **F3-T02 · Schemas Zod e mappers v1,** no `infra/` do módulo dono de cada coleção.
  - Toda a compatibilidade com o legado fica aqui: `Nome`/`nome`, `colecao` como referência ou string, fallbacks de foto e formato antigo de pagamento.
  - O resto do app passa a usar só os tipos de domínio v2: centavos e ids string. O mapper v1 de vendas lê e grava o formato atual (PDVVEN-25) e é reaproveitado pela M012.
  - Status: concluída (R-0061).
    - Zod 4.6.7 (versão exata), usado como `zod/mini`. Auxiliares comuns em `plataforma/infra/v1.ts`: leitura tolerante (`lerV1`, `TEXTO_V1`, `NUMERO_V1`, `MAPA_V1`, `LISTA_V1`), `nomeV1`, `referenciaV1`, `dataV1` (Timestamp, Date, segundos ou texto), `autorV1`, `entradaDeLogV1` (o `buildLogEntry` de hoje), `listaComExcluidosV1` e `compararNomeV1`.
    - Um `infra/mapperV1.ts` por módulo, com esquema e leitura para as entidades do domínio (novas: `Produto`, `ClassificacaoDoCatalogo`, `Deposito`, `Origem`, `VendaGravada`; existentes: `RegraDePreco`, `Promocao`, `ConfigDePagamentos`, `EstoqueDoProdutoV1`), e as normalizações das telas antigas (`produtoParaTelaV1`, `classificacaoParaTelaV1`, `depositoParaTelaV1`, `origemParaTelaV1`, ordenações e o padrão das formas de pagamento), iguais às de hoje no teste diferencial contra cópias literais (`tests/referencia/v1/normalizacoes.js`).
    - As funções `*DeLegado` do domínio continuam onde estão, porque as telas antigas as usam até a F5-T08; os mappers as chamam. A gravação no formato de hoje fica com os repositórios e casos de uso (F3-T03 e F3-T04).
- **F3-T03 · Repositórios.**
  - Base genérica (`plataforma/infra/RepositorioBase`) com exclusão lógica, metadados e auditoria no formato atual; um repositório por agregado, no `infra/` do módulo.
  - Listeners com os estados carregando, pronto e erro.
  - Fim do vazamento de listener no fallback de vendas.
  - Logs de auditoria com o valor formatado certo, o nome antigo e a classificação certa (itens da lista "baixa"). O horário do servidor chega com a coleção `Auditoria` (F6), porque o `serverTimestamp` não funciona dentro de listas.
  - Status: concluída (R-0062).
    - Base `plataforma/infra/repositorioBaseV1.ts` (`criarRepositorioBaseV1`: criar, atualizar, excluir lógico, restaurar e `historicoLogs` no formato de hoje, gravando pela Unidade de Trabalho e esperando a confirmação do servidor, como hoje) e leitura `plataforma/infra/leitura.ts` (porta `Leitor`, com Firestore e memória, e `ouvirComEstado`, com os estados carregando, pronto e erro).
    - Um `infra/repositorios.ts` por módulo (catálogo, estoque, origens, precificação, promoções, pagamentos e vendas), exportado pelo `publico/infra`; as chaves das coleções saem de `src/modulos/<m>/colecoes.ts`, que também guarda as declarações (o `modulo.dados.ts` as importa). `app/composicao.ts` monta os repositórios por sessão (`criarRepositorios`), o que fecha a pendência da F3-T08.
    - A fachada `firestoreService.js` delega aos repositórios os 9 `subscribe*` e os cadastros (categorias, coleções, origens, depósitos, produtos, regras, promoções e formas de pagamento) e a restauração. Estoque e vendas continuam como estão até a F3-T04.
- **F3-T04 · Casos de uso,** no `aplicacao/` de cada módulo, sobre a `UnidadeDeTrabalho`.
  - `registrarVenda`: offline, id gerado antes, um único lote.
  - `cancelarVenda` e `editarVenda`: em transação.
  - Estoque, no formato v1: a chave de depósito que falta é calculada a partir do produto em cache, sem leitura de rede, como hoje (A1 e M3 continuam até a M008). Só incrementos a partir da F6.
  - `reporEstoque`: lotes de no máximo 400.
  - `definirDepositoPadrao`: atômico.
  - Corrige A6, M1, M2 e o estouro do lote acima de 500, uma subtarefa por correção (D-18). O rascunho é limpo logo depois do commit local, porque as regras de contenção ainda aceitariam um reenvio (§4.6).
  - Status: concluída (R-0065 a R-0069).
    - F3-T04a, `registrarVenda` (R-0065): `vendas/aplicacao/registrarVenda.ts`, sobre a porta `DocumentosV1` (`plataforma/aplicacao/documentosV1.ts`, que o repositório base implementa) e a escrita de movimento `estoque/aplicacao/escritasV1.ts`; casos de uso montados por sessão (`ComposicaoDaSessao.casosDeUso`). Corrige A6: a fachada volta depois da gravação no aparelho, e o PDV limpa o carrinho na hora, com ou sem rede.
    - F3-T04b, `cancelarVenda` (R-0066): `vendas/aplicacao/cancelarVenda.ts`, a transação do M1 (F1-T06) como caso de uso, com os eventos `VendaCancelada` e `EstoqueAjustado` (um por estorno) e os contribuidores do lote.
    - F3-T04c, `editarVenda` (R-0067): `vendas/aplicacao/editarVenda.ts`, em transação, relendo a venda gravada; corrige o M2 (recusa a venda cancelada).
    - F3-T04d, estoque (R-0068): `estoque/aplicacao/ajustesDeEstoque.ts` (`definirEstoqueV1`, `ajustarEstoqueV1` e `reporEstoqueV1`), com o evento `EstoqueAjustado`; a reposição vai em lotes de até 400 itens (corrige o estouro acima de 500). A fachada não usa mais o SDK do Firestore.
    - F3-T04e, `definirDepositoPadrao` (R-0069): `estoque/aplicacao/depositoPadrao.ts`, todos os depósitos da lista num lote só (antes, N gravações soltas). O A3 (trocar o padrão realoca o estoque implícito) continua até a F7-T07.
- **F3-T05 · Auth atrás de `plataforma/infra/auth`.** Acaba o `firebase/auth` direto em App, Navbar e Login.
  - Status: concluída (R-0070). Porta `Autenticacao` (`plataforma/aplicacao/autenticacao.ts`), adaptadores `plataforma/infra/auth/{firebase,memoria}.ts`, `AdaptadoresDoApp.autenticacao` no lugar do `contaAtual`, `mensagemDoLogin` com os textos de hoje (SHELL-24). Regras novas no `check:dependencias`: o SDK do Firebase só entra pela infra, e o cliente do Firebase só pela raiz de composição.
- **F3-T06 · Testes de integração no emulador.** Cobrem cada repositório e caso de uso, inclusive concorrência entre dois clientes e uso offline.
  - Status: concluída (R-0072). `npm run test:integracao` (`tests/integracao/`, `vitest.integracao.config.ts`), também no CI. Cada aparelho é um cliente do SDK com cache próprio e a composição real do app, no layout `raiz` (o aceite da F3-T08).
- **F3-T07 · `appVersao` gravado** nas vendas e na auditoria. É um campo novo, que não quebra nada.
  - Status: concluída (R-0071). A versão do build (`0.0.0+<sha>`, `VERSAO_GRAVADA` em `plataforma/config/versao.ts`) vem pela composição (`AdaptadoresDoApp.appVersao`); vai na venda registrada e em cada entrada do `historicoLogs`, a auditoria de hoje. A coleção `Auditoria` (F8) também a terá.
- **F3-T08 · Contexto de empresa e loja e construtor de caminhos** (D-26, D-56, §4.7).
  - `plataforma/tenancy/caminhos.ts` com dois layouts: `raiz` (o de hoje, até a F6) e `empresas` (`Empresas/{empresaId}/…` e `…/Lojas/{lojaId}/…`), só para coleções declaradas.
  - Repositórios criados por contexto (`criarRepositorios({ empresaId, lojaId })`).
  - Completa o `check:caminhos` do `verify` (§4.3): caminho montado fora de `caminhos.ts`, nome de coleção fora da declaração do módulo e `collectionGroup` fora de `Membros`. A versão de base entrou na F0-T09 (R-0018).
  - Aceite: os testes de integração passam no layout `raiz`, no emulador, e o layout `empresas` tem testes de unidade dos caminhos.
  - Status: concluída (R-0059).
    - `plataforma/registros/colecoes.ts`: `declararColecao(escopo, nome, { dono, documento?, nomeNaRaiz? })` e o registro `plataforma.colecoes`, que confere nome em PascalCase, dono e repetição. Cada módulo declara as suas no `modulo.dados.ts` (`ModuloDadosDef.colecoes`); o módulo `origens` ganhou o dele (`Origens`, que na raiz se chama `Eventos`). `app/modulos.ts` junta tudo em `COLECOES_DECLARADAS`.
    - `plataforma/tenancy/caminhos.ts`: `criarCaminhos(layout, contexto, colecoes)` com `colecao`, `documento` e `grupoDeColecoes` (só `empresa/Membros`). O layout `raiz` dá os nomes de hoje e recusa outro contexto que não o da Crodiloja; o layout `empresas` dá `Empresas/{e}/…` e `Empresas/{e}/Lojas/{l}/…`. Os ids passam por `ehIdDeDocumento`.
    - `check:caminhos` completo: SDK fora de `plataforma/infra` (linha de base de 48), `collectionGroup` fora de `grupoDeColecoes` (sem tolerância) e nome de coleção fora das declarações (linha de base nova, 46, toda no `firestoreService.js`).
    - O grafo de módulos saiu do `.dependency-cruiser.cjs` para `scripts/qualidade/grafo.cjs`, e um teste confere que o `dependeDe` dos módulos é igual a ele.
    - Ficam para depois: `criarRepositorios({ empresaId, lojaId })` na F3-T03, que é quando há repositórios (feito em R-0062: `abrirSessao` da raiz de composição); o aceite de integração no layout `raiz` na F3-T06 (feito em R-0072).
- **F3-T09 · Portas e raiz de composição** (D-62).
  - Cria a porta `UnidadeDeTrabalho` em `plataforma/aplicacao`, com os adaptadores Firestore e memória (D-72).
  - Os casos de uso recebem repositórios e provedores por portas. `app/composicao.ts` liga o Firestore no app e implementações em memória nos testes.
  - Armazenamento local atrás de uma porta, com chaves por conta, empresa e loja.
  - Aceite: cada caso de uso tem teste em memória e teste de integração no emulador.
  - Status: concluída (R-0060).
    - Porta `UnidadeDeTrabalho` (`plataforma/aplicacao/unidadeDeTrabalho.ts`): `lote()` com `criar`, `mesclar`, `atualizarParcial` e `incrementar` e `enviar()`, que aplica no cache local na hora e devolve à parte a confirmação do servidor (A6); `emTransacao`, com `ler` e `exigirVersao`, que só grava se o caso de uso devolver sucesso. Valores especiais sem Firebase (`horaDoServidor`, `incremento`, `unirAoArray`) e limite de 500 operações por lote (`lote.grandeDemais`).
    - Portas comuns (`portas.ts`): `ContextoDaSessao`, `Relogio`, `GeradorDeId` e `ContadorDeUso` (sem contagem até a F6). Armazenamento no aparelho (`armazenamentoLocal.ts`) com chaves `{area}:{uid}:{empresaId}:{lojaId}:{nome}` e `apagarDadosDaConta` para a F4-T06.
    - Adaptadores em `plataforma/infra`: Firestore (`unidadeDeTrabalho/firestore.ts`) e memória (`unidadeDeTrabalho/memoria.ts`, com simulação sem rede); relógio, ids de 20 caracteres gerados no aparelho e `localStorage` (`adaptadores.ts`); `fonteDeDados.ts` junta caminhos e Unidade de Trabalho de uma empresa e loja, no layout `raiz` até a F6.
    - `app/composicao.ts` (`criarComposicaoDoApp`, `abrirSessao`) e `app/composicao.firebase.ts` (adaptadores do navegador). Os casos de uso chegam na F3-T04, com os testes em memória; os de integração, na F3-T06.
- **F3-T10 · Eventos de domínio e contribuidores do lote** (D-63, D-69).
  - Catálogo de eventos tipados (`VendaRegistrada`, `VendaEditada`, `VendaCancelada`, `EstoqueAjustado`…), gravados no mesmo lote. Até a F6, no formato de auditoria atual.
  - Registros de contribuidores do lote de venda e de assinantes de eventos, testados com entradas de teste. A primeira entrada real é o resumo diário (F6-T10).
  - Status: concluída (R-0064).
    - `plataforma/dominio/eventos.ts`: `EventoDeDominio` (tipo, versão, id do agregado, dados e `auditoriaV1`, a entrada do histórico de hoje) e `definirEvento`. `plataforma/eventos/registros.ts`: o registro `plataforma.eventos` (chave `Tipo@versao`, com contrato), o de assinantes (`plataforma.eventos.assinantes`), `assinantesSemEvento` e `publicarEventos` (a falha de um assinante não desfaz a operação).
    - Catálogo v1: `VendaRegistrada`, `VendaEditada` e `VendaCancelada` (`vendas/dominio/eventos.ts`) e `EstoqueAjustado` (definição, ajuste, reposição e estorno; `estoque/dominio/eventos.ts`), com os textos de hoje e valores com vírgula. Os módulos os declaram no `modulo.dados.ts` (`ModuloDadosDef.eventos`, opcional) e o `app/modulos.ts` os junta em `EVENTOS_DECLARADOS`.
    - Contribuidores do lote de venda: `vendas/aplicacao/contribuidores.ts` (`vendas.contribuidoresDoLote`, só `criar` e `incrementar`), exportado por `vendas/publico/aplicacao`. A raiz de composição monta os três registros, aceita entradas do app antes de congelar (`registrarExtensoes`) e recusa assinante de evento que não existe. Os casos de uso da F3-T04 gravam os eventos e chamam os contribuidores.
- **Release R2,** com um roteiro curto de teste nos tablets, porque muda a gravação e o uso sem rede. **Adiada pela D-80** (2026-12-10): sai junto com a próxima release.

### F4. Shell do app

**Liberada pelo usuário em 2026-12-10** (R-0073), sem a R2 (D-80). Trabalho de um agente só até a T02; depois, T03, T05, T06, T07 e T08 podem andar em paralelo (AGENTS.md §9). O estado de cada tarefa fica na linha "Status" dela.

**Divisão entre agentes (2026-12-10).** A cota de um agente não cobre a fase inteira. Quem estiver com a fase atualiza esta lista a cada entrega, e a última entrada do REGISTRO diz de onde continuar. Nenhuma tarefa fica pela metade: se a cota não der para uma tarefa inteira, o agente para antes de começá-la.
- **1º agente** (R-0073 em diante): fichas (R-0073), T01.a → T01.c → T01.b → T01.d → T02; a T03, se sobrar cota. A T01.c veio antes da T01.b porque validar a origem salva (M15) precisa saber se a lista já carregou, o que só as stores da T01.c dizem.
- **Próximo agente:** o que sobrar da lista acima; depois T03 ∥ T05 ∥ T06 ∥ T07 ∥ T08 (com executores, pelo §9, se quiser) e a T04 por último. A release (R2 + R3) só sai quando necessária ou pedida (D-80), e então inclui a criação do `Sistema/app` na produção (§6).
- **Andamento:** fichas concluídas (R-0073); T01.a concluída (R-0074); T01.c concluída (R-0075); T01.b concluída (R-0076); T01.d concluída (R-0077): **F4-T01 concluída**. T02.a concluída (R-0078); T02.b concluída (R-0079); T02.c concluída (R-0080); T02.d concluída (R-0081): **F4-T02 concluída**. T03.a concluída (R-0082); T03.b concluída (R-0083); T03.c concluída (R-0084); T03.e concluída (R-0085). T03.d1 concluída (R-0086); T03.d2 concluída (R-0087): **F4-T03 concluída**. T05.a concluída (R-0088); T05.b concluída (R-0089): **F4-T05 concluída**. T07.a concluída (R-0090); T07.b concluída (R-0091); T07.c concluída (R-0092): **F4-T07 concluída**. T08.a concluída (R-0093); T08.c concluída (R-0094); T08.b concluída (R-0095); T08.d concluída (R-0096): **F4-T08 concluída**. T06.a concluída (R-0097); T06.b concluída (R-0098): **F4-T06 concluída**. T04 concluída (R-0099): **F4-T04 concluída** e **F4 concluída**.

**Decisões de implementação da F4** (técnicas, desta revisão):
- **Stores:** Zustand, com stores *vanilla* (`zustand/vanilla`) criadas pela raiz de composição da sessão e descartadas com ela (D-72); os componentes leem por seletores (`useStore(store, seletor)`). A store de um módulo fica no `ui/` dele e sai pelo `publico/ui`; quem a liga aos repositórios é o `app/` (a `ui` não importa `infra`, §4.3). Até a F5, as stores das coleções guardam o formato que as telas antigas recebem hoje (`ouvirParaTelaV1`), e os contêineres repassam as mesmas props; as telas novas da F5 passam a usar o `ouvir` com os tipos do domínio (substituída pela D-82: a troca fica para a F6-T02).
- **Rotas:** React Router no modo declarativo (`BrowserRouter`), com as seções carregadas por `React.lazy` na F4-T04. **Revisto no R-0078:** o modo *data* (`createBrowserRouter`) custava 30 kB com gzip contra 13 kB do declarativo, e o app não usa *loaders* (os dados vêm das stores da sessão). O Hosting já reescreve tudo para o `index.html`. As seções da loja (PDV, Vendas, Produtos e Preços) ficam montadas depois da primeira visita, escondidas com o `<Activity>` do React 19.2: trocar de seção não perde o estado (M7) sem que cada tela antiga precise guardar o próprio estado numa store. As abas internas de Produtos e Preços viram sub-rotas, e a tela antiga recebe a aba e a troca pelas props.
- **Mudanças visíveis previstas** (com o checklist e a matriz atualizados em cada tarefa): a seção aberta fica na URL e volta depois de recarregar (SHELL-10; M7, D-24); trocar de seção preserva carrinho, filtros e formulários (M7); a origem e o depósito salvos são validados (M15); Toast e Confirm em fila (M20). As chaves antigas do aparelho (`crodiloja_event_id`, `crodiloja_selected_deposit`) passam uma vez para as chaves com conta, empresa e loja; o tema continua por aparelho (`crodiloja_theme`), porque o login e o script anti-flash o leem antes de haver conta (SHELL-06, SHELL-07).
- **VersionGate:** sem o documento `Sistema/app`, ou sem rede, não bloqueia (a venda sem rede continua, A6). Criar o documento na produção é escrita (§6) e vai junto com a release.

- **F4-T01 · Stores.**
  - Sessão, montada pela raiz de composição da sessão (D-72): conta, empresa e loja atuais e permissões efetivas. Até a F6, as participações vêm de um adaptador v1 fixo: as 3 contas, com os papéis da D-70.
  - A origem atual validada fica na store do módulo de origens. Corrige A5 e M15.
  - Coleções com seletores: um listener por coleção para o app todo.
  - Carrinho persistido por conta, empresa e loja (D-24).
  - Status: concluída (R-0074 a R-0077), em quatro subtarefas.
  - **Ficha.** Depende da F3. MAPA: `App.jsx` 25-54, 92-123 e 132-137; `ProdutosManager.jsx` 192-277 (depósito salvo); `PDVView.jsx` 415-508 (carrinho); `state/sessao`. IDs: A5, M15, D-24, D-47, D-70, D-72; SHELL-03 a SHELL-05, PDVCAR-*, DADOS-09. Fora: rotas (T02), providers (T03), escolha de loja e troca de conta (T06). Subtarefas, cada uma com commit e registro:
    - **T01.a · Sessão.** `zustand` (versão exata). Porta `Participacoes` (`plataforma/aplicacao/participacoes.ts`: participações da conta e se é admin da plataforma) com o adaptador v1 fixo (`plataforma/infra/participacoesV1.ts`: os 3 UIDs que já estão no `firestore.rules`, sem e-mail; `mar…` titular, `cro…` gerente da empresa, `eri…` admin, D-70) e o de memória. Store da sessão (`plataforma/ui/sessao/`: conta, empresa, loja, `Ator` e `pode(acao)`), aberta pela raiz de composição da sessão. Aceite: testes de unidade da porta, do adaptador e da store; as 3 contas podem todas as ações da tela de hoje (nada muda para elas). Status: concluída (R-0074). `ComposicaoDoApp.entrarNaLoja(conta, { empresaId, lojaId })` resolve as participações e abre a sessão com o ator; `abrirSessao(conta, onde, ator?)` (sem ator: sem acesso) fica para os testes de integração. `ComposicaoDaSessao.sessao` é a store. O `App.jsx` abre a sessão por `abrirSessaoDaConta` e a fornece pelo `ProvedorDaSessao`; quem não participa entra sem acesso, como hoje (DADOS-09), até o gate da T06.
    - **T01.b · Origem e depósito atuais.** Store da origem atual em `modulos/origens/ui` (chave `origens:{uid}:{e}:{l}:atual`), validada contra a lista: sem valor ou com uma origem que não existe mais, cai na 1ª em A-Z (SHELL-04, SHELL-05; corrige M15). O mesmo para o depósito selecionado de Produtos, em `modulos/estoque/ui`. Migração única das chaves antigas. Aceite: teste que falhava antes (origem salva excluída) e E2E de SHELL-04 e SHELL-05 ajustados para a chave nova. Status: concluída (R-0076). Mecanismo comum `criarSelecaoValidada` (`plataforma/ui/dados/selecao.ts`): confere o id guardado a cada mudança da lista, só depois que ela carregou, e guarda o substituto (o A5 vira um caso dele). `migrarChaveAntiga` (`plataforma/aplicacao/armazenamentoLocal.ts`). `ComposicaoDaSessao.selecoes` (`origemAtual` e `depositoSelecionado`); o `ProdutosManager` recebe o depósito por props.
    - **T01.c · Coleções.** Uma store por coleção (`EstadoDaLeitura`: carregando, pronto e erro), no `ui/` do módulo dono, ligada aos repositórios pela raiz de composição da sessão; o aviso fixo do M8 (um por código de erro) passa para o shell. O `App.jsx` deixa de ter os 9 `useState` e os 9 `subscribe*`, e as telas antigas recebem as mesmas props por contêineres. Aceite: E2E inteiro verde; um listener por coleção (teste de unidade com o leitor em memória). Status: concluída (R-0075). Store genérica `criarStoreDeColecao` (`carregada`, `valor` e `erro`, sem apagar o valor no erro) e `useValores` em `plataforma/ui/dados/`; `ui/stores.ts` e `publico/ui` nos 7 módulos; `app/colecoesDaSessao.ts` cria as stores com a sessão (`ComposicaoDaSessao.colecoes`) e as liga aos repositórios (`ligarColecoes`). Os `subscribe*` saíram da fachada. O teste do M8 foi para `app/colecoesDaSessao.test.ts`, com o Firestore simulado.
    - **T01.d · Carrinho.** O carrinho do PDV numa store da sessão, persistida em `pdv:{uid}:{e}:{l}:carrinho` e validada na leitura (D-24, SHELL-10): sobrevive à troca de seção e ao recarregamento. Aceite: teste de unidade da store e E2E (recarregar mantém o carrinho; trocar de conta não mostra o carrinho da outra). Status: concluída (R-0077). `criarCarrinhoDaSessao` (`modulos/vendas/ui/carrinho.ts`), validado na leitura (`ehRascunhoDoCarrinho`, versão 1), em `ComposicaoDaSessao.carrinho`; o PDV usa `useParteDoCarrinho` no lugar dos 4 `useState` e reprecifica uma vez quando os produtos chegam (carrinho restaurado). A troca de conta é coberta pelo teste de unidade (chave por conta); o E2E da troca de conta fica com a T06.
- **F4-T02 · Router com rotas lazy.**
  - Status: concluída (R-0078 a R-0081), em quatro subtarefas.
  - Rotas da loja, sob `/e/{empresaId}/l/{lojaId}/`: `pdv`, `vendas`, `produtos/{lista,estoque,categorias,colecoes}` e `precos/{origens,promocoes,pagamentos}`. Cada módulo declara as próprias rotas (F4-T08).
  - Fora da loja: `/login` e `/escolher` (empresa e loja).
  - O botão voltar do Android funciona.
  - O estado das telas é preservado (M7).
  - **Ficha.** Depende da T01. Cria `app/router.tsx`, `app/main.tsx`, `app/App.tsx` e `app/layout/AppShell.tsx`; o `App.jsx` e o `main.jsx` antigos saem (MAPA `main.jsx` 1-10, `App.jsx` 124-281, `ProdutosManager.jsx` 801-940, `RegrasPrecoView.jsx` 306-486). `react-router` (versão exata). `/` e `/escolher` levam à loja da sessão (a escolha de verdade é da T06); rota desconhecida volta para o PDV. IDs: M7, D-24; SHELL-10, SHELL-11, SHELL-18, PROD-01, REGRAS-*. Aceite: E2E de navegação (seção na URL, recarregar, voltar do navegador e estado preservado ao trocar de seção) e o E2E antigo verde. Subtarefas, cada uma com commit e registro:
    - **T02.a · Rotas e URL.** `react-router` 8.5.4 (exata), `BrowserRouter` em `app/router.tsx`; `app/rotas.ts` (texto dos caminhos, sem React: `lerRota`, `caminhoDaSecao`, `destinoDaRota`, aba ↔ seção). O shell (`App.jsx`) lê a seção da URL e a troca de aba navega; sem conta, tudo leva a `/login`; com a sessão, `/`, `/login`, `/escolher`, caminho desconhecido ou de outra loja levam ao PDV da loja da sessão. Status: concluída (R-0078). Ficou para a T02.d: mover `main.jsx` e `App.jsx` para `app/main.tsx`, `app/App.tsx` e `app/layout/AppShell.tsx`; o login aberto por um link profundo cai no PDV, não na seção pedida; o voltar do navegador não reexibe o header escondido (só a troca de aba o faz, como antes).
    - **T02.b · Seções mantidas.** As 4 seções ficam montadas depois da 1ª visita, com o `<Activity>` (M7: filtros e formulários sobrevivem à troca de seção). Aceite: E2E de estado preservado ao trocar de seção. Status: concluída (R-0079). No `App.jsx`: a lista `visitadas` (estado derivado durante o render) e um `<Activity mode>` por seção; os efeitos de uma seção escondida são desligados e voltam ao reexibi-la.
    - **T02.c · Sub-rotas.** Sub-rotas das abas de Produtos (`ProdutosManager.jsx` 801-940: `produtos/{lista,estoque,categorias,colecoes}`) e de Preços (`RegrasPrecoView.jsx` 306-486: `precos/{origens,promocoes,pagamentos}`), com a aba recebida e trocada pelas props. Aceite: E2E das sub-rotas (recarregar mantém a aba interna; voltar troca de aba interna) e o E2E antigo verde. Status: concluída (R-0080). `SUBSECOES`, `abaInternaDaSub` e `subDaAbaInterna` em `app/rotas.ts`; o shell guarda a última aba interna de cada seção (`subs`) e volta a ela ao trocar de seção.
    - **T02.d · Shell em `app/`.** `main.tsx`, `App.tsx` e `layout/AppShell.tsx` em `src/app/` (saem `src/main.jsx` e `src/App.jsx`, MAPA `main.jsx` 1-10 e `App.jsx` 124-281), em TypeScript, sem mudar o comportamento. Aceite: E2E inteiro verde. Fecha a F4-T02. Status: concluída (R-0081). `App.tsx` (conta, sessão, tema, carregamento, login e destino da rota) e `layout/AppShell.tsx` (barra, seções e modais); as telas antigas passam por `layout/telasAntigas.ts`, que as expõe com props sem conferência de tipos até a F5.
- **F4-T03 · Providers.**
  - Status: concluída (R-0082 a R-0087), em cinco subtarefas (a T03.d em duas partes).
  - Toast e Confirm com fila (M20).
  - Tema.
  - ErrorBoundary por rota.
  - VersionGate, lendo `Sistema/app` (D-44). Criar esse documento em produção antes da R3 exige confirmação.
  - Estado de conexão.
  - **Ficha.** Depende da T02. Cria `app/providers/{Tema,Toast,Confirm,Conexao}Provider.tsx` e `app/gates/{VersionGate,ErrorBoundary}.tsx`; a fachada `toast`/`confirmDialog` das telas antigas passa a chamar os providers (MAPA `ConfirmModal.jsx` 4-24, `ToastContainer.jsx` 5-24, `App.jsx` 55-82). A plataforma declara `global/Sistema` e o repositório de leitura de `Sistema/app` fica em `plataforma/infra`. IDs: M20, D-44; SHELL-06 a SHELL-09, SHELL-13, COMUM-*. Aceite: teste do M20 que falhava antes; VersionGate testado com versão menor, igual, documento ausente e sem rede. Subtarefas, cada uma com commit e registro (R-0082):
    - **T03.a · Confirm em fila (M20).** Fila pura em `plataforma/ui/confirmacao/fila.ts` (`pedir`, `atual`, `responder`, `assinar` e `temDialogo`); o `confirmDialog` e o `ConfirmModal` antigos passam a usá-la. Aceite: teste do M20 que falhava antes. Status: concluída (R-0082).
    - **T03.b · Tema e toasts.** `ThemeProvider` (tema por aparelho, `crodiloja_theme`) e a fila de toasts atrás da fachada `toast` (MAPA `App.jsx` 55-82, `ToastContainer.jsx` 5-24). Status: concluída (R-0083). `app/providers/{TemaProvider.tsx,tema.ts}` (`useTema`); store `plataforma/ui/avisos/toasts.ts` (`criarAvisos`, com o agendador injetável).
    - **T03.c · ErrorBoundary** por seção, com o erro registrado no console até a F8 (`ErrosApp`). Status: concluída (R-0084). `app/gates/ErrorBoundary.tsx`, em volta de cada seção no `AppShell`; item novo SHELL-28.
    - **T03.d · VersionGate.** `global/Sistema` declarada pela plataforma, regras com teste, repositório de leitura de `Sistema/app` em `plataforma/infra` e o gate (versão menor, igual, documento ausente e sem rede). Em duas partes:
      - **d1 · Leitura.** Status: concluída (R-0086). `plataforma/modulo.dados.ts` (`COLECAO_DO_SISTEMA`, `DOCUMENTO_DO_APP`, `COLECOES_DA_PLATAFORMA`, somadas em `COLECOES_DECLARADAS`); porta `RepositorioDoSistema` (`plataforma/aplicacao/sistema.ts`); `criarRepositorioDoSistema` (`plataforma/infra/sistema/repositorio.ts`) pelo leitor da sessão; `ComposicaoDaSessao.sistema`; regra de leitura de `Sistema/app` para qualquer conta logada.
      - **d2 · Gate.** Comparação de versões e `app/gates/VersionGate.tsx` (bloqueia com "Atualizar agora" só com versão menor que a mínima, com rede; documento ausente, erro ou sem rede não bloqueiam). Status: concluída (R-0087). `compararVersoes` e `decidirVersao` em `plataforma/aplicacao/sistema.ts`; o gate fica no `App.tsx`, em volta do `AppShell`, com a sessão aberta; item novo SHELL-29. Na F4-T06, com a escolha de loja, ele sobe para antes dela (D-44).
    - **T03.e · Estado de conexão** (`ConexaoProvider`). Status: concluída (R-0085). `app/providers/{ConexaoProvider.tsx,conexao.ts}` (`useConexao`), no `router.tsx`; só o ponto de encaixe, sem consumidor ainda (o VersionGate da T03.d e o aviso de sem conexão da F5).
- **F4-T04 · Code splitting.**
  - Chunks separados para Firebase e React, e um por rota.
  - Depois do login, o app carrega antes os arquivos de todas as rotas, para elas abrirem sem rede. Se a carga de uma rota falhar depois de um deploy, a página recarrega uma vez.
  - Orçamento de tamanho verificado no CI.
  - **Ficha.** Depende de todas as outras tarefas da F4. Altera `vite.config.js` (`manualChunks`) e `.size-limit.json`: o `check:bundle` passa a medir o JavaScript da abertura, com a meta de 250 kB (D-79, DoD-16), e um limite por rota. Aceite: E2E sem rede depois do login abre todas as seções; teste da recarga única.
  - Status: concluída (R-0099). No Vite 8 (Rolldown), os blocos fixos vêm de `build.rolldownOptions.output.codeSplitting.groups` (`firebase` com o núcleo e o Auth, `firestore` e `react`), no lugar do `manualChunks`. O login baixa só a entrada, o React e o Auth (119,7 kB com gzip); o Firestore, os gates e o shell vêm depois do login (`app/AppDaConta.tsx`, por `React.lazy`), e cada seção antiga num bloco, precarregado depois do login (`app/layout/telasAntigas.ts`). Recarga única por versão em `app/recarga.ts`. O orçamento passou para `.size-limit.mjs`, que lê o manifesto do build: abertura, depois do login, cada seção e o total. Item novo SHELL-32.
- **F4-T05 · Componentes extraídos.** Navbar, seletor de origem e Login.
  - Status: concluída (R-0088 e R-0089), em duas subtarefas.
  - **Ficha.** Depende da T02 (e usa os providers da T03, se já existirem). Cria `app/layout/{Navbar,SeletorOrigem}.tsx` e a tela de login no módulo novo `modulos/equipe/ui` (só `ui/` e `publico/ui` por ora); saem `Navbar.jsx` e `Auth/LoginScreen.jsx` (MAPA: linhas da Navbar e do Login). Sem mudança visível. IDs: SHELL-15 a SHELL-27. Aceite: E2E do shell verde. Subtarefas, cada uma com commit e registro:
    - **T05.a · Barra e seletor de origem.** Status: concluída (R-0088). `app/layout/{Navbar,SeletorOrigem}.tsx`; o tema vem do `useTema` (o `AppShell` não recebe mais `theme`); sai `components/Navbar.jsx`.
    - **T05.b · Login.** `modulos/equipe/ui/TelaDeLogin.tsx` (só `ui/` e `publico/ui`); sai `components/Auth/LoginScreen.jsx`. Status: concluída (R-0089). A tela recebe `entrar`, `versao`, `tema` e `alternarTema` por props (a `ui` de um módulo não importa `app/` nem `plataforma/config`).
- **F4-T06 · `EmpresaLojaGate` e escolha de empresa e loja** (§4.6, §4.7).
  - Até a F6 existe só a empresa `crodiloja`, com a loja `principal`, no layout raiz.
  - Quando outra conta entra no aparelho, o cache local é apagado antes de carregar dados, e só sem envios pendentes (§4.6). Teste E2E: uma venda sem rede seguida de troca de conta não se perde. Status: concluída (R-0097 e R-0098).
  - **Ficha.** Depende da T02. Cria `app/gates/EmpresaLojaGate.tsx` e a tela `/escolher`; a sessão (T01.a) passa a ser aberta e descartada pelo gate, e `composicao.firebase.ts` perde o `sessaoDaContaAtual` (a fachada recebe a sessão do gate). Apagar o cache exige `waitForPendingWrites`, `terminate` e `clearIndexedDbPersistence` e recriar o cliente do Firebase, hoje criado uma vez em `plataforma/infra/firebase/cliente.ts`: o cliente passa a ser criado pela raiz de composição e pode ser descartado. Sem rede com envio pendente, a troca é bloqueada com aviso. Também apaga as chaves locais da conta anterior (`apagarDadosDaConta`). Subtarefas, cada uma com commit e registro:
    - **T06.a · Gate, escolha e "sem acesso".** Status: concluída (R-0097). `app/gates/EmpresaLojaGate.tsx` (abre e descarta a sessão), `entrada.ts` (`decidirEntrada`, última loja lembrada no aparelho por conta) e `TelasDoGate.tsx` (escolha em `/escolher`, "Sem acesso", falha ao ler as lojas). `lojasAcessiveis` e o campo opcional `lojasPorEmpresa` nas participações (v1: `crodiloja: [principal]`); `ComposicaoDoApp.lojasDaConta` e `ComposicaoDoApp.sistema`, pelo leitor global (`criarCaminhosGlobais`), para o `VersionGate` ficar antes da escolha. A fachada recebe a sessão por `app/sessaoAtiva.ts`; saíram `abrirSessaoDaConta`, `sessaoDaContaAtual` e `useSessaoDaConta`. Item novo SHELL-30.
    - **T06.b · Troca de conta no aparelho.** O cliente do Firebase passa a ser criado pela raiz de composição e pode ser descartado; ao entrar uma conta diferente da última do aparelho, `terminate` e `clearIndexedDbPersistence` e um cliente novo, antes de carregar dados, e `apagarDadosDaConta` da anterior. A saída espera os envios pendentes (`waitForPendingWrites`) e, sem rede com envio pendente, é bloqueada com aviso. E2E: uma venda sem rede seguida de troca de conta não se perde. Status: concluída (R-0098). Porta `CacheDoAparelho` e `prepararContaNoAparelho` em `plataforma/aplicacao/aparelho.ts`, adaptador em `plataforma/infra/firebase/cacheDoAparelho.ts`, `criarFirestore()` no cliente; o `App.tsx` prepara o aparelho antes dos gates e a saída fica em `app/sair.ts`; item novo SHELL-31.
- **F4-T07 · Textos e formatação** (D-67, E-23).
  - `t()`, o catálogo pt-BR e os textos do shell. Cada tela da F5 move os próprios textos.
  - `plataforma/config/marca.ts`, com o nome do sistema (D-66).
  - Moeda, número e data formatados pela localidade da loja.
  - **Ficha.** Independente das outras (só os textos do shell dependem da T05). `plataforma/i18n/{t,catalogo.pt-BR,formatacao}.ts`; os textos de `plataforma/i18n/erros.ts` entram no catálogo. Localidade fixa `pt-BR`, `BRL`, `America/Sao_Paulo` até o perfil da loja existir (F6). MAPA `public/logoCrodiloja.svg`. Sem mudança visível. Subtarefas, cada uma com commit e registro:
    - **T07.a · `t()` e catálogo.** Status: concluída (R-0090). `plataforma/i18n/{t,catalogo.pt-BR}.ts` (`t`, `criarTradutor`, `preencher`, `temTexto`); os textos de erro viraram as chaves `erro.<código>` do catálogo, e `erros.ts` os lê de lá (`TEXTOS_DOS_ERROS` continua exportado).
    - **T07.b · Formatação.** `plataforma/i18n/formatacao.ts`: moeda, número e data pela localidade (fixa `pt-BR`, `BRL`, `America/Sao_Paulo` até a F6). Status: concluída (R-0091). `criarFormatacao(localidade)` e `formatacao` (a padrão): moeda, número, percentual, data e data e hora. Nenhuma tela usa ainda; na troca (F5), cuidado com o espaço fixo depois do "R$" e o separador de milhares, que as telas antigas não têm.
    - **T07.c · Marca e textos do shell.** `plataforma/config/marca.ts` (D-66) e os textos do shell (carregamento, login, barra, gates) pelo `t()`. Status: concluída (R-0092). `MARCA` (nome, descrição e logo) em `App.tsx` e `Navbar.tsx`; a `TelaDeLogin` a recebe por propriedade (a `ui` de um módulo não importa `plataforma/config`). Chaves `shell.*` e `login.*` no catálogo; nenhum texto mudou.
- **F4-T08 · Registro de módulos e teste de extensibilidade** (D-62, D-63, DoD-27).
  - `app/modulos.ts` com o `ModuloDef` de cada módulo: rotas, menus, ações, recursos e coleções.
  - `PermissaoGate` e `RecursoGate`.
  - O módulo de exemplo de `tests/extensao/` nasce aqui e ganha um caso a cada registro novo.
  - **Ficha.** Depende da T02. `ModuloUiDef` em `plataforma/registros/modulo.ts`; um `modulo.ui.ts` por módulo com tela (rotas e itens de menu); as ações saem de `plataforma/acesso` para o `modulo.dados.ts` de cada módulo (a plataforma fica só com o mecanismo e os grupos); o router e a Navbar leem os registros. `app/gates/{PermissaoGate,RecursoGate}.tsx`. Aceite: `tests/extensao/` registra rota, menu, ação, recurso, coleção, contribuidor do lote, slot e assinante, sem editar `modulos/`. Subtarefas, cada uma com commit e registro:
    - **T08.a · `PermissaoGate` e `RecursoGate`.** Status: concluída (R-0093). `app/gates/{PermissaoGate,RecursoGate}.tsx` (`acao` ou `recurso`, `children` e `senao`); a store da sessão ganhou `recursos` (padrão: os do `PLANO_INTERNO` até a F6), o seletor `temRecursoNaSessao` e o hook `useRecurso`. Nenhuma tela usa ainda.
    - **T08.b · `ModuloUiDef` e `modulo.ui.ts`.** `plataforma/registros/modulo.ts` ganha o `ModuloUiDef` (rotas e itens de menu); um `modulo.ui.ts` por módulo com tela, registrado em `app/modulos.ts`; o router e a Navbar leem o registro em vez das listas fixas de `app/rotas.ts` e `app/layout/Navbar.tsx`. Sem mudança visível (o E2E confere). Status: concluída (R-0095). `SecaoDef<Componente>` e `ModuloUiDef<Componente>` (genéricos: o registro não conhece o React) e `montarSecoes`; `modulo.ui.ts` em vendas (`pdv`, `vendas`), catalogo (`produtos`) e precificacao (`precos`); `app/modulos.ui.ts` (separado do `modulos.ts`, que os scripts carregam sem React). Uma seção com `Tela` é montada pelo AppShell; as de hoje passam pelo adaptador `telaAntiga` do AppShell até a F5.
    - **T08.c · Ações nos módulos.** As ações saem de `plataforma/acesso` para o `modulo.dados.ts` de cada módulo; a plataforma fica só com o mecanismo e os grupos. Status: concluída (R-0094). `ModuloDadosDef.acoes`; a plataforma ficou com o mecanismo, os grupos, `montarAcoes` e as 13 ações dela (`ACOES_DA_PLATAFORMA`: assinatura, lojas, equipe, auditoria, perfil, tema e custo); `app/modulos.ts` monta o `ACOES_DECLARADAS`, que a raiz de composição passa à store da sessão. Os testes que precisam da lista inteira foram para `tests/unidade/{acesso,participacoes}.test.ts`.
    - **T08.d · `tests/extensao/`.** O módulo de exemplo registra rota, menu, ação, recurso, coleção, contribuidor do lote, slot e assinante, sem editar `modulos/` (DoD-27). Status: concluída (R-0096). `criarComposicaoDoApp` recebe a lista de módulos de dados (padrão: a do app) e deriva dela coleções, eventos e ações (`app/modulos.ts`: `colecoesDosModulos`, `eventosDosModulos`, `acoesDosModulos`), recusando lista com problema. `tests/extensao/` (no `vitest`): rota e menu, coleção, contribuidor do lote e assinante (numa venda em memória), ação e recurso (pelos gates), slot, fonte de alerta e tipo de promoção. A fonte de alerta e o slot usam o mecanismo da plataforma: nenhum módulo declara slots nem o app monta fontes ainda.
- **Release R3,** adiada pela D-80: sai com a R2 quando for necessária ou pedida.

### F5. Kit de UI e quebra dos god components (sem mudar comportamento)

As capturas "antes" são tiradas no começo da F5, a partir da R3. Cada tarefa troca a rota para a tela nova, apaga os arquivos antigos dela e move os próprios textos e cores para o catálogo e os tokens. Os arquivos grandes seguem a divisão do §7.0.

**Liberada pelo usuário em 2026-12-11** (R-0100), sem a R3 (D-80), com a D-81 (capturas locais, um agente só, `axe-core` e o dinheiro escrito como hoje) e a D-82 (as telas continuam no formato de hoje até a F6-T02). O estado de cada tarefa fica na linha "Status" dela.

**Divisão entre agentes (2026-12-11).** Um agente só, em sequência (D-81). **Revista no R-0113:** o usuário pediu a F5 inteira de uma vez, e a T05 e a T06 não dividem arquivos de tela; depois do registro de abas (R-0113), a T06 vai para um executor num worktree (AGENTS.md §9: `agente/f5-t06`, emulador próprio, entrada pendente), e o coordenador faz a T05, integra a T06 e faz a T08. Cada tarefa vai num commit só. A cota de um agente não cobre a fase inteira: quem estiver com a fase atualiza o andamento a cada entrega, e a última entrada do REGISTRO diz de onde continuar. Nenhuma tarefa fica pela metade: se a cota não der para uma subtarefa inteira, o agente para antes de começá-la.
- **Ordem:** T01.a → T01.b → T02.a → T02.b → T02.c → T02.d → T07 → T03.a → T03.b → T04.a → T04.b → T05.a → T05.b → T05.c → T05.d → T05.e → T06.a → T06.b → T06.c → T06.d → T08. As Origens (T07) vêm antes das seções porque o modal é o menor arquivo e é aberto pelo shell e por Preços.
- **Andamento:** fichas (R-0100); T01.a concluída (R-0101); T01.b concluída (R-0102): **F5-T01 concluída**. T02.a concluída (R-0103); T02.b concluída (R-0104); T02.c concluída (R-0105); T02.d concluída (R-0106): **F5-T02 concluída**. T07 concluída (R-0107): **F5-T07 concluída**. T03.a concluída (R-0108); T03.b1 concluída (R-0109); T03.b2 concluída (R-0110): **F5-T03 concluída**. T04.b concluída (R-0111), antes da T04.a; T04.a concluída (R-0112): **F5-T04 concluída**. Registro de abas da T05.a e da T06.a (R-0113). T05 concluída (R-0114): **F5-T05 concluída**. T06 concluída (R-0115, pelo executor `agente/f5-t06`): **F5-T06 concluída**. T08 concluída (R-0116): **F5-T08 concluída. F5 concluída** (2026-12-14); falta a R4 com a UAT, que sai com a próxima release (D-80).

**Decisões de implementação da F5** (técnicas, desta revisão):
- **Sem redesenho (D-66):** a tela nova reproduz a antiga. O `npm run test:visual` compara cada tela com a captura "antes"; uma diferença aceita (bug corrigido ou acessibilidade) é explicada no REGISTRO, e a captura daquela tela é refeita no mesmo commit.
- **Estilo:** CSS Modules ao lado do componente (`Nome.module.css`), só com `var(--…)` dos tokens; tokens, base e temas em `plataforma/ui/estilos/`. `style={{}}` só com propriedades customizadas (`'--x': valor`) para valores calculados. O `check:estilos` (novo, no `verify`) conta, por arquivo, os `style={{}}` com outras propriedades e as cores literais fora de `plataforma/ui/estilos/`, com uma lista de exceções que só diminui e termina vazia na T08 (DoD-13).
- **Onde ficam:** componentes base em `plataforma/ui/componentes/`, hooks genéricos em `plataforma/ui/hooks/`; cada tela no `ui/` do módulo dono (§4.2 e a equivalência do MAPA: `features/pdv` e `features/vendas` → `modulos/vendas/ui`; produtos, categorias e coleções → `modulos/catalogo/ui`; estoque e depósitos → `modulos/estoque/ui`; as abas de Preços → `modulos/{precificacao,promocoes,pagamentos}/ui`; origens → `modulos/origens/ui`). Componente com até 300 linhas, hook e estilo com até 400.
- **Dados das telas (D-82):** cada módulo tipa o formato de hoje (`dominio/telaV1.ts`) e expõe no `publico/ui` o provedor e os hooks das suas stores (`useProdutos`, `useOrigens`…); o `app/` monta os provedores com as stores da sessão. A tela nova é a `Tela` da seção no `modulo.ui.ts` e não recebe props do `AppShell`; os contêineres do `AppShell` (`telaAntiga`) somem com a última seção antiga.
- **Abas de vários módulos:** Produtos (catálogo e estoque) e Preços (precificação, promoções e pagamentos) têm abas desenhadas por módulos diferentes. Cada módulo declara as suas abas no `modulo.ui.ts` (`AbaDef`, R-0113: seção, sub, ordem, rótulo, a coleção da contagem e a tela sob demanda), e o `app/` monta as abas de cada seção, como já monta as seções (§4.8; D-73: nenhum módulo importa um que esteja acima dele).
- **Textos:** cada tela move os seus para o catálogo, com chaves `<modulo>.<tela>.*`. Dinheiro por `formatarReaisV1` (D-81).
- **E2E:** os seletores dos testes de caracterização (textos, títulos e papéis) continuam valendo; um caso só muda por um bug corrigido ou uma decisão, como nas fases anteriores.

- **F5-T01 · Tokens e capturas.** Em duas subtarefas, cada uma com commit e registro:
  - **T01.a · Capturas "antes" e `test:visual`** (D-81). `playwright.visual.config.ts`, `tests/visual/` (as telas, com o relógio fixo e os dados de `tests/e2e/suporte/dados.ts` gerados na mesma data; a versão do app mascarada) e o script `test:visual`. Telas: login; PDV vazio e com carrinho; venda registrada; Vendas; editar venda; Produtos (lista, formulário, estoque, reposição, depósitos, categorias e coleções); Preços (origens, regra, promoções, promoção e pagamentos); Origens. Cada uma nos temas claro e escuro e nos três layouts. Aceite: duas execuções seguidas sem diferença. Sem mudança no app. Status: concluída (R-0101). 22 testes, 134 capturas (67 por tema); até 100 pixels de diferença por captura contam como ruído (o fundo desfocado dos modais), e o aviso da venda registrada é esperado sumir antes da captura.
  - **T01.b · Tokens, base, breakpoints e temas.** `plataforma/ui/estilos/{tokens.css,base.css,temas.ts}` (sai o `src/index.css`; MAPA "Estilos"): escalas de z-index, espaço, raios, sombras e fonte; cores semânticas (sucesso, alerta, perigo, informação), de coleção e de texto sobre a cor primária; temas claro e escuro. `plataforma/config/breakpoints.ts` (os pontos de hoje, num lugar só, com um teste que confere as `@media` dos CSS). Temas por loja (D-53): as opções de cor como dados e `aplicarTemaDaLoja`, só com a opção `padrao` até o perfil da loja existir (F6). `check:estilos` no `verify`, com a linha de base. Aceite: `test:visual` sem diferença; testes de unidade dos breakpoints e do tema. Status: concluída (R-0102). Os 49 tokens não mudaram; a paleta nova é de canais RGB (`rgb(var(--rgb-verde) / 0.15)`), para as telas trocarem as cores literais com transparência sem mudar o visual. `check:estilos`: 1.326 na linha de base. Os tokens mantêm o visual atual, sem redesenho (D-66): o layout novo vem depois e troca só tokens e componentes. Cada tela troca as próprias cores literais na sua tarefa.
- **F5-T02 · Componentes base** (DoD-20). Cada um com teste de componente e axe (`axe-core`), sem violação séria ou crítica. Em quatro subtarefas:
  - **T02.a · Modal e diálogos.** `Modal` (portal, `role="dialog"`, `aria-modal`, foco preso, ESC empilhado e devolução do foco) e `useEscapeKey` com a pilha; `ConfirmDialog` e `Toast`, no lugar de `Common/ConfirmModal.jsx` e `Common/ToastContainer.jsx` (MAPA `ConfirmModal.jsx` 25-180 e `ToastContainer.jsx` 25-140). As funções `confirmDialog` e `toast` das telas antigas continuam, agora em `plataforma/ui`, até a T08. IDs: COMUM-*, M20. Status: concluída (R-0103). O painel é um `<dialog open>` (o `role="dialog"` num `div` é barrado pelo lint), com o estilo do navegador zerado por `:where`; `axe-core` 4.14.1 e o apoio `tests/suporte/axe.ts`, que um teste em `src/` pode importar (regra nova do dependency-cruiser). As fachadas `toast` e `confirmDialog` ficaram como funções de `plataforma/ui`, sem provider nem hook: as filas já são únicas para o app.
  - **T02.b · Campos e controles.** `Button`, `Field`, `SearchInput`, `CurrencyInput` (máscara de hoje, `mascararCentavosV1`), `PercentInput`, `ToggleSwitch`, `SegmentedControl`, `Tabs`, `AdjustmentField`, `Badge`, `KpiCard`, `EmptyState` e `Spinner`, com as variantes que as telas de hoje usam. Status: concluída (R-0104). Nenhuma tela os usa ainda: cada tela os adota na sua tarefa, com a comparação das capturas. As abas e o "% | R$" continuam botões (`aria-pressed`, num `<fieldset>` com nome), porque os testes de caracterização os acham como botão; a chave é um botão com `role="switch"`. O `CurrencyInput` e o `AdjustmentField` guardam o texto no formato de hoje (D-82); o `Spinner` gira (o `animate-spin` das telas antigas não existe no CSS e não gira).
  - **T02.c · Seleção, imagem e folha.** `MultiSelect` (combobox acessível; sai `Common/MultiSelectDropdown.jsx`, MAPA 4-325), `Lightbox` única (as duas cópias, do PDV e de Produtos, passam a usá-la; MAPA `PDVView.jsx` 101-112 e 1876-1979, `ProdutosManager.jsx` 3770-3875), `BottomSheet` e os hooks `useMediaQuery`, `useAsyncAction` e `usePersistentState`. O estado de conexão já é o `useConexao` (F4-T03.e). Status: concluída (R-0105). O `MultiSelect` é um botão que abre caixas de marcar de verdade num grupo com nome (não um combobox: o teclado e o leitor de tela funcionam sem roteiro próprio), com as opções no formato de hoje (`id`, `label`, `count`); o `Lightbox` e o `BottomSheet` ficam sobre o `Modal`; `useMediaQuery` (com `useTablet` e `useCelularDeitado`, pelas `MEDIAS` de `config/breakpoints.ts`), `useAsyncAction` (trava por referência) e `usePersistentState` (nas chaves da sessão, recebendo o `ArmazenamentoDaSessao`). Capturas novas "antes": o filtro aberto e a foto ampliada.
  - **T02.d · Shell e login.** `AppShell`, `Navbar`, `SeletorOrigem`, `TelaDeCarregamento`, as telas dos gates e a `TelaDeLogin` com CSS Modules, sem `style={{}}` fixo nem cor literal (MAPA `App.jsx` 124-172, `Navbar.jsx` 48-295, `LoginScreen.jsx` 44-230). IDs: SHELL-*. Status: concluída (R-0106). Também as telas do `VersionGate` e do `ErrorBoundary`; o `AppShell` usa o `useCelularDeitado`. As classes `crodiloja-logo` e `versao-do-app` continuam globais no `base.css` (o filtro do logo no tema escuro e os seletores dos testes). **F5-T02 concluída.**
- **F5-T03 · PDV.**
  - Componentes e hooks do §4.2.
  - CSS sem o `<style>` injetado.
  - Carrinho travado durante a gravação (M10).
  - O carrinho deixa de ser renderizado duas vezes.
  - A área de descontos fica num bloco só, porque a F7-T02 a refaz.
  - **Ficha.** Depende da T02. Sai `components/PDV/PDVView.jsx` (MAPA "PDV", todas as linhas); a seção `pdv` ganha a `Tela` em `modulos/vendas/ui/pdv/`. IDs: M10; PDVCAT-*, PDVVEN-*. Fora: o `checkout@2` e a cascata nova (F7-T02). Subtarefas, cada uma com commit e registro:
    - **T03.a · Catálogo.** Busca, chips de categoria (linha e grade), grade e card do produto, foto pela `Lightbox`, o auto-ocultar do cabeçalho (`useAutoOcultarCabecalho`) e o painel esquerdo. O `PDVView` antigo passa a usar os componentes novos até a T03.b. Status: concluída (R-0108). Em `src/modulos/vendas/ui/pdv/`: `PainelDoCatalogo` (busca pelo `SearchInput`, `FiltroDeCategorias`, `GradeDoCatalogo`, `CardDoProduto` e a `Lightbox`), `catalogoDoPdv.ts` (as listas da sessão nos tipos do domínio) e `useAutoOcultarCabecalho`; o `PDVView` monta o `PainelDoCatalogo` no lugar do painel esquerdo.
    - **T03.b · Carrinho e checkout.** Carrinho (um componente, renderizado uma vez no painel ou na folha), descontos num bloco, pagamento, resumo, finalizar com o carrinho travado durante a gravação (M10: um teste que falhava antes), barra inferior, `BottomSheet` e a venda registrada; o CSS do `<style>` injetado vai para os módulos de CSS. A seção `pdv` passa a ter `Tela`, e o `PDVView.jsx` sai. Dividida em duas (R-0109), porque a `Tela` da seção precisa de um jeito novo de a tela de um módulo receber os dados da sessão:
      - **T03.b1 · Carrinho e fechamento.** `CarrinhoDaVenda` (cabeçalho e itens), `BlocoDeDescontos` e `FechamentoDaVenda` (formas, resumo e finalizar), com módulos de CSS e a compactação do celular deitado; `useFinalizarVenda` com o carrinho travado durante a gravação e `descartarVendaEnviada` no domínio (M10). O `PDVView` antigo passa a usar os componentes novos até a T03.b2. Status: concluída (R-0109).
      - **T03.b2 · Página do PDV.** Barra inferior, `BottomSheet`, `VendaRegistradaModal`, o layout da página com o resto do `<style>` em módulos de CSS, e a `Tela` da seção `pdv`; sai o `PDVView.jsx`. Antes, um contexto do módulo vendas (`DependenciasDoPdv`, com o `Provider` no `publico/ui`, preenchido pelo `app/` com as stores das coleções, a origem atual, o carrinho e o caso de uso `vendas.registrar`) e um contexto de layout da `plataforma/ui` (cabeçalho oculto e ir para outra seção), dado pelo `AppShell`. Status: concluída (R-0110). A seção ganhou `carregarTela` (`SecaoDef`, em `plataforma/registros/modulo.ts`): a tela de um módulo carregada sob demanda, que o `app/` carrega com a recarga depois de um deploy e baixa logo depois do login; o `ProvedorDoPdv` e o `ProvedorDoLayout` ficam em volta das seções, no `AppShell`. **F5-T03 concluída.**
- **F5-T04 · Vendas.** Página, filtros, KPIs e card, e o `EditarVendaModal` dividido em partes. O formulário é iniciado uma vez por venda (M12).
  - **Ficha.** Depende da T02. Saem `components/Vendas/VendasList.jsx` e `EditSaleModal.jsx` (MAPA "Vendas"); tudo em `modulos/vendas/ui/historico/`. IDs: M12; VENHIS-*, VENEDI-*. Fora: o histórico pelo que foi gravado (M11, F7-T06) e a edição v2 (F7-T04). Subtarefas:
    - **T04.a · Histórico.** Página, filtros, KPIs, card e cancelamento (com o botão travado, M1); a seção `vendas` passa a ter `Tela`, e o `VendasList.jsx` sai. Status: concluída (R-0112). A seção carrega a `TelaDoHistorico` pela `carregarTela`, com as dependências pelo `ProvedorDoHistorico` (como o PDV); a edição e o cancelamento saíram da fachada. **F5-T04 concluída.**
    - **T04.b · Editar venda.** `EditarVendaModal` em partes, com o formulário iniciado uma vez por venda (M12: um teste que falhava antes); sai o `EditSaleModal.jsx`. Status: concluída (R-0111). **Feita antes da T04.a**, como na T03: a tela nova do histórico não pode importar o modal antigo. Até a T04.a, o `VendasList.jsx` usa o modal do módulo por uma entrada própria (`publico/ui/historico.ts`, fora da parte que o login baixa), com o caso de uso `vendas.editar` dado pela fachada (`editarVenda`). O `Modal` da plataforma ganhou `fecharNoEsc` (VENEDI-14).
- **F5-T05 · Produtos.**
  - Lista, estoque, taxonomia genérica (categorias e coleções com o mesmo componente), formulário de produto, reposição e depósitos.
  - Um único pipeline de filtros.
  - Correção de M16.
  - Subtarefas F5-T05.a a F5-T05.e, pelas faixas do §7.0.
  - **Ficha.** Depende da T02. Saem `components/Produtos/ProdutosManager.jsx` e `DepositosModal.jsx` (MAPA "Produtos"); produtos, categorias e coleções em `modulos/catalogo/ui/`, estoque, reposição e depósitos em `modulos/estoque/ui/`. IDs: M16; PROD-*, EST-*, TAXDEP-*. Fora: estoque absoluto e trava (A4, M3: F7-T07 e F7-T08) e "sem categoria" (M13, F7-T09). Subtarefas, pelas faixas do §7.0 medidas de novo no arquivo de hoje:
    - **T05.a · Seção, abas e filtros.** A seção `produtos` com o título, as abas (sub-rotas) e os botões; o registro de abas (`AbaDef`); `useFiltrosProdutos` (o pipeline único da lista, do estoque e da reposição). As abas ainda antigas continuam no `ProdutosManager` até a sua subtarefa. Status: o registro de abas, comum à T05 e à T06, concluído (R-0113): `AbaDef` e `montarAbas` em `plataforma/registros/modulo.ts`, o contexto das abas em `plataforma/ui/layout/` (`useAbasDaSecao`, `ConteudoDaAba`, `LugarDaAcao` e `AcaoDaAba`) e as sub-rotas das abas no `app/`. A seção, as abas e os filtros: concluídos (R-0114). A seção `produtos` carrega a `TelaDeProdutos` pela `carregarTela`; as abas lista, categorias e coleções são do catálogo, e a de estoque, do módulo de estoque (`modulos/estoque/modulo.ui.ts`), pelo registro.
    - **T05.b · Lista e formulário de produto.** `ProdutosPage`, `ProdutoCard`, `ProdutoFormModal` (com a foto). Status: concluída (R-0114): `AbaDeProdutos`, `CartaoDoProduto`, `ProdutoFormModal` e `FotoDoProduto`; a conversão da foto em `plataforma/ui/imagem/`.
    - **T05.c · Estoque e reposição.** `EstoquePage` (KPIs, filtros, linhas e ajuste rápido; M16: a edição inline é cancelada ao trocar de depósito, com um teste que falhava antes) e `ReposicaoLoteModal`, em `modulos/estoque/ui/`. Status: concluída (R-0114), com o teste do M16.
    - **T05.d · Categorias e coleções.** `TaxonomiaPage`, um componente para os dois tipos; sai o `ProdutosManager.jsx`. Status: concluída (R-0114): `AbaDaTaxonomia`.
    - **T05.e · Depósitos.** `DepositosModal` em partes (lista, formulário e vínculo das origens), em `modulos/estoque/ui/depositos/`; sai o `DepositosModal.jsx`. Status: concluída (R-0114). As subtarefas foram num commit só, a pedido do usuário. **F5-T05 concluída.**
- **F5-T06 · Preços.**
  - Abas de origens, promoções e pagamentos.
  - `PriceOverrideGrid` genérico e `AdjustmentField`.
  - Formulários iniciados uma vez (M12).
  - **Ficha.** Depende da T02 e da T07. Saem `components/RegrasPreco/*` (MAPA "Regras de preço"). IDs: M12; REGRA-*. Fora: `Versoes` e as validações novas (F7-T03). Status: concluída (R-0115). Subtarefas:
    - **T06.a · Página e aba de origens.** A seção `precos` com as abas (sub-rotas, `AbaDef`), a aba de origens com KPIs e cards, em `modulos/precificacao/ui/`. Status: concluída (R-0115).
    - **T06.b · Regra de preço.** `RegraFormModal` em partes (geral, `PriceOverrideGrid` para categoria e coleção, produtos), formulário iniciado uma vez (M12); sai o `RegraPrecoModal.jsx`. Status: concluída (R-0115).
    - **T06.c · Promoções.** Aba, card e `PromocaoFormModal` (M12), em `modulos/promocoes/ui/`; sai o `PromocaoModal.jsx`. Status: concluída (R-0115).
    - **T06.d · Pagamentos.** Aba com o `AdjustmentField` (M12), em `modulos/pagamentos/ui/`; saem o `FormasPagamentoConfig.jsx` e o `RegrasPrecoView.jsx`. Status: concluída (R-0115).
- **F5-T07 · Origens.** Modal aberto sob demanda, com o rascunho preservado (ORIG-06).
  - **Ficha.** Depende da T02. Sai `components/Eventos/EventosModal.jsx` (MAPA "Origens"); `OrigensModal` e `OrigemLinha` em `modulos/origens/ui/`, com o rascunho do formulário na store do módulo. IDs: ORIG-*. Aceite: E2E das origens e o rascunho preservado ao fechar e abrir. Status: concluída (R-0107). As gravações passam pela porta `AcoesDasOrigens` (`modulos/origens/aplicacao/acoes.ts`), que o repositório da sessão cumpre; o rascunho é a store `rascunhos.origens` da sessão.
- **F5-T08 · Conferência do legado.** Nada sobra em `src/components` nem em `src/services`: a fachada da F3 e os contêineres da F4 saem, e a lista de exceções do `verify` fica vazia. Metas da DoD-13.
  - **Ficha.** Saem `services/firestoreService.js`, `services/storageService.js`, `services/erros.ts`, `app/layout/telasAntigas.ts` e o `telaAntiga` do `AppShell`; o campo `aba` do `SecaoDef` some. As listas `excecoes-tamanho.json` e `excecoes-estilos.json` e as linhas de `components/` do lint ficam vazias. Capturas "depois" guardadas ao lado das "antes" (`capturas\depois`). Aceite: DoD-13 medida e registrada; MAPA sem `planejado` nas linhas da F5. Status: concluída (R-0116). Não sobra nada em `src/components` nem em `src/services`; saíram a fachada, o `erros.ts`, o `app/sessaoAtiva.ts`, o campo `aba` e as `subsecoes` do `SecaoDef`, e o `telasAntigas.ts` virou `telasDasSecoes.ts` (só as telas dos módulos, sob demanda). As 5 listas de `scripts/qualidade/` estão vazias; a última cor fora dos tokens (a tela de erro fatal do `ambienteAtual.js`) virou o token `--cor-falha-fatal`. Capturas "depois" em `crodiloja-dados\capturas\depois`.
- **F5-T09 · Conferência da R4.** Antes de publicar a R4 (R2 + R3 + R4), a comparação com a R1 (dados reais anonimizados, revisão da transição nos tablets) achou um bug e diferenças pequenas, corrigidos sem mudar regra (D-18):
  - o período padrão do histórico (VENHIS-02) ficava preso no dia em que a seção abriu, porque ela continua montada (M7); agora acompanha o dia enquanto as datas não forem mudadas;
  - formas de pagamento: depois de salvar, a tela volta a seguir o servidor (a mudança de outro aparelho chega);
  - a seleção guardada (origem e depósito) não se perde quando a lista chega vazia (1ª abertura sem rede);
  - o valor em estoque não lança erro com estoque fracionado (EST-03);
  - produto inativo com estoque negativo volta a ficar com opacidade 0,8 (PROD-11).
  - o botão da linha de estoque volta a dizer "Definir X" (na F5-T05 tinha ficado só "X").
  - **Ficha.** IDs: VENHIS-02, EST-03, EST-05 (o rótulo "Definir X"), PROD-11, SHELL-05, EST-01, REGRA-30 a REGRA-33, PDVVEN-28 e UAT-04 (texto). Status: concluída (R-0117).
- **Aceite comum da F5:**
  - checklist do §9 inteiro verde (E2E e UAT);
  - capturas de tela antes e depois, nos temas claro e escuro e nos três layouts (tablet, celular em pé, celular deitado).
- **Release R4 e UAT (Você).** A R4 saiu junto com a R2 e a R3 em 2026-12-14 (R-0118: Hosting `a25d5576c29d0971`, commit `8103bb8`, e as regras com a leitura de `Sistema/app`), depois da conferência da F5-T09 (R-0117). Falta a UAT.

### F6. Modelo de dados v2, multiempresa e migração

Tudo o que a virada usa fica pronto antes da F6-T07 (D-75). A ordem de execução está no §7.0.

**Liberada pelo usuário em 2026-12-14** (R-0119), logo depois da R4 (R-0118): "se tiver tudo certo faça o deploy e já imende na concretização da fase 6". A entrada do §7.0 fica cumprida com a R4 publicada e o protótipo do RSK-15 como primeira entrega (F6-T06.a). Valem a D-83 (empresa em teste depois do prazo: só um aviso) e a D-84 (abaixo). O estado de cada tarefa fica nas fichas abaixo.

**Divisão entre agentes (2026-12-14; AGENTS.md §9).**
- **Coordenador** (pasta principal; emulador na instância 0; único na homologação e na produção): T01, base de tudo e sequencial; T02, T09 e T10, que mexem nos módulos, no `app/` e nos arquivos compartilhados; a integração dos executores; o ensaio (T05); a contagem (T03) e a janela (T07), com você.
- **Executor `agente/f6-rsk15`** (instância 1): o protótipo do RSK-15 (T06.a), em paralelo com a T01.
- **Executor `agente/f6-t04`** (instância 2), depois da T01: as migrações e o `scripts/audit` (T04) e, em seguida, a reversão (T08).
- **Executor `agente/f6-t06`** (instância 3), depois da T01 e da T06.a: o gerador de regras, as regras v2, os testes e os índices (T06.b). O `firestore.rules` gerado é integrado só pelo coordenador.
- **Ordem:** T06.a ∥ T01.a → T01.b → (T02 ∥ T04 ∥ T06.b ∥ T09 ∥ T10) → T08 → T05 → T03 → T07. Cada tarefa ou subtarefa vai num commit, com registro. Nenhuma fica pela metade: se a cota não der para uma subtarefa inteira, o agente para antes de começá-la, e a última entrada do REGISTRO diz de onde continuar.
- **Andamento:** fichas (R-0119); T01.a (R-0120); T06.a (R-0121); T01.b (R-0122); T02.a (R-0123); T10.a (R-0124); T02.b1 (R-0125); T02.d1 (R-0126); T02.d (R-0127); T10.b (R-0128); T09.a (R-0129); T02.c (R-0130); T04 (R-0131); T08 (R-0132); auditoria (R-0133); ponto de parada (R-0134); T06.b (R-0135); T02.e (R-0136); T02.b2 e T02.f concluídas (R-0137): **F6-T02 concluída**; T09.b concluída (R-0138): **F6-T09 concluída**; T05.a e T05.b concluídas (R-0139); T03 e decisões 2a–2d do `R-0134` concluídas (R-0140); T05.c concluída (R-0141): **F6-T05 concluída**; T07 concluída (R-0142): **Fase 6 concluída**.

**Decisões de implementação da F6** (técnicas):
- **D-84 · As telas continuam no formato de hoje durante a F6.** Na T02, os repositórios v2 entregam às telas o mesmo formato que elas recebem hoje (`telaV1`), por um adaptador v2 → tela no `infra/` de cada módulo (anti-corrupção, §4.4). Nenhuma tela é reescrita na F6. Cada tela troca para as entidades do domínio na tarefa da F7 que a refaz (T02 PDV, T04 edição, T06 histórico, T07 estoque). Revisa a D-82, que punha essa troca na F6-T02. Motivo: a virada muda o armazenamento, não a tela; os E2E e o `test:visual` continuam valendo como estão, e nenhuma tela é reescrita duas vezes. O que o modelo v2 muda sozinho na tela (por exemplo, o total do estoque passa a ser a soma real dos depósitos, A2) é registrado na T02, com o item do checklist e a matriz.
- **Gravação v2 completa (D-75) nos casos de uso:** toda escrita passa pela `UnidadeDeTrabalho`, com os metadados do §5.1 (`criadoEm` e `atualizadoEm` do servidor, autor, `versao` + 1, `schemaVersao`), a auditoria `{Entidade}-{id}-{versao}`, as `Versoes` das entidades versionadas, os contadores (`Estoques`, `Uso`, `Resumos`) só por incremento, com `ultimaOperacao`, e escritas parciais.
- **Esquemas:** Zod v2 (`zod/mini`, D-79), um por coleção, com `schemaVersao: 2`, num `infra/esquemas.ts` de cada módulo e em `plataforma/infra/esquemas/` para as coleções da plataforma. O mesmo esquema serve ao mapper, ao `audit:schema` (T04) e ao gerador de regras (T06.b), que o lê por uma descrição neutra (`descreverEsquema`: campos, tipos, obrigatórios, faixas, imutáveis), sem o Zod nas regras.
- **Mappers v1:** saem do `src/` na T02 e ficam só nas migrações (DoD-04).
- **Teste com mais de uma empresa:** a semente "ensaio" anonimizada e uma segunda empresa fictícia com duas lojas, criada por script no emulador e na homologação (T05).
- **Bundle (D-79):** os esquemas entram nos blocos dos módulos; o limite sobe só o medido, com folga de até 1,5 kB.

**Fichas da F6**
- **T01.a · Documento e plataforma.** `docs/refatoracao/03-modelo-dados-v2.md` (o modelo final: cada coleção com campos, tipos, obrigatórios, padrões, imutáveis, `schemaVersao`, quem escreve e índices; consolida o §5 e as decisões); metadados comuns, `Ajuste` e enums abertos em `plataforma/dominio`; esquemas e declarações das coleções da plataforma (`Sistema`, `Planos`, `Usuarios`, `ErrosApp`, `Migracoes`, `Empresas`, `Lojas`, `Membros`, `Convites`, `Uso`, `Auditoria`, `Configuracoes/alertas`) e a lista das reservadas (§5.2). Aceite: teste de cada esquema (aceita o documento neutro; recusa campo a mais, tipo errado e `schemaVersao` desconhecida); `conferirColecoes` com todas. Status: concluída (R-0120).
- **T01.b · Esquemas dos módulos.** Catálogo (`Categorias`, `Colecoes`, `Produtos` com variantes, `ProdutosCustos`, `FotosProdutos`, `Versoes`), estoque (`Depositos`, `Estoques`, `MovimentosEstoque`, `Lotes`, `Configuracoes/estoque`), origens (`Origens`, `Edicoes`), precificação (`RegrasPreco`), promoções, pagamentos (`Configuracoes/formasPagamento`), vendas (`Vendas` v2, `VendasCustos`) e relatórios (`Resumos`; o módulo nasce aqui, só com os dados). Aceite: o mesmo teste por coleção e o tamanho dos maiores documentos (invariante 10). Fora: mappers e repositórios (T02). Status: concluída (R-0122).
- **T02 · App sobre `Empresas/{empresaId}/…`.** Depende da T01 e da T10.a. Subtarefas, cada uma com commit: **T02.a** `UnidadeDeTrabalho` v2 (metadados, versão, auditoria, `Versoes`, contadores com `ultimaOperacao`) e a porta `ContadorDeUso`; **T02.b** participações e sessão v2 (`Membros` pelo `collectionGroup`, `Usuarios.ultimoContexto`, claim `plataformaAdmin`, situação da empresa e da loja, aviso de teste vencido, D-83; sai `participacoes/v1.ts`); **T02.c** catálogo e estoque v2 (variante única, custo em `ProdutosCustos`, foto em `FotosProdutos`, estoque por depósito por incremento, movimentos); **T02.d** origens, precificação, promoções e pagamentos v2; **T02.e** vendas v2 (registrar num lote sem leitura, com `contextoPreco` e `versaoMotor: checkout@1`; editar e cancelar por `estoqueAplicado`; `VendasCustos` só leitura); **T02.f** layout `empresas` como único layout do app, os mappers v1 fora do `src/` e o E2E, a integração e o visual sobre dados v2. IDs: D-42, D-56, D-59, D-68, D-74, D-75, D-84; A2, A3, A6, M1, M2. Aceite: E2E, integração e visual verdes sobre dados v2, sem tela reescrita. Status: concluída (R-0137); T02.a (R-0123), T02.b1 (R-0125), T02.d1 (R-0126), T02.d (R-0127), T02.c (R-0130), T02.e (R-0136), T02.b2 e T02.f (R-0137).
- **T03 · Conferência física.** Depende da data que você escolher (§6.4). Status: concluída (R-0140): usuário confirmou contagem anterior em 2026-12-10 atualizada pelas vendas e autorizou a M008 a partir dos saldos atuais por depósito (`inventarioDoSistema`), adiando a recontagem completa para o fim de toda a refatoração. Decisões 2a–2d do `R-0134` também encerradas no R-0140.
- **T04 · Migrações e auditoria** (`agente/f6-t04`). Depende da T01. `scripts/migrations/`: executor com `--env emulator|hml|prod` e `--empresa`, simulação por padrão, `--apply` (na produção, com código de confirmação e backup antes, pela mesma trava do `ops:restaurar`), `--verify`, lotes de até 400, `Migracoes/{id}` e o desfazer; M001–M014 e M016. `scripts/audit/`: `audit:schema`, `audit:invariantes` e o recálculo de contadores e resumos, sobre o backup local (D-78). Cada migração com teste sobre um backup sintético (rede bloqueada, R-0017) e no emulador com a semente anonimizada. Aceite: com a semente `r4-20261214`, simulação e aplicação no emulador, contagens raiz × empresa iguais, `audit:invariantes` sem erro e as vendas iguais, uma a uma (M012). Status: concluída (R-0131): aceite no emulador com a semente `r4-20261214` (197 vendas iguais, invariantes sem erro).
- **T05 · Ensaio.** Coordenador. **T05.a** no emulador (semente "ensaio" e a empresa fictícia com duas lojas: migração, virada, reversão, restauração de backup e edição de entidade migrada); **T05.b** na homologação; **T05.c** ensaio final, com uma semente nova, depois da T03 (§6.4). Status: concluída (R-0139 e R-0141): T05.a e T05.b (R-0139); T05.c com backup pós-R4 (`2026-12-16-pre-f6-t05c` / `2026-12-16-pre-f6-t05c-sim`), semente `ensaio-20261216`, emulador, regras/Hosting atualizados em `crodiloja-hml` e simulação somente leitura em produção (`1.907` docs, 10% do Spark) concluída (R-0141).
- **T06.a · Protótipo do RSK-15** (`agente/f6-rsk15`). Regras de protótipo só para o lote da venda (venda, estoque, resumo, uso e auditoria), com as conferências do §5.5 (membro, empresa, permissão, auditoria e contadores amarrados por `ultimaOperacao`), em `tests/rules/prototipo/`, no emulador. Mede os acessos com a maior venda real e com 1 e 2 contribuidores a mais. Se passar de 20, aplica a saída do RSK-15. Status: concluída (R-0121): 12 de 20 no pior caso, 3 no emulador; a saída não foi necessária.
- **T06.b · Regras v2 e índices** (`agente/f6-t06`). Depende da T01 e da T06.a. `scripts/rules/` (gera o `firestore.rules` dos esquemas e das ações declaradas, com as funções comuns e o `regras.rules` de cada módulo), `tests/rules/` (a matriz do §5.5 como dado independente; isolamento com outra empresa, outra loja da mesma empresa, conta sem empresa, empresa suspensa, recurso desligado e limite atingido; a D-83; paridade com os esquemas; cobertura de 100%) e `firestore.indexes.json` (§5.4). Do protótipo (R-0121): o teste de folga de acessos (`tests/rules/prototipo/acessos.test.ts`) passa a medir as regras geradas, e o gerador conta as chamadas por documento do lote; decidir o teto de variantes por depósito na conferência do estoque (sem laço nas regras; 10 no protótipo, 7 na maior venda real), o que o app faz acima dele, e medir o limite de 1.000 expressões; fechar as duas brechas (o lote não pode incrementar o `Uso` de outro mês nem o `Resumo` de outro dia citando a mesma venda: a auditoria da venda guarda o dia no fuso da loja, e o resumo e o uso conferem a própria chave contra ela, sem acesso a mais); opcional: a venda exigir o estoque e o resumo no lote (+2). Status: concluída (R-0135).
- **T07 · Janela.** Depende de tudo e da sua confirmação (§6.4). Status: concluída (R-0142): dados v1 → v2 migrados (`1.907` docs, `197` vendas conferidas sem diferença, auditorias pós-migração sem erros), 15 índices v2 `READY`, claim `plataformaAdmin` aplicada em `wItVVP…` (`eri…`), e R5 (`2ac6cf536f337db9`, commit `51e88df`) + regras v2 (`20bbecce-a721-48cf-9940-3675b68880ed`) publicados em produção (`crodiloja-599eb`).
- **T08 · Reversão** (`agente/f6-t04`, depois da T04). `scripts/migrations/reverter-corte.ts`, com teste no emulador; o ensaio na homologação fica com o coordenador (T05.b). Status: concluída (R-0132); o ensaio na homologação fica na T05.b.
- **T09 · Pontos de encaixe.** Coordenador, depois da T01 (dados e regras) e da T02 (os testes que passam pelos casos de uso). Subtarefas: **T09.a** as portas sem implementação e os testes de encaixe que não passam pelos casos de uso v2; **T09.b**, depois da T02.e, os que passam (um `kit` que baixa dois componentes no registro da venda, uma venda com dois pagamentos pelo domínio e pelas invariantes, a saída de lote pela política registrada). Status: concluída (R-0129 e R-0138).
  - Onde está o teste de cada expansão:
    - `tests/extensao/expansoes.test.ts`: E-01, E-05, E-10, E-15, E-19, E-29 e E-30 (coleções e campos reservados), E-02, E-03 e E-04, E-05 (contribuidor do caixa), E-09, E-14 e E-25 (resumo), E-10, E-16, E-20 e E-21;
    - da F2-T14 e da F4-T08: E-06, E-07 e E-08 (`vendas/dominio/registrosDeVendas.test.ts`), E-11 e E-13 (`estoque/dominio/estoqueAplicado.test.ts`), E-12 (`plataforma/dominio/quantidade.test.ts`), E-13 e E-27 (`plataforma/registros/extensoes.test.ts`, `tests/extensao/extensao.test.tsx`), E-19 e E-24 (`tests/unidade/acesso.test.ts`);
    - fora da F6: E-17 (F8-T09), E-22 (F9-T04; o armazenamento local já está atrás da porta `armazenamentoLocal`), E-23 (F4-T07, `t()`), E-26 (construída: T10.a) e E-28 (F8-T10). A E-18 está no próprio modelo (D-56).
    - As regras que negam tudo nas coleções reservadas vêm da T06.b, com teste de regras.
- **T10 · Assinatura, contadores e resumos.** Coordenador. **T10.a** `Planos/interno`, contadores de `Uso` e a porta de limites nos casos de uso; **T10.b** módulo `relatorios` com o contribuidor do resumo diário nos lotes de venda, edição e cancelamento; testes da DoD-28. Status: concluída (R-0124, R-0128). T10.a (R-0124): a porta de limites e a venda contada; o plano `interno` fica com a M001 (T04), e a conferência nos cadastros, com a T02.c e a T02.d. T10.b (R-0128): o contribuidor do resumo do dia no ponto de extensão v2 do lote de venda; liga na T02.f, e os casos de uso v2 da T02.e o aplicam.

- **F6-T01 · Schema v2 final, multiempresa.** Em `docs/refatoracao/03-modelo-dados-v2.md` e em Zod v2, no `infra/` de cada módulo.
  - Inclui empresa e loja (D-56, D-58), papéis com escopo (D-57), planos, uso e resumos (D-59, D-68), edições (D-60), lotes (D-61), `schemaVersao` (D-64), variantes (D-51) e os campos reservados de todas as expansões (§2.6).
  - As Q-29 a Q-31 e a S-13 foram respondidas (R-0010).
- **F6-T02 · App sobre `Empresas/{empresaId}/…`.** Troca os mappers v1 pelos v2 e o layout `raiz` pelo layout `empresas` em `caminhos.ts` (F3-T08). Sem leitura dupla (D-42).
  - Desde a virada, toda alteração de produto, regra, promoção ou forma de pagamento grava `Versoes/{n}` no mesmo lote, e toda venda grava `contextoPreco` e `versaoMotor: checkout@1` (D-75; antes, F7-T02 e F7-T03).
- **F6-T03 · Conferência física do estoque.** Resp.: Você conta; a IA faz todo o resto.
  1. A IA gera a planilha (produto × depósito), com os valores atuais do sistema: legado, mapa e efetivo.
  2. Você conta e preenche.
  3. A IA valida faltas, duplicidades, negativos e produtos inativos, e monta o ponto de partida da M008.
  4. A contagem tem data e hora; a M008 aplica por cima o que foi registrado depois dela (§6.3).
  - **Encerramento em 2026-12-16 (R-0140):** o usuário optou por usar os saldos atuais dos depósitos (`inventarioDoSistema`, contagem de 10/12 atualizada pelas vendas) e fazer a recontagem física geral após o encerramento de toda a refatoração. Decisões pendentes 2a–2d do `R-0134` confirmadas e implementadas (zerar saldo ao excluir depósito; exclusão lógica da foto devolvendo cota `Uso/atual.fotos`; reversão sem contagens físicas na raiz e mantendo `taxaPagamentoConfig`/`regraPrecoNome` nulos).
- **F6-T04 · Executor e migrações M001–M014 e M016,** com testes, e `scripts/audit`: `audit:schema`, `audit:invariantes` e o recálculo de contadores e resumos, com simulação, rodando sobre o backup local (D-78).
- **F6-T05 · Ensaio completo.**
  - Primeiro no emulador, com a semente real anonimizada e uma segunda empresa fictícia com duas lojas; depois na homologação.
  - Inclui a virada, a reversão, o ensaio de restauração a partir de um backup (DoD-05) e a edição de uma entidade migrada: a versão 2 não pode colidir com a auditoria migrada.
  - O ensaio final usa uma semente nova, de um backup posterior à R4 (§6.4).
  - Os relatórios vão para o REGISTRO.
- **F6-T06 · Regras v2 multiempresa com papéis** (§5.5), montadas a partir dos trechos dos módulos e da tabela de ações, com testes completos e de isolamento (DoD-06, DoD-25). Ficam prontas antes da janela. Absorve a antiga F8-T02.
  - O gerador `scripts/rules` nasce aqui, com a estrutura gerada dos schemas e o teste de paridade das ações (F2-T11).
  - Inclui os índices v2 (§5.4), publicados antes da janela.
  - No começo da F6, um protótipo mede os acessos do lote da venda nas regras (RSK-15).
- **F6-T07 · Janela de migração em produção** (§6.4). Você confirma a data e a lista.
- **F6-T08 · Reversão da virada.** `scripts/migrations/reverter-corte.ts`, ensaiado na homologação (§6.1).
- **F6-T09 · Pontos de encaixe das expansões** (§2.6, D-65).
  - Campos reservados, coleções reservadas (declaradas, com regras que negam tudo), entradas atuais dos registros, portas sem implementação e a configuração de alertas desligada.
  - Um teste para cada expansão, que prova o encaixe sem construir a função (DoD-26). Exemplos:
    - um tipo `kit` registrado só no teste baixa dois componentes numa venda, sem mudar o caso de uso;
    - uma venda com dois pagamentos passa pelo domínio e pelas invariantes;
    - uma venda com `edicaoId` entra no `porEdicao` do resumo e aparece na consulta por edição;
    - uma fonte de alerta de teste, ligada pela configuração, devolve um lote que vence em 10 dias.
  - A parte de dados e regras fica pronta antes da virada. Os testes que passam por edição e cancelamento (DoD-26 e E-06) entram na F7-T04 e na F7-T05.
- **F6-T10 · Assinatura, contadores e resumos diários** (D-59, D-68, D-74).
  - `Planos/interno`, sem limites, e a Crodiloja nele.
  - Contadores em `Uso` atualizados pelos casos de uso, e regras que aplicam os limites de cadastro.
  - Resumo diário mantido por um contribuidor do módulo de relatórios nos lotes de venda, edição e cancelamento, e regras dos contadores à prova de adulteração (§5.5).
  - Testes: um limite atingido nega o cadastro; uma venda acima do limite passa e é contada; mudar para um plano menor não apaga nada nem bloqueia leitura (DoD-28).
- **Release R5.**

### F7. Regras de negócio novas

- **F7-T01 · Motor `checkout@2`** (§5.6; corrige M17), com testes de propriedades. O registro de etapas nasce aqui (D-73).
  - Status: concluída (R-0143).
- **F7-T02 · PDV com `checkout@2`.**
  - Linhas de ajuste com interruptores.
  - Desconto manual em R$ ou % que soma aos demais.
  - Os botões "⚡ Auto" e "⚡ Aplicar" saem, substituídos por D-09, D-10 e D-12. O checklist registra a mudança.
  - As vendas novas passam a gravar `versaoMotor: checkout@2`. O `contextoPreco` já é gravado desde a F6-T02.
  - Status: concluída (R-0144).
- **F7-T03 · Entidades versionadas.** Toda alteração de produto, regra, promoção ou forma de pagamento grava uma `Versoes/{n}` no mesmo lote.
  - Status: cancelada (R-0011). Absorvida pela F6-T02, porque a virada precisa gravar `Versoes` desde o primeiro dia (D-75).
- **F7-T04 · Edição de venda v2** (§5.7). Aplica S-03, S-04 (revista pela D-75) e D-36, com as permissões da D-46, e corrige A9 e M19. Prepara a devolução (E-06) e traz os testes de encaixe que passam pela edição (DoD-26).
  - Status: concluída (R-0147).
- **F7-T05 · Cancelamento v2.** Idempotente, com estorno no depósito certo. Traz os testes de encaixe que passam pelo cancelamento (DoD-26).
  - Status: concluída (R-0145).
- **F7-T06 · Histórico e KPIs só com o que foi gravado** (D-13, M11; corrige também o preço riscado quando a regra é mais cara).
  - Filtros por `categoriaIds` e `colecaoIds` da venda.
  - Com filtro ativo, os KPIs somam só os itens que casam.
  - "Faturamento sem regra" usa o preço de tabela gravado.
  - Lucro conforme a D-30, só para quem vê custo (§5.5), com o custo vigente na data da venda (D-29). Em períodos longos, o custo da consulta é medido antes; se passar do orçamento do §10, um resumo diário de custo, gravado sob demanda por quem vê custo e invalidado quando o resumo do dia muda, entra numa tarefa própria (D-78).
  - Status: concluída (R-0146).
- **F7-T07 · Estoque v2 nas telas** (A1, A2, A3).
  - "Todos" mostra o total real.
  - O depósito padrão fica na configuração.
  - Trocar o padrão não mexe no estoque (A3).
  - Excluir um depósito exige saldo zero ou transferência.
  - Nova função de **transferência entre depósitos**, necessária para A3.
  - Histórico de movimentos por produto.
  - Status: concluída (R-0148).
- **F7-T08 · Produto sem estoque absoluto (A4).** O campo do formulário vira atalho para "Definir estoque", que gera um movimento.
  - Status: concluída (R-0149).
- **F7-T09 · "Sem categoria" e "sem coleção" com um único significado.** Ids órfãos contam como "sem". Produto novo começa sem categoria e sem coleção (M13, PROD-15).
  - Status: concluída (R-0150).
- **F7-T10 · Validações da lista "baixa".**
  - Percentual até 100%.
  - Desconto até o subtotal.
  - Aviso de nome duplicado.
  - Confirmação para venda de R$ 0.
  - Acentos nos rótulos.
  - Status: concluída (R-0151).
- **Release R6 e UAT (Você).** Publicada em produção em 2026-12-17 junto com a R7 (R-0165); UAT nos tablets pendente.

### F8. Segurança completa, equipe e novas empresas

- **F8-T01 · Equipe da empresa e das lojas** (D-57).
  - Telas para quem administra a equipe: membros da empresa e de cada loja, troca de papel e desativação, conforme a matriz do §5.5.
  - Ninguém muda o próprio papel; a empresa nunca fica sem titular, e nenhuma loja fica sem quem a administre.
  - Script `scripts/admin/plataforma.mjs` para a claim `plataformaAdmin`.
  - Status: concluída (R-0159, R-0156).
- **F8-T02 · Regras v2 com papéis em produção.**
  - Status: cancelada (R-0007). Absorvida pela F6-T06, porque o isolamento entre lojas depende dos papéis desde a virada.
- **F8-T03 · Interface por permissão.** `PermissaoGate` (D-47); ações e dados escondidos conforme a matriz do §5.5.
  - Status: concluída (R-0161).
- **F8-T04 · App Check.**
  - Provedor reCAPTCHA. A IA cria a chave pela API; se não houver API no Spark, você cria seguindo um roteiro de 5 minutos.
  - De 1 a 2 semanas em modo de monitoramento, depois aplicação obrigatória no Firestore e no Auth.
  - Tokens de debug para emulador e E2E.
  - Status: concluída localmente / aguarda ativação no console de produção com confirmação §6 (R-0153; `docs/refatoracao/runbook-app-check.md`).
- **F8-T05 · Cabeçalhos de segurança no Hosting.** CSP, `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` e HSTS.
  - Status: concluída (R-0154).
- **F8-T06 · gitleaks** no pre-commit e no CI, e revisão do histórico do git. O gitleaks já roda à mão desde a F0-T09 (`npm run check:segredos`). A primeira varredura do histórico, em 19 commits, não achou nada (R-0018).
  - Status: concluída (R-0155; varredura em 145 commits com 0 vazamentos).
- **F8-T07 · Revisão final das contas.**
  - Excluir a conta desconhecida `fir…` (D-38), com confirmação.
  - Política de senha, se o plano permitir.
  - Status: concluída (R-0156 em script; exclusão de `fir…` em produção executada em R-0165). Auth no Spark sem `passwordPolicyConfig` gerenciado. O app não cria contas (D-90), e vale o mínimo do Firebase Auth, de 6 caracteres; a validação de 8 caracteres (`src/modulos/equipe/dominio/senha.ts`) fica para quando o cadastro for religado.
- **F8-T08 · Erros do app.** Coleção global `ErrosApp`, com id determinístico (§5.1) e criação limitada, e tela de diagnóstico para o admin da plataforma.
  - Status: concluída (R-0157).
- **F8-T09 · Criar empresa e loja.**
  - Primeiro por script, depois por uma tela do admin da plataforma. O titular cria lojas novas na própria empresa, dentro do limite do plano.
  - Criar empresa grava a empresa (com o plano e os contadores de uso), a primeira loja e o titular, e cada módulo cria os próprios dados iniciais pelo registro de inicializadores (D-73), como o depósito padrão e a configuração de estoque. É o mesmo caso de uso do cadastro sozinho futuro (E-17).
  - Aceite: E2E em que a empresa nova começa vazia, funciona de ponta a ponta e não vê nada da Crodiloja. Numa segunda loja da mesma empresa, um vendedor vê o catálogo, mas não as vendas da primeira loja (DoD-25).
  - Status: concluída (R-0162).
- **F8-T10 · Exportar e encerrar empresa ou loja,** conforme a Q-16. Prepara a importação e a exportação de planilhas (E-28).
  - O titular exporta os dados da empresa, e o gerente os da loja (JSON e planilha), pelas mesmas coleções declaradas que o backup usa.
  - O encerramento é feito pela plataforma, com backup e confirmação.
  - Status: concluída (R-0163).
- **F8-T11 · Contas e convites** (D-41), conforme a Q-15.
  - Quem administra a equipe convida pelo e-mail, com o papel na empresa ou nas lojas (§5.5); a pessoa cria a senha pelo link.
  - "Esqueci minha senha" usa o e-mail do próprio Firebase, que é gratuito.
  - Contas compartilhadas continuam aceitas (D-48).
  - No Spark, o convite exige religar o cadastro. Uma conta sem convite aceito não vê nada, e as regras e um teste garantem isso.
  - No Blaze, uma função cria a conta, e o cadastro público continua desligado.
  - Status: concluída (R-0160).
- **F8-T12 · Situação e assinatura da empresa** (D-49, D-59).
  - Empresa suspensa fica só leitura; empresa encerrada, só o admin vê; loja encerrada fica só leitura.
  - Os recursos e limites do plano valem para a empresa toda, e o titular vê o uso.
  - Telas do admin para os planos (os níveis da Q-30) e para mudar a situação e o plano de cada empresa.
  - O acesso do admin da plataforma a uma empresa de cliente grava um evento `AcessoDaPlataforma` na auditoria dela, com o motivo informado (D-71).
  - Status: concluída (R-0164).
- **F8-T13 · Termos de uso e privacidade** (D-49).
  - O aceite fica em `Usuarios/{uid}.aceites`, com a versão do documento, e o app pede de novo quando a versão muda.
  - Os textos são seus (de preferência revisados por um advogado); a IA prepara o mecanismo.
  - Status: concluída (R-0158).
- **Release R7.** Publicada em produção em 2026-12-17 (commit `41ef97b`, R-0165); resta ativação manual do App Check no console (F8-T04) e UAT nos tablets.

### F9. Desempenho, offline, PWA e acessibilidade

- **F9-T01 · Sincronização incremental** do catálogo e das configurações (§4.6).
  - **Ficha.** Depende da F6. Altera `src/plataforma/infra/leitura.ts` (+ `leituraConsultas.ts`), `src/plataforma/infra/repositorioDeTelaV2.ts`, `src/app/composicao.ts` e `src/app/colecoesDaSessao.test.ts`; cria `src/plataforma/infra/sync/sincronizacaoIncremental.ts` (+ `.test.ts`). IDs: §4.6, DoD-17, §10. Aceite: carga quente lê do cache, abre listener delta `atualizadoEm > ultimaSync - 5min`, confere contagem com `count()` e ressincroniza se divergir; M8 preservado.
  - Status: concluída (R-0166).
- **F9-T02 · Vendas.**
  - Lista paginada por cursor.
  - KPIs pelos resumos diários (D-68). Com filtro de origem, de categoria ou de coleção, as somas vêm dos mapas do resumo (`porOrigem`, `porCategoria`, `porColecao`), e a quantidade de vendas, de um `count()` com `array-contains-any`. Com filtros combinados, por agregação ou por cálculo local sobre as vendas do período, conforme uma medição antes da implementação.
  - Usa os índices do §5.4, publicados na F6-T06.
  - Registro de relatórios (E-14). A porta dos KPIs fica em vendas, e a implementação, em relatórios, que os mostra pelo slot `vendas.historico.kpis` (D-73).
  - **Ficha.** Depende da F9-T01. Altera `src/modulos/vendas/` (`aplicacao/`, `infra/`, `modulo.ui.ts`, `ui/historico/`), `src/modulos/relatorios/` (`dominio/`, `infra/`, `ui/`, `modulo.ui.ts`, `publico/`), `src/app/{colecoesDaSessao.ts,composicao.ts,modulos.ui.ts,layout/AppShell.tsx,layout/telasDasSecoes.ts}`, `tests/e2e/suporte/dadosVendas.ts` e `tests/extensao/`. IDs: D-68, D-73, E-14, DoD-17, DoD-27, VENHIS-*. Aceite: histórico paginado com cursor e "Carregar mais", listener irrestrito de `Vendas` removido da sessão, KPIs via `Resumos` no slot `vendas.historico.kpis` e E2E de vendas verde.
  - Status: concluída (R-0167).
- **F9-T03 · Ranking de categorias do PDV** sem baixar o histórico, a partir do `porCategoria` dos resumos diários (D-68), pela mesma porta da F9-T02.
  - **Ficha.** Depende da F9-T02. Altera `src/modulos/relatorios/` (`FonteDeRankingDeCategorias` com cache diário na sessão), `src/modulos/vendas/ui/pdv/{dependencias.ts,TelaDoPdv.tsx,PainelDoCatalogo.tsx,catalogoDoPdv.ts}` e `src/app/layout/AppShell.tsx`. IDs: D-68, §10, PDVCAT-03, PDVCAT-04. Aceite: PDV ordena categorias pelo `porCategoria` dos resumos dos últimos 180 dias com cache diário (0 leituras nas aberturas seguintes do dia), sem listener da coleção `Vendas`.
  - Status: concluída (R-0168).
- **F9-T04 · PWA.**
  - Manifest e service worker: o app abre sem rede.
  - Aviso de nova versão.
  - Fonte Inter local.
  - `theme-color` acompanhando o tema.
  - Lighthouse com pelo menos 90 em Desempenho, Acessibilidade e Boas práticas (DoD-19).
  - **Ficha.** Altera `vite.config.js`, `index.html`, `firebase.json`, `public/tema-inicial.js`, `src/app/{main.tsx,providers/TemaProvider.tsx,layout/AppShell.tsx}`, `src/plataforma/ui/estilos/temas.ts` e `tests/unidade/cabecalhosDeSeguranca.test.ts`; cria `public/{manifest.webmanifest,pwa-192.png,pwa-512.png}` e `src/app/pwa.ts` (+ `.test.ts`). IDs: D-19, DoD-16, DoD-19, E-22. Aceite: build gera `sw.js` e `manifest.webmanifest`, fonte Inter empacotada localmente (`@fontsource/inter`), CSP sem Google Fonts e com `worker-src 'self'`, `theme-color` segue o tema e Lighthouse ≥ 90 em Desempenho, Acessibilidade e Boas práticas.
  - Status: concluída (R-0169).
- **F9-T05 · Experiência offline.**
  - Indicador de conexão.
  - Contador de vendas pendentes.
  - Alerta quando o servidor rejeitar algo.
  - Aviso quando o relógio do aparelho estiver errado (mais de 5 minutos de diferença do servidor), porque a data da venda e o resumo do dia vêm dele.
  - **Ficha.** Altera `src/plataforma/dominio/datas.ts`, `src/app/providers/{conexao.ts,ConexaoProvider.tsx}`, `src/app/{composicao.ts,layout/Navbar.tsx,layout/AppShell.tsx}`, `src/modulos/vendas/ui/pdv/{dependencias.ts,TelaDoPdv.tsx,useFinalizarVenda.ts,VendaRegistradaModal.tsx}`, `src/plataforma/i18n/catalogo.pt-BR.ts` e `tests/e2e/pdvSemRede.spec.ts`; cria `src/plataforma/infra/sync/desvioDeRelogio.ts` (+ `.test.ts`) e `src/modulos/vendas/ui/vendasPendentes.ts` (+ `.test.ts`). IDs: DoD-18, RSK-06, §4.6, PDVVEN-22, SHELL-31. Aceite: E2E offline comprova indicador sem conexão, contador de pendentes, sincronização sem duplicidade ao reconectar, aviso de relógio desajustado (> 5 min) e alerta/restauração quando o servidor rejeita lote.
  - Status: concluída (R-0170).
- **F9-T06 · Render.**
  - Seletores memoizados.
  - Virtualização para listas acima de cerca de 300 itens.
  - Miniaturas no lugar das fotos.
  - Fotos em WebP também no Safari, sem o PNG grande (item da lista "baixa").
  - **Ficha.** Altera `src/plataforma/ui/imagem/converterParaWebp.ts` (+ `.test.ts`), `src/modulos/catalogo/infra/fotoV2.ts` (+ `.test.ts`), `src/modulos/catalogo/ui/produtos/{useProdutoForm.ts,CartaoDoProduto.tsx,AbaDeProdutos.tsx}`, `src/modulos/catalogo/ui/filtros/GruposDeProdutos.tsx`, `src/modulos/estoque/ui/estoque/{AbaDeEstoque.tsx,LinhaDeEstoque.tsx}`, `src/modulos/vendas/ui/pdv/{GradeDoCatalogo.tsx,CardDoProduto.tsx}`, `src/modulos/vendas/ui/historico/{TelaDoHistorico.tsx,CartaoDaVenda.tsx}` e `src/app/layout/AppShell.tsx`; cria `src/plataforma/ui/componentes/ListaVirtualizada.tsx` (+ `.module.css`, `.test.tsx`). IDs: Lista "baixa", PDVCAT-13, PROD-10. Aceite: fallback JPEG no Safari sem PNG grande e respeito a `limiteBytes`, virtualização ativa com ≥ 300 itens, `React.memo`/seletores memoizados e miniaturas `lazy`.
  - Status: concluída (R-0171).
- **F9-T07 · Acessibilidade (WCAG 2.2 AA).**
  - Foco, rótulos e papéis.
  - Contraste.
  - Zoom liberado, com `touch-action: manipulation` para não atrapalhar o PDV.
  - Estado não comunicado só por cor.
  - axe no CI e teste com leitor de tela.
  - **Ficha.** Altera `index.html`, `src/plataforma/ui/estilos/{base.css,tokens.css}`, `src/app/layout/{AppShell.tsx,Navbar.tsx}` e componentes dos módulos com falhas de contraste/rótulo/foco; cria `tests/unidade/acessibilidade.test.tsx` (rodando no `verify`/CI) e `tests/e2e/acessibilidade.spec.ts`. IDs: DoD-20, P-4. Aceite: zoom liberado com `touch-action: manipulation`, foco visível, contraste AA, `axe` com 0 violações sérias/críticas no CI e no E2E (claro/escuro) e navegação por teclado.
  - Status: concluída (R-0172).
- **F9-T08 · Monitor de cota.**
  - `npm run ops:cota` lê o uso diário no Cloud Monitoring (somente leitura).
  - Agendamento opcional no Windows, com sua autorização.
  - Comprova a DoD-17 pelo custo por operação medido na homologação × as premissas do §10, e pelo `ops:cota` numa feira. Acompanha também o armazenamento (§10).
  - **Ficha.** Altera `scripts/ops/lib/leitura.mjs` e `package.json`; cria `scripts/ops/lib/cotaCalculo.mjs`, `scripts/ops/cota.mjs` e `scripts/ops/cota.test.ts`. IDs: DoD-17, §10, RSK-01. Aceite: `ops:cota` somente leitura funciona com Cloud Monitoring/Firestore, projeção §10 ≤ 40% da cota do Spark e testes com rede bloqueada verdes.
  - Status: concluída (R-0173).
- **Release R8 e UAT (Você).** Hosting publicado em homologação (`f2cae250edf73a17`) e produção (`4129d50b9bbf3ecf`, commit `3074f3a`, R-0174); UAT nos tablets pendente.

### F10. Contração e encerramento

- **F10-T01 · M015.** Arquiva a raiz como somente leitura. Remover de vez só com nova confirmação.
  - Status: concluída (R-0177, R-0182); regras M015 (`firestore.rules`, `100%` cobertura) publicadas e migração `M015` aplicada e verificada em `crodiloja-hml` e em produção (`crodiloja-599eb`, `0` erros de esquema/invariantes).
- **F10-T02 · Fim da compatibilidade.** Tira do app qualquer resto do formato v1 e desliga o `allowJs`.
  - Status: concluída (R-0178): `ambiente.ts`, `ambienteAtual.ts` e `vite.config.ts` em TypeScript strict com `"allowJs": false` (DoD-12), remoção dos 7 `mapperV1.ts` e `src/plataforma/infra/v1.ts` de `src/` (DoD-04) e limpeza de código morto (`npm run knip` com `0` achados, DoD-14).
- **F10-T03 · Auditoria final.**
  - `npm run audit:tudo`: schema, invariantes, contadores e resumos, regras, cobertura, tamanho, acessibilidade, segredos e extensões (DoD-26, DoD-27).
  - Resultado em `docs/refatoracao/05-relatorio-final.md`, com a evidência de cada DoD.
  - Status: concluída (R-0179): `scripts/audit/tudo.mjs` (`npm run audit:tudo`), `MAPA.md` com 100% das linhas em status final (DoD-22), backup somente leitura `2026-12-18-f10-auditoria-final` auditado (`0` erros de schema/invariantes/contadores) e `docs/refatoracao/05-relatorio-final.md` publicado.
- **F10-T04 · README novo e runbooks.**
  - Deploy, rollback, backup e restauração, migração e incidente.
  - Adicionar usuário e trocar papel.
  - Criar empresa e loja, convidar pessoas, planos e limites, exportar e encerrar empresa ou loja.
  - Status: concluída (R-0180): `README.md` reescrito e 7 runbooks operacionais em `docs/runbooks/` (+ `docs/refatoracao/runbook-app-check.md`, DoD-23).
- **F10-T07 · Revisão completa de segurança** (D-40), antes do aceite final.
  - Histórico do git e visibilidade do repositório.
  - Regras, Auth, App Check e cabeçalhos.
  - Dependências (`npm audit`).
  - Tentativa de acesso entre empresas e entre lojas da mesma empresa.
  - Status: concluída (R-0181): `docs/refatoracao/06-revisao-seguranca.md`, `npm audit fix` zerando vulnerabilidades de produção (`npm audit --omit=dev` = `0`), gitleaks (`151` commits, `0` vazamentos), cabeçalhos e Auth conferidos em produção, isolamento comprovado (`187/187` regras `100%` + E2E); *Enforce* do App Check adiado por instrução do usuário.
- **F10-T05 · Teste de aceitação final e aceite (Você).**
  - Status: em andamento (aguarda execução e aprovação do usuário nos tablets via `docs/refatoracao/07-roteiro-uat-final.md`, DoD-01/DoD-24).
- **F10-T06 · Fechamento.** Backup final, tag `v2.0.0` e merge em `main`.
  - Status: concluída (R-0182): deploy final em produção (`83bc6f2d60ebfa03` + ruleset `6bc268d9-bf33-46d9-845d-a9901bedb313`), backup final `2026-12-18-final-v2-0-0`, merge local em `main` e tags `prod-20261218-2` e `v2.0.0` (push de `main`/tags aguarda pedido explícito conforme D-40; *Enforce* do App Check adiado pelo usuário).

### Fases de correção F11 a F15 (D-85)

**Origem.** A auditoria de conformidade de 2026-12-21 ([08-auditoria-de-conformidade.md](08-auditoria-de-conformidade.md), R-0183) encontrou três tipos de problema:
- partes não feitas de tarefas dadas como concluídas;
- defeitos com efeito em produção;
- erros nos documentos.

As fases F11 a F15 corrigem só esses achados (`AF-xx`), a pedido do usuário (D-85).

**Como trabalham ("relâmpago")**
- Tarefas curtas, uma por commit, cada uma com `R-nnnn` próprio. Uma tarefa grande vira subtarefas (§0.2).
- Cada achado corrigido ganha um teste que falhava antes e passa depois, no nível mais baixo possível: domínio, caso de uso, regras ou integração. Esse teste vira caracterização para as fases seguintes (RSK-25).
- Ao concluir, o status da tarefa cita os `AF-xx` que ela fechou.
- Uma mudança visível só entra com base num `AF` ou numa decisão `D-xx`, inclusive as D-88 a D-94, que respondem às Q-32 a Q-38 (AGENTS §2.6).
- A produção só é tocada nas tarefas de release (F11-T10, F12-T08, F13-T08 e F15-T06), pelo protocolo do AGENTS §6 e com backup antes.
- Ficam fora destas fases, e seguem como estão:
  - o *Enforce* do App Check (F8-T04);
  - o push de `main` e das tags (D-40);
  - a UAT da v2.0.0 (F10-T05).

**O que cada fase reabre**

| Tarefa dada como concluída | O que falta | Achado | Corrigido em |
|---|---|---|---|
| F4-T03.d (VersionGate) | A versão do app é sempre `0.0.0` | AF-13 | F11-T09 |
| F4-T06 (troca de conta) | O convite sai sem esperar os envios pendentes | AF-19 | F12-T05 |
| F4-T08 e F8-T03 (extensões e `PermissaoGate`) | Registros, seções, alertas e gates montados no app | AF-29 | F14-T02 |
| F6-T02 (app sobre `Empresas`) | Validação de esquema, upcasters e `formatoDosDados` | AF-26 | F14-T01 |
| F6-T02.b2 e F8-T12 (só leitura) | PDV, edição, cancelamento, Preços, Promoções e Formas | AF-17 | F12-T04 |
| F7-T04 (edição v2) | Ajustes legados, contexto de preço e prévia de estoque | AF-04, AF-05 | F11-T04 |
| F7-T07 (estoque v2) | Exclusão de depósito atômica | AF-08 | F11-T07 |
| F8-T01 (equipe) | Um titular só e invariantes no caso de uso | AF-16 | F12-T03 |
| F8-T09 (criar empresa e loja) | Uma criação só, atômica (E-17) | AF-09 | F11-T07 |
| F9-T01 (sincronização incremental) | Gravações locais e conferência da contagem | AF-06 | F11-T05 |
| F9-T02 (vendas e KPIs) | "Sem regra" único e KPIs de quem vê custo | AF-07, AF-30 | F11-T06, F14-T04 |
| F9-T05 (offline) | Valor e reconciliação das vendas pendentes | AF-03 | F11-T03 |
| F9-T08 (cota) | Medição real da DoD-17 | AF-30 | F14-T04 |
| F10-T02 (fim da compatibilidade) | Formato de tela v1 e código morto | AF-25, AF-34 | F13 |
| F10-T03 (auditoria final) | Relatório com DoD sem evidência | AF-41 | F15-T05 |

### F11. Correções de dados e vendas

- **F11-T01 · Recriar depois de excluir** (AF-01, D-87).
  - **Ficha.**
    - **Altera:**
      - `scripts/rules/comuns.rules` (`edicao` e a restauração) e as regras dos módulos que precisarem;
      - `src/modulos/precificacao/infra/repositoriosV2.ts` (`criar` sobre uma regra excluída);
      - `src/modulos/catalogo/infra/repositoriosV2.ts` (`fotos`);
      - o `firestore.rules` gerado.
    - **Contador:** a restauração consome o uso do plano de novo (§4.6, passo 4).
    - **IDs:** §4.6, §5.5 e D-87, e os itens do checklist de regras de preço e de fotos que a tarefa tocar.
    - **Fora:** restaurar outras entidades pela interface. Para elas, só o ponto de encaixe e o teste (AGENTS §2.14).
    - **Aceite:**
      - no emulador, excluir e recriar a regra de preço de uma origem funciona;
      - remover e reanexar uma foto funciona;
      - teste de regras: a restauração é permitida a quem pode criar e negada a um membro de outra empresa e de outra loja;
      - `rules:gerar -- --conferir` e `test:rules` com 100%.
  - Status: concluída (R-0185; fecha o AF-01). A foto já gravava a restauração (`fotos.editar` com `acao: 'restaurar'` e `Uso/atual.fotos` + 1); só as regras a negavam. R-0188: o caso antigo de `tests/integracao/repositorios.test.ts` que esperava a restauração do depósito negada foi invertido (a R-0185 não tinha rodado a suíte inteira).
- **F11-T02 · Teto de estoque por lote na venda, na edição e no cancelamento** (AF-02, D-88, R-0135).
  - **Ficha.**
    - **Decisão:** D-88 (resposta à Q-32).
    - **Altera:** `src/modulos/vendas/aplicacao/vendasV2.ts` (`registrarVendaV2` e `operarNaVenda`) e as regras de estoque e auditoria (D-88).
    - **Começa por:** um teste de integração no emulador com uma venda de 11 pares produto × depósito, que hoje é recusada.
    - **Aceite:**
      - a venda, a edição e o cancelamento acima do teto seguem a D-88, com teste de integração;
      - o E2E de venda sem rede continua passando;
      - o pior caso de acessos das regras é medido e registrado (RSK-24).
  - Status: concluída (R-0198, AF-02; D-88 pela opção (a)). Medido no emulador, que aplica o limite de 1.000 expressões por documento: quem chega nele é o `Estoques/{depósito}`, que confere todas as variantes da operação numa avaliação só (só a conferência do depósito: 15 entradas com o desenrolar até 60; só a da auditoria: 20). Com o desenrolar até 20, um depósito confere 17. A maior venda real tem 7 pares (14 na edição que muda de depósito), e o teto subiu de 10 para 15. A opção (b) não aumentaria o que um depósito comporta. Acessos: 17 no pior caso estático, 3 no emulador, sem mudança. Acima de 15 pares, o servidor recusa o lote, como antes acima de 10 (alerta, rascunho e `ErrosApp`, F11-T03); impedir no PDV depende de nova pergunta (D-88).
- **F11-T03 · Vendas pendentes** (AF-03, F9-T05, DoD-18).
  - **Ficha.**
    - **Altera:** `src/modulos/vendas/ui/pdv/useFinalizarVenda.ts` e o que guarda as vendas pendentes.
    - **Aceite:**
      - o valor de uma venda pendente é o `totalCentavos` dela;
      - depois de recarregar a página, as vendas ainda não confirmadas voltam a aparecer como pendentes e se resolvem quando o servidor confirma;
      - uma venda recusada pelo servidor mostra o alerta, guarda o rascunho e grava em `ErrosApp` (§4.6, passo 7), com um E2E novo da recusa;
      - o E2E de venda sem rede continua passando.
  - Status: concluída (R-0186; fecha o AF-03). A fila já era guardada no aparelho; faltavam o valor e a conferência das herdadas depois de recarregar.
- **F11-T04 · Edição de venda** (AF-04, AF-05, F7-T04, VENEDI-09).
  - **Ficha.** Duas subtarefas:
    - **T04.a · Domínio.**
      - `calcularModoLegado` (`src/modulos/vendas/dominio/edicao/edicaoV2Legado.ts`) recebe e preserva os `ajustesOriginais` e limita o desconto ao subtotal.
      - Teste de domínio: uma venda legada com desconto, antes e depois de remover itens.
    - **T04.b · Tela** (`useEditarVenda.ts` e `edicaoParaVendaV2.ts`):
      - o campo de desconto abre com o desconto manual, e não com o total;
      - um erro ao carregar o contexto ou ao trocar a origem aparece e trava o Salvar;
      - os itens novos levam os nomes de categoria e coleção;
      - a observação aceita os 2.000 caracteres do esquema;
      - trocar a origem troca o `contextoPreco`;
      - a prévia de estoque usa a mesma conta da gravação (v2).
  - **Aceite:**
    - um teste que falhava antes para cada item;
    - os E2E da edição passando;
    - o VENEDI-09 corrigido na matriz.
  - Status: concluída (R-0187 e R-0189; fecha o AF-04 e o AF-05). T04.a (R-0187): desconto limitado ao subtotal e ajustes gravados preservados, encolhidos na proporção quando o desconto é limitado; o domínio já recebia os `ajustesOriginais`, e quem não os passava era o hook. T04.b (R-0189): o hook passa os ajustes gravados; o campo de desconto abre com o manual; erro ao carregar o contexto ou a regra da origem aparece e trava o Salvar (que também espera as leituras); itens novos com os nomes de categoria e coleção; observação até 2.000 caracteres; trocar a origem grava a regra vigente da origem nova, com a versão, no `contextoPreco` (a porta `carregarRegraVigente` passou a devolver `{ regra, versao }`); a prévia do estoque usa `previaDaEdicaoV2`, a conta da gravação, por variante e depósito.
- **F11-T05 · Sincronização incremental** (AF-06, F9-T01).
  - **Ficha.**
    - **Altera:** `src/plataforma/infra/sync/sincronizacaoIncremental.ts`.
    - **Começa por:** um teste de integração no emulador, com o aparelho sem servidor (`test:integracao`), que reproduz o defeito.
    - **Aceite:**
      - o que se cria, edita ou exclui no próprio aparelho aparece na hora, também sem rede;
      - um documento excluído sai da lista;
      - a contagem é conferida depois de as mudanças chegarem, e não há releitura completa quando só faltava aplicar as mudanças;
      - os erros vão para `ErrosApp`.
  - Status: concluída (R-0195).
- **F11-T06 · Um só cálculo do "sem regra"** (AF-07, AF-38, D-68).
  - **Ficha.**
    - **Altera:** `src/modulos/relatorios/dominio/resumoDoDia.ts` e `src/modulos/vendas/dominio/historicoV2.ts`, que passam a usar a mesma função do domínio.
    - **Qual conta vale:** a do v1 (`tests/referencia/v1/`, D-18). Se o v1 não decidir, pergunte.
    - **Venda de R$ 0:** a primeira do dia numa categoria grava `totalCentavos: 0`.
    - **Resumos já gravados:** se mudarem, o recálculo vai por script com simulação e, na produção, pelo protocolo do AGENTS §6 (RSK-18).
    - **Aceite:**
      - teste diferencial entre os dois caminhos, com as vendas sintéticas;
      - `audit:invariantes` sem diferença.
  - Status: concluída (R-0190: a conta única em `semRegra.ts`, os resumos com `semRegraCentavos` na `schemaVersao` 3, as regras e o teste diferencial; fecha o AF-38. R-0191: `audit:recalcular -- --env hml|prod`, com simulação, código de confirmação e, na produção, o plano tirado do `--backup-antes`). O recálculo dos resumos já gravados vai na F11-T10, depois das regras novas.
- **F11-T07 · Atomicidade e concorrência** (AF-08, AF-09, AF-10).
  - **Ficha.** Três subtarefas:
    - **T07.a · Exclusão de depósito** (`useDepositos.ts` e `src/modulos/estoque/infra/repositoriosV2.ts`): desligar as origens, transferir ou zerar o estoque e excluir o depósito viram uma operação só, num lote ou numa transação (§4.4), sem deixar `depositoPadraoId` vazio.
    - **T07.b · Criar empresa e loja** (E-17, F8-T09): um caso de uso só, usado pelo app e por `scripts/admin/empresa.ts`, num lote (até 500 operações) ou retomável sem duplicar.
    - **T07.c · Foto concorrente** (`src/modulos/catalogo/infra/repositoriosV2.ts`): a troca de foto é detectada pelo que o formulário mudou, e não comparando miniaturas, e a `versao` (§4.4) recusa a gravação desatualizada.
  - **Aceite:**
    - teste de integração com uma falha simulada no meio de cada operação, sem estado parcial;
    - teste de concorrência com dois aparelhos (`test:integracao`).
  - Status: concluída (R-0196, R-0197, R-0199). T07.c concluída (R-0196, AF-10). T07.b concluída (R-0197, AF-09): o script roda o caso de uso do app num banco em memória e grava num commit só; no app, as regras pedem um lote por contador do plano, e a criação ficou retomável (cada passo pula o documento que já existe; a tela repete a loja com o mesmo id). T07.a concluída (R-0199, AF-08; D-95 e D-96): com o teto de entradas por auditoria (`TETO_DO_ESTOQUE_DELTA`, 15 desde o R-0198) e um contador `Estoques/{depósito}` por lote, um depósito com mais variantes que o teto não se zera nem se transfere num lote só; a exclusão ficou retomável, e o último lote leva a última operação de estoque, a exclusão, o padrão novo, o uso e as origens desligadas (ponto de extensão `estoque.participantesDaExclusaoDoDeposito`, que o `app/` liga às origens).
- **F11-T08 · Recarga só quando necessária** (AF-11).
  - **Ficha.**
    - **Altera:** `src/app/layout/AppShell.tsx` (`precarregarTelas`) e `src/app/recarga.ts`.
    - **Aceite**, com um teste de unidade para cada caso:
      - uma falha ao pré-carregar uma tela em segundo plano não recarrega a página;
      - a recarga continua valendo quando a pessoa abre uma tela que não carrega depois de um deploy.
  - Status: concluída (R-0192, R-0193).
- **F11-T09 · Versão do app** (AF-13, D-44, D-86).
  - **Ficha.**
    - **Altera:** o `package.json` (versão da release), o que grava `appVersao` e, se precisar, o `VersionGate`.
    - **Aceite:**
      - o build mostra a versão da release e a grava nas vendas e na auditoria;
      - teste do `VersionGate`: com `versaoMinimaApp` maior que a do aparelho, bloqueia e mostra "Atualizar agora"; com uma menor ou igual, abre;
      - o passo 1 do AGENTS §7 (da versão ao commit, pela tag) funciona.
  - Status: concluída (R-0194). A tag `v2.0.1` é criada, só no repositório local, no commit publicado pela F11-T10.
- **F11-T10 · Release R9 (`v2.0.1`).**
  - Roteiro do §9:
    1. `verify`, `test:rules`, `test:integracao` e `test:e2e`;
    2. homologação e smoke test;
    3. backup;
    4. pedido de confirmação do Hosting e das regras (AGENTS §6);
    5. `versaoMinimaApp` só se a release exigir (D-86);
    6. registro.
  - Da F11-T06 (R-0190, R-0191): depois das regras e do app, o recálculo dos resumos (`audit:recalcular -- --env hml` na homologação; na produção, `--env prod --backup-antes <backup de agora>`, com o seu próprio pedido do AGENTS §6) e um `audit:invariantes` sobre um backup novo. O recálculo nunca vem antes das regras novas: as de hoje recusam a fatia com o `semRegraCentavos`, e o incremento seguinte de um app falharia.
  - Status: concluída (R-0200, R-0201). Portões, homologação e deploy do Hosting e das regras na produção (Hosting `8585496fcf77fb2e`, ruleset `0303d5af-…`, commit `dbec3a5`, tag local `v2.0.1`) no R-0200; `versaoMinimaApp` `2.0.1` (D-86) e os 7 resumos da produção recalculados na `schemaVersao` 3, com `audit:invariantes` ok e 0 diferenças num backup novo, no R-0201. Com ela, a F11 está concluída.

### F12. Regras, acesso e sessão

- **F12-T01 · Situação das lojas** (AF-14, D-89, DoD-28).
  - **Ficha.**
    - **Decisão:** D-89 (resposta à Q-33).
    - **Altera:** `titularMudaEmpresa` (`src/plataforma/regras.rules`), as regras de `Lojas` e o caso de uso de encerrar loja.
    - **Regra:** a cópia `situacaoLojas` só muda junto com o documento da Loja correspondente, no mesmo lote, e só para um id de Loja que existe.
    - **Aceite**, em testes de regras:
      - são negados: o titular reativar uma loja encerrada (D-89), ativar um id sem Loja e passar do limite de lojas;
      - um membro de outra empresa e um de outra loja são negados.
  - Status: concluída (R-0203). A empresa só aceita a cópia nova com a loja da operação do `Uso/atual` gravada no mesmo lote, e a loja só com a cópia igual à sua no fim do lote; o titular cria a loja ativa e não reativa a encerrada. O lote da loja fica em 17 de 20 na conta estática, no cabeçalho do `firestore.rules`. O caso de uso de encerrar já gravava a loja, a cópia e o uso juntos e não mudou.
- **F12-T02 · Auditoria e estoque conferidos** (AF-15, D-74, RSK-24).
  - **Ficha.**
    - **Altera:** `temConferenciaDaAuditoria` (`src/plataforma/regras.rules`), `estoqueMovido` (`src/modulos/estoque/regras.rules`) e as regras de `Versoes`.
    - **Começa por:** medir o pior caso de acessos das regras (hoje 17 de 20).
    - **Aceite:**
      - são negados um ajuste de estoque sem `MovimentosEstoque` e uma auditoria que não corresponde à entidade gravada;
      - `Versoes` exige `existsAfter` nas entidades da empresa, se couber no limite;
      - o que não couber vira decisão registrada, com a medição;
      - o cabeçalho do `firestore.rules` mostra o novo pior caso.
  - Status: concluída (R-0202). Tudo coube no limite: a auditoria passou a 1 acesso (era 5), e o lote da venda a 13 de 20 na conta estática (era 17); `Versoes` com `existsAfter` nas 4 entidades versionadas da empresa.
- **F12-T03 · Equipe: um titular só e invariantes no caso de uso** (AF-16, §5.3, D-93).
  - **Ficha.**
    - **Decisão:** D-93 (resposta à Q-37).
    - **Cria:** as invariantes da equipe em `src/modulos/equipe/aplicacao/`, numa transação. A `TelaDeEquipe.tsx` passa a só mostrar o motivo da recusa.
    - **Interface:** não oferece um segundo titular. A transferência é só do admin da plataforma, por script ou pelo painel, com registro (D-93).
    - **Aceite:**
      - teste do caso de uso em memória e teste de integração no emulador para cada invariante do §5.3;
      - E2E da equipe passando.
  - Status: concluída (R-0204). Caso de uso `salvarMembroDaEquipe` (`src/modulos/equipe/aplicacao/salvarMembro.ts`), com as invariantes conferidas na transação da gravação contra os membros do servidor: exatamente um titular ativo quando a mudança toca no titular, e a loja ativa sem perder quem a administre. A tela só mostra o motivo e não oferece o papel de titular (SHELL-33). As regras negam a quem não é admin criar, mudar ou desativar um titular, e a todos o convite de titular (D-93). A transferência pelo admin, por script ou painel, não foi construída: fica como sugestão (AGENTS.md §2.12).
- **F12-T04 · Só leitura em todas as telas e sessão que acompanha o membro** (AF-17, AF-18, D-47).
  - **Ficha.**
    - **Telas:** PDV, edição, cancelamento, Preços, Promoções e Formas passam a perguntar "pode fazer esta ação?" (D-47), levando em conta a situação da empresa e da loja.
    - **Sessão:** escuta o documento do membro e chama `atualizarAtor`. Um membro desativado sai da loja.
    - **Aceite:**
      - E2E com empresa suspensa e com loja encerrada em cada uma dessas telas;
      - teste de unidade da sessão com troca de papel e com desativação.
  - Status: concluída (R-0206). As seis telas perguntam pela ação com `usePodeOpcional(acao, true)`, que também nega no modo somente leitura: o PDV desliga "Finalizar" ("SOMENTE LEITURA"), o histórico esconde "Editar" e "Cancelar", Preços e Promoções escondem criar, pausar, editar e excluir, e Formas desliga os campos e esconde "Salvar" (SHELL-35). A sessão ouve `Membros/{uid}` (`acompanharMembro`, no gate): papel novo troca o ator pelo `atualizarAtor`; desativado, excluído ou sem papel na loja aberta, a conta sai da loja e as lojas são lidas de novo (SHELL-36). O admin da plataforma não é acompanhado, e um documento ausente no cache não tira ninguém da loja.
- **F12-T05 · Convite** (AF-19, D-90, RSK-20).
  - **Ficha.**
    - **Decisão:** D-90 (resposta à Q-34).
    - **Altera:** `src/modulos/equipe/ui/TelaDeConvite.tsx` e as regras de `aceiteDeConviteDoMembro`.
    - **Saída da conta:** segue a mesma regra da troca de conta, só sem envios pendentes e pelo `prepararConta` (F4-T06).
    - **Conforme a D-90:** quem não tem conta recebe uma conta criada pelo admin, e a tela de convite explica isso; o `email_verified` entra no aceite se essas contas puderem nascer verificadas.
    - **Aceite:**
      - E2E do convite com envios pendentes, em que a saída é bloqueada;
      - E2E da entrada de quem não tem conta (D-90);
      - teste de regras do aceite.
  - Status: concluída (R-0208). A tela do convite só liga uma conta que já existe e explica como conseguir uma (D-90, opção a): o admin cria a conta no console do Firebase, e a pessoa define a senha em "Esqueci minha senha" (`docs/runbooks/usuarios-e-papeis.md`). A conta que entra pelo convite prepara o aparelho pelo `prepararConta`, e o "Sair" do convite usa o `sairDaConta`, que só sai sem envios pendentes (SHELL-39). **`email_verified`:** fica fora do aceite. O console do Firebase cria a conta sem o e-mail verificado, e o projeto não tem ferramenta que crie contas; a D-90 só põe o `email_verified` no aceite se essas contas puderem nascer verificadas, e o torna obrigatório quando o cadastro for religado (opção b). As regras não mudaram, e o aceite ganhou testes próprios (`tests/rules/v2/conviteAceite.test.ts`). O `criarConta` da porta `Autenticacao` e a política de senha (`src/modulos/equipe/dominio/senha.ts`) ficam para a opção b.
- **F12-T06 · Entrada na loja, acesso do admin e `Usuarios/{uid}`** (AF-12, AF-20, AF-21, D-71).
  - **Ficha.**
    - **Altera:** `entrarNaLoja` (`src/app/composicao.ts`), `src/app/gates/EmpresaLojaGate.tsx` e o repositório de `Usuarios`.
    - **Acesso do admin:** grava o `AcessoDaPlataforma` em toda entrada numa empresa de cliente, inclusive pela URL e pela última loja lembrada.
    - **Gate:** mostra o motivo da falha e distingue "sem acesso" de "não deu para ler".
    - **`entrarNaLoja`:** não segue em frente quando a leitura da empresa falha.
    - **`Usuarios/{uid}`:** gravado por um repositório só, pela `UnidadeDeTrabalho`, sem disputa entre `ultimoContexto` e `aceites`. A escolha da loja lê o `ultimoContexto` (§4.6, passo 3).
    - **Aceite:**
      - E2E do admin entrando pela URL, com o acesso registrado;
      - teste de integração das duas gravações do primeiro acesso;
      - teste do gate com falha de leitura.
  - Status: concluída (R-0207). A entrada saiu de `composicao.ts` para `src/app/entradaNaLoja.ts`: o admin que não é membro da empresa recebe `acesso.motivoNecessario` até registrar o acesso, e o gate pede o motivo (`TelaDoMotivo`), que grava o `AcessoDaPlataforma` pelo mesmo registro do "Acessar" do painel (`src/app/acessosDaPlataforma.ts`). O registro vale para a empresa enquanto o app fica aberto nesta conta; recarregar, entrar pela URL ou pela última loja lembrada pede de novo. A leitura da empresa que falha não abre a sessão, e o gate mostra o motivo de cada recusa e de cada falha (SHELL-37). O `Usuarios/{uid}` é gravado só pelo repositório do usuário, numa fila e por transação com a `versao`, com uma nova tentativa quando a transação perde a disputa; o gate lê o `ultimoContexto` antes da chave do aparelho (SHELL-38). Nenhuma regra mudou.
- **F12-T07 · Ajustes de tenancy e da dependência nas regras** (AF-22, AF-23, AF-24, D-94).
  - **Ficha.**
    - **Chave do aparelho:** `crodiloja_erros_enviados` passa a levar a conta, a empresa e a loja (AGENTS §2.13).
    - **Regras de `origens`:** `src/modulos/origens/regras.rules` deixa de usar a ação declarada em `vendas` (D-72).
    - **Equipe:** o gerente de uma loja lê só os membros e os convites das suas lojas (D-94).
    - **Aceite:**
      - teste da chave;
      - teste de regras da equipe com o gerente de outra loja;
      - `check:dependencias` verde.
  - Status: concluída (R-0205). Os erros já enviados ficam em `erros:{uid}:{empresa}:{loja}:enviados` (ou na chave da conta, sem loja), e a chave antiga é apagada. A `edicao.editar` passou para `origens`, e o gerador recusa num trecho de regras a ação de um módulo de que o dono não depende. O gerente de uma loja lê só os membros e os convites das suas lojas, e a tela dele consulta pela loja aberta (`lojas.<id> in papéis`), filtro que as regras provam (SHELL-34). Coube no limite: só leituras mudaram, e a conta dos lotes não mudou (venda 13 e loja 17 de 20).
- **F12-T08 · Release R10 (`v2.0.2`).**
  - Roteiro do §9, com Hosting e regras, pelo AGENTS §6.
  - Status: concluída (R-0209 a R-0212).
    - **R-0209:** `version` `2.0.2` no commit publicado, `47fda34`.
    - **R-0210:** portões e homologação, com o Hosting `d428b378d2244412`, o ruleset `778411c9-…` e o `versaoMinimaApp` `2.0.2`.
    - **R-0211:** deploy do Hosting e das regras na produção: Hosting `4a59d9bed682d572` e ruleset `96484a9a-…`, com rollback para `8585496fcf77fb2e` e `0303d5af-…`.
    - **R-0212:** na produção, `versaoMinimaApp` `2.0.2` (D-86) e um backup novo com as três auditorias (`schema` e `invariantes` ok, `recalcular` com 0 diferenças); a tag local `v2.0.2`.
    - Com ela, a F12 está concluída.

### F13. Fim do formato de tela v1 (D-84, DoD-04)

**Regras da fase**
- **Comportamento preservado** (D-18): nenhum teste de caracterização muda, e uma diferença visível só entra com registro e base (AGENTS §2.6).
- **Um módulo por subtarefa**, em sequência (D-81), cada uma com as linhas do MAPA atualizadas (RSK-23).
- **E2E, `test:visual` e `test:golden`** rodam em cada subtarefa.
- **D-97 (2026-12-22):** a T01 passa a sessão inteira para as entidades, com conversores provisórios no `ui/` de cada módulo dono para as telas que ainda leem o formato de hoje; da T02 à T06, cada módulo tira a sua conversão (proposta A). Os testes E2E, visuais, de golden master e diferenciais não mudam; os de integração e de unidade passam para o listener tipado, com os mesmos cenários (proposta B). A T07 pega todos os tipos e conversores do v1 (proposta C), e o sentinela `'all'` do depósito sai na T03 (proposta D).
- **D-98 (2026-12-23):** o `test:visual` compara com a base `crodiloja-dados\capturas\f13-base` (R-0213), sem refazer as capturas "antes"; o teste visual "PDV › descontos", que já falha na base, fica para a F15-T03. A fase segue da T02 à T07 sem pausa, com um commit por tarefa.

**Tarefas**
- **F13-T01 · Sessão sobre as entidades** (AF-25, AF-30).
  - `src/app/colecoesDaSessao.ts` passa a usar os listeners tipados (`ouvir`) dos repositórios e stores tipadas.
  - Um listener por coleção (§4.4), inclusive `Origens`.
  - **Aceite:** nenhum `ouvirParaTelaV1` na sessão; um teste conta os listeners por coleção.
  - Status: concluída (R-0213). As stores guardam as entidades (os saldos viraram uma coleção da sessão do estoque, separada dos produtos), e as listas das telas (`sessao.listasDaTelaV1`) são calculadas delas pelos conversores provisórios dos módulos (D-97, A). Sai a 2ª escuta de `Origens` das regras.
- **F13-T02 · Catálogo** (AF-25).
  - Telas de produtos, categorias, coleções e fotos sobre as entidades, em centavos, sem ida e volta em reais.
  - Saem `classificacoesParaTelaV1` e `produtosParaTelaV1` (`catalogo/ui/listasDaTelaV1.ts`, D-97).
  - Status: concluída (R-0214). As abas de Produtos, Categorias, Coleções e Estoque (os produtos, as categorias e as coleções) leem as entidades com os saldos (`useProdutosDaTela`), e o formulário grava `DadosDoProduto`, em centavos. O `classificacoesParaTelaV1` e o `produtosParaTelaV1` ficam enquanto Preços (T04), PDV (T05) e histórico (T06) os usam, e saem com o último deles.
- **F13-T03 · Estoque** (AF-25).
  - Telas de estoque, depósitos e histórico sobre as entidades.
  - Sai o `consultarEstoqueV1`, e o `depositosParaTelaV1` (D-97).
  - Sai o sentinela `'all'` (`TODOS_OS_DEPOSITOS`), convertendo o valor já guardado no aparelho (D-97, D; AGENTS §2.15).
  - Status: concluída (R-0215). As telas do estoque, o PDV e o modal das origens leem os depósitos como entidades, e o estoque recebe as origens como entidades, pela forma (`OrigemDoEstoque`). O saldo das telas vem de `dominio/saldos.ts` (o mesmo número do `consultarEstoqueV1` com o saldo v2). "Todos" é `null` (vazio na seleção guardada), e o `'all'` guardado até a v2.0.2 é apagado ao abrir a sessão. A única asserção E2E que mudou é a que conferia o próprio `'all'` guardado (D-97, D prevalece sobre a B nesse ponto). O `consultarEstoqueV1` e o `TODOS_OS_DEPOSITOS` ficam só no código v1 (`estoqueV1.ts` e `movimentosV1.ts`), que a T07 leva para `scripts/migrations/lib/v1/`.
- **F13-T04 · Preços, promoções, pagamentos e origens** (AF-25, AF-32).
  - Sai o sentinela `['todas']` (AGENTS §2.15).
  - A edição de promoção preserva `escopo.lojaIds` e `disponivelEm`.
  - Saem `regrasParaTelaV1`, `promocoesParaTelaV1`, `formasParaTelaV1` e `origensParaTelaV1` (D-97).
  - Status: concluída (R-0216). As abas de regras, promoções e formas, o topo, o modal das origens e a origem atual leem as entidades e gravam `DadosDaRegra`, `DadosDaPromocao` e `ConfigDePagamentos`, em centavos e bp; os repositórios não recebem mais o formato de tela v1. "Todas as origens" é `null`, sem o `['todas']`. A edição da promoção mantém o `escopo.lojaIds` gravado (antes, voltava a `null`), e a do produto, o `disponivelEm` (já mantinha; o teste confere). Como na T02, os conversores ficam enquanto o PDV (T05: regras, promoções e formas) e o histórico (T06: origens e regras) os usam, e saem com o último deles.
- **F13-T05 · PDV** (AF-25, AF-27).
  - Saem os conversores `*DeLegado` de `useVendaDoPdv.ts`.
  - O carrinho guarda o `vendaId` no rascunho desde o primeiro item (§4.6), e reenviar não cria outra venda.
  - Status: concluída (R-0217). O PDV lê as entidades da sessão (produtos, categorias, origens, regras, promoções e formas), pelo domínio dos módulos donos (`regrasDaVenda`, `promocoesDaVenda`, `configDePagamentosDasFormas`, `itemPrecificavelDoProduto` e `produtoDoCarrinho`), em centavos e bp. Saíram o `promocoesParaTelaV1` e o `formasParaTelaV1` (o PDV era o último usuário), e as contagens das abas passaram a contar as entidades sem as excluídas (adiantado da T07, porque a vista das promoções saiu). O rascunho guarda o `vendaId` desde o 1º item; a venda que já está no cache do aparelho com esse id não é gravada de novo (`jaRegistrada`), e a recusada volta ao carrinho com o id dela (item novo PDVVEN-36). O `regrasParaTelaV1`, o `origensParaTelaV1`, o `produtosParaTelaV1` e o `classificacoesParaTelaV1` ficam só para o histórico (T06); o `produtoDoCarrinhoDeLegado` e o `itemPrecificavelDeProdutoV1`, sem uso no PDV, ficam para a T07 (os testes diferenciais e o golden master ainda os usam).
- **F13-T06 · Histórico e edição** (AF-25).
  - Saem `vendaParaTelaV1.ts` e `vendaDaTelaV1.ts`.
  - O histórico e a edição usam a venda v2.
  - Status: concluída (R-0218). O histórico e a edição leem a `VendaListada` (a `VendaV2` gravada, com o id, a versão e o custo de cada item, em centavos) e as coleções da sessão como entidades (origens, produtos com os saldos, pelo novo `catalogo/publico/ui/produtosDaTela.ts`, categorias e coleções); a exibição e a digitação continuam em reais (D-81). O `editar` recebe a edição v2 (`EdicaoDaVendaV2`: as escolhas da tela e o cálculo do `calcularEdicaoV2`, em centavos), e o `registrar`, só a venda do PDV (`VendaDoPdvV2`): os ramos do formato de tela saíram do repositório, com o `vendas.ouvirParaTelaV1`. Saíram do `src/` o `vendaParaTelaV1.ts` e o `vendaDaTelaV1.ts` (o que as migrações M012 e a reversão do corte usam foi para `scripts/migrations/lib/v1/`; o que é genérico, para `vendas/infra/documentoGravado.ts` e `vendaDoHistorico.ts`), o `src/app/listasDaTelaV1.ts` (`sessao.listasDaTelaV1`) e os `ui/listasDaTelaV1.ts` de origens, catálogo e precificação. Sem uso depois disso, saíram também o `src/plataforma/infra/telaV1.ts` e o `src/plataforma/ui/dados/listaDaTelaV1.ts` (adiantados da T07, para o `knip` dar 0). Os testes de integração e de unidade mandam a venda do PDV e a edição v2 (`tests/suporte/vendaDoPdv.ts`), com os mesmos números (D-97, B).
- **F13-T07 · Remoção final e código morto** (AF-25, AF-33, AF-34, DoD-04, DoD-14).
  - **Saem:**
    - `telaV1.ts`, `ajusteDaTelaV1` e `src/modulos/precificacao/dominio/legado.ts`;
    - `src/app/listasDaTelaV1.ts`, `src/plataforma/ui/dados/listaDaTelaV1.ts` e os tipos `ObjetoDeTelaV1` e `ListaDeTelaV1`, com os demais tipos e conversores do formato v1 (D-97, C);
    - o código morto listado no AF-34 e os comentários que afirmam o que o código não faz.
  - O código de domínio v1 que só as migrações e os testes usam vai para `scripts/migrations/lib/v1/` (D-97, C). O `formatarReaisV1` e a digitação em reais continuam (D-81).
  - O `knip.json` volta a ter só entradas reais, e o `knip` dá 0 sem máscara.
  - Cada linha do MAPA tocada ganha o destino real.
  - Status: concluída (R-0219). Nenhum tipo nem conversor do formato de tela v1 sobrou no `src/`, nem em comentário (`ObjetoDeTelaV1`, `ListaDeTelaV1`, `*ParaTelaV1`, `*DaTelaV1`, `*ParaTelaV2`, `*DeLegado` e os `legado.ts`). O código v1 que as migrações, o golden master e os diferenciais usam foi para `scripts/migrations/lib/v1/` (`dinheiro`, `precificacao`, `promocoes`, `pagamentos`, `estoque` e `vendaDoPdv`, com os testes), e esses testes mudaram só as linhas de import; os leitores do documento v2 gravado foram para a infra (`precificacao/infra/regraDoDocumento.ts` e `promocoes/infra/promocaoDoDocumento.ts`); o que só os próprios testes usavam saiu com os casos (os planejadores e a consulta v1 do estoque, a edição v1, a máquina do campo de desconto do `checkout@1`, os inicializadores de teste, o `resolverRegraAtivaPelaUltima`, a `VendaGravada`, o `ajusteDaTelaV1.ts`, o `listasDeTela.ts` e as listas de tela da `storeDeColecao`); o PDV recebe só o ranking dos `Resumos`, o depósito novo chega como objeto e o histórico lê só centavos. O `knip.json` perdeu a entrada `src/modulos/*/publico/*/index.ts`, e o `knip` dá 0: saíram 3 `publico/*/index.ts` sem importador e as reexportações e os tipos sem uso; ficaram com `@public` só o `MotivoDaEdicaoV2` (E-06) e o `ImportadorDePlanilha` (E-28). Divergências da ficha: o `depositoPadraoV1` e o `planejarAjusteV1` não eram usados pela reversão (só citados em comentário) e saíram como código morto; o `digitarDesconto` e o `CAMPO_INICIAL` do domínio só tinham uso nos testes (o `digitarDesconto` da edição é outro) e saíram também; fora do inventário, saíram pela mesma regra o `filtrarVendasV1` e o `vendaRegistradaDeV1` (só os próprios testes); o `extensao.test.tsx` usa o `configDePagamentosDasFormas`, e os demais testes de unidade e de integração, o `configDeTeste`.
    - Com ela, a F13 está concluída (R-0213 a R-0219): nenhuma tela, store ou repositório usa o formato de tela v1 (DoD-04), e o `knip` dá 0 sem máscara (DoD-14). Nada foi publicado na T07: a F13 sai na R11 (`v2.0.3`), na F13-T08 (D-99).
- **F13-T08 · Release R11 (`v2.0.3`)** (D-99).
  - Roteiro do §9 com o AGENTS §6: os portões no commit da release, a homologação com fumaça, o backup e as auditorias da produção, e o deploy só do Hosting na produção, com a sua confirmação. As regras, os índices e o `versaoMinimaApp` não mudam (D-99).
  - Depois: a tag local `v2.0.3` no commit publicado e o §8 do AGENTS.md.
  - Status: concluída (R-0220: a versão `2.0.3`; R-0221: os portões, a homologação com o Hosting `586b3fed00f4cb04`, o backup `2026-12-28-pre-r11` auditado e a simulação do Hosting na produção; R-0222: o Hosting `a279509cd8946cd4` na produção, com fumaça, o backup `2026-12-28-pos-r11` auditado e a tag local `v2.0.3`). Com ela, a F13 está publicada.

### F14. Plataforma: esquemas, extensões, limites e custo de leituras

**Regras da fase** (D-100 a D-104, R-0223): a fase segue em sequência, com um agente só e um commit por tarefa ou subtarefa. Os achados AF-48 a AF-53, do mapeamento feito antes dela, entram nas tarefas que mexem nos mesmos arquivos (D-101). Nada vai para a produção: a F14 sai na R12, com a F15 (D-99).

- **F14-T01 · Validação de esquema e conversão de versões** (AF-26, §4.4, §4.5, §5.1, D-64, D-100).
  - **Mappers v2:** validam o documento lido com os esquemas (`zod/mini`) e convertem as versões antigas pela `schemaVersao` (upcasters).
  - **Documento inválido:** vira erro registrado em `ErrosApp`, sem derrubar a tela.
  - **`formatoDosDados`:** o app o lê e só abre uma empresa num formato que conhece.
  - **Aceite:**
    - teste de cada mapper com um documento válido, um inválido e um de versão antiga;
    - `check:bundle` dentro do limite (D-79).
  - Status: concluída (R-0224). A conferência fica na leitura, antes de todos os mappers, e não dentro de cada um: o leitor da sessão, o global, a transação e as participações passam pelo formato da coleção (`src/plataforma/infra/leituraConferida.ts`), montado no `app/` a partir dos manifestos (`src/app/formatosDasColecoes.ts`). O documento fora do formato segue para o mapper tolerante (D-18) e vai uma vez por coleção e motivo para o `ErrosApp`; o que não veio confirmado do servidor (cache ou gravação pendente) só é convertido, porque o cache pode guardar um contador incompleto. Os resumos gravam a `schemaVersao` 3 e convertem a 2 (`resumoDaVersao2`). A empresa num `formatoDosDados` desconhecido não abre (SHELL-40). Os testes: o contrato de cada esquema também pela leitura do app, a versão 1 e a mais nova em cada coleção, a conversão dos resumos, e a integração inteira sem nenhum documento fora do formato. Bundle depois do login medido em 259,96 kB (limite 261) e total em 476,57 kB (limite 477,5).
- **F14-T02 · Pontos de extensão montados** (AF-29, AF-48, §4.8, D-73, DoD-27).
  - **Raiz de composição:** os registros são montados no `app/`, e não congelados nos módulos.
  - **Seções:** o `requerRecurso` chega até elas.
  - **Alertas:** as fontes são montadas.
  - **Telas:** usam o `PermissaoGate` e o `RecursoGate`.
  - **Shell:** o `AppShell` deixa de conhecer cada provedor e passa a usar slots.
  - **`composicaoF8.ts`:** sem `lojaId: 'principal'` fixo. O mesmo vale para o admin e para o fuso do aceite do convite (AF-48).
  - **Aceite:**
    - o módulo de `tests/extensao/` passa pelo app montado, sem editar `modulos/`;
    - `check:dependencias` verde.
  - **Divisão** (R-0225), um commit por subtarefa:
    - **T02.a:** o AF-48. As operações da empresa (o admin e o aceite do convite) abrem a sessão da empresa, sem loja, e o contador de uso dela não recebe fuso;
    - **T02.b:** os registros congelados dentro dos módulos passam a ser montados no `app/`, e o registro de relatórios é instanciado;
    - **T02.c:** o `requerRecurso` chega às seções, às abas e aos módulos de interface, e as fontes de alerta são montadas;
    - **T02.d:** o `PermissaoGate` e o `RecursoGate` vão para a `plataforma/ui` e são usados nas telas;
    - **T02.e:** os provedores do `AppShell` entram por um ponto de extensão;
    - **T02.f:** o módulo de `tests/extensao/` passa pelo app montado.
  - Status: concluída (R-0225 a R-0230), uma subtarefa por commit:
    - T02.a (R-0225): as operações da empresa sem loja inventada;
    - T02.b (R-0226): os registros do domínio montados em `src/app/registrosDoDominio.ts`. Ficam congeladas a composição de cada motor (D-73) e as formas das migrações;
    - T02.c (R-0227): o `requerRecurso` nas seções, nas abas e nos módulos de interface, e as fontes de alerta montadas na faixa de avisos do shell, sem leitura enquanto não houver fonte;
    - T02.d (R-0228): o `PermissaoGate` e o `RecursoGate` na `plataforma/ui/sessao`;
    - T02.e (R-0229): os provedores do `AppShell` num registro;
    - T02.f (R-0230): o módulo de `tests/extensao/` pela montagem do app (`montarInterfaceDoApp`, a raiz de composição e o registro dos provedores), com o `check:dependencias` verde.
- **F14-T03 · Limites do plano na tela** (AF-28, AF-49, §4.6, D-59, D-102).
  - **Sessão:** carrega `Uso/atual`, que as regras passam a deixar ler a quem pode criar um cadastro com limite (D-102).
  - **Formulários com limite:** mostram "N de M" antes de salvar e exigem conexão.
  - **Restaurar:** consome de novo (D-87).
  - **Aceite:**
    - E2E com um plano de teste de limite baixo;
    - sem limite (plano `interno`), nada muda.
  - **Subtarefas**, uma por commit:
    - **T03.a:** a regra de leitura do `Uso/atual` (D-102);
    - **T03.b:** a sessão com os limites e o uso, e a conferência do caso de uso no servidor, que exige conexão;
    - **T03.c:** o "N de M" nos formulários com limite, sem salvar sem conexão;
    - **T03.d:** o E2E com um plano de limite baixo, também na restauração.
  - Status: concluída (R-0231 a R-0234).
- **F14-T04 · Custo de leituras** (AF-30, AF-50, D-91, §10, DoD-17).
  - **Decisão:** D-91 (resposta à Q-35).
  - **Lucro do período:** calculado só sob pedido, num botão, com o período limitado (D-91). A tarefa propõe o tamanho máximo do período, com a medição de custo, e o confirma com o usuário. Mudança visível: checklist e matriz atualizados.
  - **PDV:** deixa de escutar `Estoques` sem perder o que mostra hoje (D-18). Se não der, o §10 passa a contar esse listener, com decisão registrada.
  - **`ops:cota`:** troca os valores fixos pelo custo por operação medido, com a contagem de leituras por fluxo no emulador e na homologação. **Decisão do usuário (R-0236):** a medição fica só no emulador; as leituras das regras entram pela conta estática do `firestore.rules`, como limite superior.
  - **Aceite:**
    - relatório de custo por fluxo no REGISTRO;
    - projeção da DoD-17 refeita com os números medidos.
  - **Subtarefas**, uma por commit:
    - **T04.a:** o medidor de custo no adaptador do Firestore, só no build do emulador, e o E2E que mede cada fluxo, com o custo de hoje como linha de base;
    - **T04.b:** o PDV sem `Estoques`: os saldos ligados só enquanto uma tela que os mostra está aberta;
    - **T04.c:** o lucro do período sob pedido, com o período máximo confirmado pelo usuário (D-91), e o `VendasCustos` lido só nas vendas migradas (AF-50);
    - **T04.d:** o histórico aberto sem reler a página e os resumos do período a cada venda, em qualquer aparelho (AF-50): a primeira página ouvida, os indicadores pelo retrato dos resumos e os saldos só na edição de uma venda. Achada na medição da T04.c: na escala do §10, cada venda custaria cerca de 35 leituras a cada histórico aberto;
    - **T04.e:** o `ops:cota` com o custo medido e o §10 refeito (DoD-17). Os resumos do período passam a ser lidos uma vez ao abrir o histórico: o 1º cálculo dos indicadores espera o retrato do listener, por até 2 s.
  - Status: concluída (R-0235 a R-0239). Projeção da DoD-17 com o custo medido: cerca de 38% das leituras e 10% das escritas (§10).
- **F14-T05 · Falha de leitura com motivo** (AF-31, AF-51, §4.4).
  - **Leituras:** distinguem "não existe" de "não deu para ler" (`Result`).
  - **Erros:** nenhum `catch` engole o erro sem registrar.
  - **Telas:** o histórico, os indicadores, a exportação e a entrada na loja mostram o erro.
  - **Aceite:**
    - teste de cada leitor com falha simulada;
    - a busca por `catch` que descarta o erro, registrada no REGISTRO, não acha nenhum.
  - **Como as leituras distinguem as duas coisas:** o leitor (infra) devolve `null` ou vazio só para "não existe"; a falha sai como o `ErroApp` traduzido, com o motivo. Quem consome converte para `Result` com `resultadoDe` (`plataforma/dominio/erros.ts`), no lugar do `.catch(() => null)`.
  - **Subtarefas**, uma por commit:
    - **T05.a:** o leitor: sem rede e fora do cache, falha com `rede.indisponivel` em vez de `null`, `[]` ou `0`; o `resultadoDe`; a conferência das vendas pendentes deixa de recusar uma venda que existe; a exclusão de depósito não segue sem os saldos;
    - **T05.b:** os repositórios: as leituras que viravam "não existe" ou `acesso.negado` voltam com o motivo (empresa, equipe, admin, usuário, `ErrosApp`, criação de empresa, custo das vendas, a claim de admin), e a exportação falha com a coleção que não pôde ser lida (AF-31);
    - **T05.c:** as telas mostram o erro (histórico, indicadores, exportação e entrada na loja; também a edição de venda, os movimentos do produto, o ranking do PDV e a cópia do link do convite) e a busca final por `catch`.
  - **Na T05.c:** a edição de venda já mostrava a leitura que falha (F11-T04), que agora chega com o motivo (T05.a). O ranking das categorias do PDV que não pôde ser lido fica na ordem padrão, com o motivo só no console: o ranking só ordena as categorias, e sem rede o aviso apareceria a cada abertura do PDV. As telas de gestão usam o `useLeituras` e o `AvisoDeFalha` da plataforma. A busca final por `catch` está no R-0242.
  - Status: concluída (R-0240 a R-0242).
- **F14-T06 · Expansões preparadas e peças previstas** (AF-32, AF-52, §2.6, DoD-26, D-101, D-103).
  - **E-27:** `estoqueMinimo` opcional nos esquemas, com `schemaVersao` nova e regras que o aceitam.
  - **E-28:** teste do `ImportadorDePlanilha`.
  - **E-06:** `editarVendaV2` consulta o registro de status.
  - **Consulta por edição.**
  - **D-53:** `aplicarCorDaLoja` ligado a `marca.tema`.
  - **`formatacao.ts`:** passa a ser usado ou sai.
  - **`CentralDeAvisos`, `SeletorEmpresaLoja` e `AuthProvider`:** criados como o §4.2 prevê ou trocados pelo equivalente que já existe, com decisão registrada. Decidido na D-103: os equivalentes que já existem, e o `formatacao.ts` sai.
  - **`disponivelEm`** (AF-32, D-101): o catálogo da loja passa a respeitá-lo (`null` = todas as lojas).
  - Em tudo, só o ponto de encaixe e o teste (AGENTS §2.14).
  - **Aceite:** um teste por expansão (DoD-26).
  - **Subtarefas**, uma por commit:
    - **T06.a:** E-06 (o status da venda diz se ela pode ser editada, `recusaDaEdicao`, e a edição consulta o registro; AF-52), E-28 (o teste do `ImportadorDePlanilha`) e a consulta por edição (o `edicaoId` no filtro da consulta de vendas, pelo índice do §5.4);
    - **T06.b:** E-27 (`estoqueMinimo` opcional por variante e depósito, com `schemaVersao` nova, regras e a conversão da versão anterior);
    - **T06.c:** D-53 (a cor da loja pelo `marca.tema`), a saída do `formatacao.ts` e o §4.2 com os equivalentes (D-103);
    - **T06.d:** o `disponivelEm` no catálogo da loja (AF-32, D-101).
  - **Na T06.b:** o app continua gravando os depósitos e os alertas na `schemaVersao` 2; a leitura (`versaoAtual` 3, com a conversão da 2) e as regras aceitam a 3, com o `estoqueMinimo` opcional, antes do app que o grava (D-64). Nos alertas, o `estoqueMinimo: { ativo }` liga a fonte como o `validade.ativo`.
  - **Na T06.c:** a entrada na loja lê o `marca.tema` de `Lojas/{lojaId}` e o passa à sessão; o shell o aplica no `<html data-cor>` (`useCorDaLoja`) e volta à padrão ao sair da loja. Hoje só a opção `padrao` existe, e nada muda na tela.
  - **Na T06.d:** o listener dos produtos passa à sessão só os disponíveis na loja dela (`disponivelNaLoja`, `catalogo/dominio/disponibilidade.ts`; `null` = todas, a lista vazia = nenhuma), e a tela de produtos, o PDV e o estoque os leem dela. O produto continua da empresa (D-58). Nenhum produto tem lojas gravadas hoje (M006 grava `null`), e nada muda na tela.
  - Status: concluída (R-0243 a R-0246).
- **F14-T07 · Regras de negócio fora da `infra`** (AF-33, AF-53, §4.1 a §4.3, D-72, D-104).
  - **Camada `aplicacao/`:** `catalogo`, `pagamentos`, `precificacao` e `promocoes` a ganham, com as regras que hoje estão na `infra` (por exemplo, o `criar()` do catálogo). As regras de empresa e de admin vão para a mesma camada desses módulos.
  - **`vendas/infra`:** ~~usa só o `publico/` do catálogo e da precificação~~ (revisto pela D-104: a regra `infra-nao-usa-outros-modulos` não deixa). Deixa de ler o formato gravado dos outros módulos e passa a lê-los por uma porta em `vendas/aplicacao`, implementada pela infra de cada dono e ligada no `app/`.
  - **Um lugar só:** o documento `Empresas` é interpretado num lugar só, e o `Usuarios/{uid}` é montado num lugar só (junto com a F12-T06).
  - **Subtarefas:** uma por módulo, uma por commit:
    - **T07.a:** `vendas` lê os outros módulos por porta (D-104, AF-53): as portas em `vendas/aplicacao/outrosModulos.ts` e o `paraAVenda` do catálogo, da precificação, das promoções, dos pagamentos e do estoque, ligados no `app/`;
    - **T07.b:** `catalogo/aplicacao`, com as regras do produto que estão na `infra` (o `criar()` e o `atualizar()`: limites, estoque inicial, custo com histórico, foto e conflito de versão);
    - **T07.c:** `precificacao/aplicacao`, `promocoes/aplicacao` e `pagamentos/aplicacao`, com as regras que estão na `infra` (a regra excluída recriada como restauração, o escopo da promoção e a habilitação das formas);
    - **T07.d:** `empresa` e `admin`: o documento `Empresas` interpretado num lugar só, a regra do `testeAte` do domínio (`aplicarPlanoNaAssinatura`) usada pelo admin e o `Usuarios/{uid}` num lugar só (F12-T06).
  - **Aceite:**
    - casos de uso com teste em memória (DoD-15);
    - `check:dependencias` verde.
  - **Na T07.a:** cada porta lê do cache do aparelho, como a venda sempre leu; os custos do histórico, com o cache vazio, vêm do servidor. O `custoDoItemV2` recebe os custos do produto como o catálogo os dá, e o script da reversão (`scripts/migrations/lib/reversaoVendas.ts`) os lê do backup pelo `custosDoProdutoDeV2` do catálogo.
  - **Na T07.b:** as regras de criar, editar, ocultar, excluir e restaurar o produto são os casos de uso de `catalogo/aplicacao/produtos.ts`, sobre as portas da plataforma (`EntidadesV2`, `UnidadeDeTrabalho`, `LimitesDoPlano` e `ContadorDeUso`) e as do catálogo (`FotoDoProduto` e `EstoqueDoCatalogoV2`). A infra só liga as portas e lê (o listener, a foto inteira e a versão vigente). O repositório que as telas recebem é o mesmo.
  - **Na T07.c:** as regras de gravação da precificação, das promoções e dos pagamentos são os casos de uso de `precificacao/aplicacao/regras.ts`, `promocoes/aplicacao/promocoes.ts` e `pagamentos/aplicacao/formas.ts`. O lote com a confirmação do servidor (`gravarNoLote`), a edição sobre o documento do cache (`editarDoCache`) e o código `documento.inexistente` passam para `plataforma/aplicacao/documentosV2.ts`, e o `EntidadesV2.excluir` aceita os campos que mudam junto.
  - **Na T07.d:** o documento `Empresas` é lido pelo `empresaDoDocumento` (`src/plataforma/infra/empresaGravada.ts`), usado pelos 5 leitores do AF-53 e por mais 3 leituras do `situacaoLojas` no módulo empresa (a loja nova, o encerramento e a exportação). A regra do `testeAte` (`aplicarPlanoNaAssinatura`) passa para `plataforma/assinatura`, ao lado do `resolverAssinatura`, e o admin a usa pela própria aplicação (`admin/aplicacao/planos.ts`), porque a infra não importa a `plataforma/assinatura`. O `Usuarios/{uid}` já estava num lugar só desde a F12-T06 (`src/plataforma/infra/usuario/repositorio.ts`, R-0207): conferido, sem mudança.
  - Status: concluída (R-0247 a R-0250), uma subtarefa por commit.

### F15. Testes, operação, documentos e fechamento

- **F15-T01 · Suíte de contrato e fluxos recusados** (AF-35, DoD-15).
  - **Suíte de contrato:** uma por porta, rodando no adaptador em memória e no Firestore do emulador.
  - **Cobertura:** de branches por módulo, com pelo menos 95% no `dominio/` de cada módulo.
  - **Testes de integração dos fluxos que as regras recusam:**
    - teto de estoque;
    - recriar depois de excluir;
    - limite do plano;
    - só leitura;
    - convite.
  - **Aceite:**
    - o `test:cobertura` falha se um módulo ficar abaixo;
    - a suíte roda no CI.
  - **Na T01.a:** a suíte vale para as portas com os dois adaptadores (`FonteDeDados`, `UnidadeDeTrabalho`, `Leitor` e `LeituraDasParticipacoesV2`) e para as portas-base montadas sobre elas (`EntidadesV2`, `RegistrosV2`, `ContadoresV2`, `ContadorDeUso` e `LimitesDoPlano`). As dos módulos têm uma implementação só, testada em memória e na integração. Onde os dois diferiam, quem mudou foi a memória.
  - **Na T01.b:** os fluxos recusados ficam em `tests/integracao/fluxosRecusados.test.ts`, com o aparelho desatualizado e um controle por motivo. O piso de 95% vale para o `dominio/` de cada módulo e para `src/plataforma/dominio` (`vitest.config.ts`).
  - Status: concluída (R-0252 e R-0253), uma subtarefa por commit.
- **F15-T02 · Operação** (AF-36, AF-55, AF-56, D-78, D-106).
  - **Backup:** `scripts/ops/backup-prod.mjs` ganha modo incremental e `--empresa`.
  - **Exportação:** traz todas as coleções da empresa e mostra os erros.
  - **`audit:invariantes`:** confere os saldos dos depósitos excluídos.
  - **`audit:tudo`:** falha sem backup, a menos que receba `--sem-dados` explicitamente.
  - **Semente:** a segunda empresa é criada pelo criador de empresa (F11-T07.b).
  - **Aceite:**
    - testes com backup sintético e rede bloqueada (`tests/suporte/`, R-0017);
    - runbooks de backup e exportação atualizados.
  - **Subtarefas**, uma por commit:
    - **T02.a:** o backup incremental e o de uma empresa, a trava do `--backup-antes`, o `audit:tudo` sem backup e o depósito excluído no `audit:invariantes`;
    - **T02.b:** a exportação completa, com o documento da empresa (ou da loja) e as `Versoes`, lida só do servidor (AF-56);
    - **T02.c:** o `admin:empresa` (AF-55) e a segunda empresa da semente.
  - **Na T02.b:** a coleção versionada é marcada na declaração (`versionada: true`), e o `conferirEsquemas` exige que bata com o esquema da versão. A exportação fica em `src/modulos/empresa/infra/exportacaoV2.ts`.
  - **Na T02.c:** o plano da criação fica em `scripts/admin/lib/criacaoDeEmpresa.ts`, usado pelo `admin:empresa` e pela semente. A segunda empresa (`empresa-ficticia`) tem duas lojas e um titular próprio e entra em toda semente nova. No `audit:invariantes`, a loja que ainda não tem nenhum depósito é aviso, e não erro: é como o app a cria.
  - Status: concluída (T02.a: R-0254; T02.b: R-0255; T02.c: R-0256).
- **F15-T03 · Kit de UI e acessibilidade** (AF-37, AF-54, AF-57, AF-58, D-106, F5-T02, DoD-20).
  - **Kit:** as telas usam os componentes do kit onde hoje os duplicam.
  - **Carregamento:** a animação existe nos tokens.
  - **Acessibilidade:** cada tela funciona só com o teclado e tem nomes acessíveis para leitor de tela.
  - **Aceite:**
    - E2E de navegação só com o teclado em cada seção;
    - axe sem violação séria ou crítica;
    - `test:visual` com as diferenças explicadas no REGISTRO.
  - **Teste visual do PDV** (D-98): o "PDV › descontos" (`tests/visual/telas.spec.ts`) espera o texto da promoção de antes da F7 e falha desde o `0b80f69`; passa a esperar o texto de hoje.
  - **Base visual** (D-106): `crodiloja-dados\capturas\f15-base`, com 260 capturas do `42c3b72`, antes de qualquer mudança da T03. A comparação é `CRODILOJA_CAPTURAS=f15-base npm run test:visual`.
  - **Em quatro subtarefas,** cada uma com commit e entrada do REGISTRO:
    - **T03.a:** a base visual, o Enter na quantidade do estoque (AF-54), o ícone de carregamento e o campo da foto ao alcance do teclado;
    - **T03.b:** as janelas sobre um componente só, a `Janela` (AF-57);
    - **T03.c:** as abas e os campos do kit;
    - **T03.d:** o uso só com o teclado, o axe em cada tela e janela e os nomes acessíveis.
  - Status: concluída (T03.a: R-0257; T03.b: R-0258; T03.c: R-0259; T03.d: R-0260).
- **F15-T04 · Documentos** (AF-39, AF-40, AF-42 a AF-47, AF-59, D-92).
  - **REGISTRO:** conforme a D-92, devolver o texto original das R-0115, R-0116 e R-0117 a partir do histórico do git e descartar a alteração não commitada que apaga linhas da R-0115; mais uma entrada nova que corrige as afirmações do AF-40.
  - **Matriz:** o resumo, os testes que não existem e o VENEDI-09.
  - **MAPA:** cada destino conferido contra a árvore de arquivos.
  - **Diagnóstico §9:** com o que mudou na F7 e, pelo AF-59, com o que as outras fases mudaram e ninguém anotou.
  - **Outros documentos:** `03-modelo-dados-v2.md`, `06-revisao-seguranca.md` e o AGENTS §5 (`test:integracao`).
  - **Plano:**
    - o pior caso no §5.5 e no RSK-15 (na auditoria, 17 na venda; depois da F12, 13 na venda e 17 na loja);
    - `(R-????)` na F0-T10;
    - os dados sintéticos do E2E.
  - **Aceite:**
    - `check:registro` verde;
    - nenhuma citação a arquivo inexistente na matriz e no MAPA, conferida por um script ou por uma busca registrada.
  - Status: concluída (R-0261). A busca, com o resultado, está na entrada.
- **F15-T05 · Auditoria final de conformidade** (AF-41, AF-60 a AF-80, DoD-29).
  - **Auditoria nova e independente:** confronta o plano, o REGISTRO e o código sem partir das conclusões desta.
  - **Achados:** cada `AF-xx` tem a tarefa e o teste que o fecharam, ou a decisão que o aceitou.
  - **`audit:tudo`:** roda com backup.
  - **`05-relatorio-final.md`:** refeito, com a evidência de cada DoD.
  - **Aceite:**
    - nenhum desvio sem registro;
    - o que aparecer de novo vira um `AF` novo, com tarefa, antes da T06.
  - **Em nove subtarefas,** cada uma com commit e entrada do REGISTRO:
    - **T05.a:** a auditoria e o registro dos 20 achados novos (08, §3.7);
    - **T05.b:** a edição de venda, as quantidades e o carrinho (AF-60, AF-61, AF-68);
    - **T05.c:** as consultas sem rede e o custo dos filtros combinados (AF-62, AF-63);
    - **T05.d:** a atualização do app, a abertura sem rede, o modo só leitura, as falhas de tela, os textos e a troca de loja (AF-64 a AF-67, AF-69, AF-70);
    - **T05.e:** as regras do estoque e as auditorias dos dados (AF-71, AF-72);
    - **T05.f:** o rollback, a versão mínima, a `main` e o CSV (AF-73, AF-74);
    - **T05.g:** os encaixes de extensão, as sobras e as promessas sem código (AF-76 a AF-78);
    - **T05.h:** as regras de empresa e de admin na `aplicacao` (AF-75);
    - **T05.i:** os documentos, a restauração ensaiada, o `audit:tudo` e o relatório final (AF-41, AF-79, AF-80).
  - Status: concluída (T05.a: R-0262; T05.b: R-0263; T05.c: R-0264; T05.d: R-0265; T05.e: R-0266; T05.f: R-0267; T05.g: R-0268; T05.h: R-0269; T05.i: R-0270).
- **F15-T06 · Release R12 (`v2.1.0`), UAT e fechamento** (DoD-24; R11 até a D-99).
  - Roteiro do §9:
    1. roteiro de UAT (`07-roteiro-uat-final.md`) atualizado com os fluxos corrigidos;
    2. homologação e o seu teste nos tablets;
    3. backup;
    4. pedido de confirmação (AGENTS §6) e deploy;
    5. merge local em `main` e tag `v2.1.0`.
  - Cuidados desta release:
    - o índice novo de `MovimentosEstoque` (R-0266) vai antes, sozinho, e o resto só depois de ele estar `READY`;
    - o Hosting e as regras vão juntos. As regras novas aceitam a `v2.0.3`, que os tablets usam até se atualizar (conferido na R-0271);
    - a `versaoMinimaApp` continua em `2.0.2`. Ela só pode subir depois que os tablets estiverem na `v2.1.0`: na `v2.0.3`, "Atualizar agora" não troca a versão do app instalado (AF-64).
  - Push só com o seu pedido (D-40).
  - Status: em andamento (roteiro de UAT e versão `2.1.0`: R-0271; homologação: R-0272). Falta a UAT do usuário nos tablets e, depois dela, a produção.

---

## 8. Quem faz o quê

| Atividade | Quem | Quando |
|---|---|---|
| Código, testes, scripts, migrações (emulador e homologação), documentação, REGISTRO, MAPA e análises | **IA** | Sempre |
| Preparar todo pedido de confirmação (o quê, por quê, impacto, backup, reversão) | **IA** | Antes de cada ação em produção |
| Confirmar cada ação em produção | **Você** | A cada pedido |
| Responder às perguntas Q-xx | **Você** | Até a fase indicada no §2.5 |
| Definir os níveis de assinatura: nomes, limites, recursos e preços (Q-30) | **Você** | Antes de vender a primeira assinatura (F8-T12) |
| Pedir a entrada de uma pessoa nova na equipe. O admin cria a conta no console do Firebase, e o convite do app a liga à empresa (D-90; `docs/runbooks/usuarios-e-papeis.md`) | **Você** | Quando houver |
| Conferência física do estoque (F6-T03), na planilha preparada pela IA | **Você** | Antes da janela de migração |
| Teste de aceitação nos tablets, com roteiro preparado pela IA | **Você** | Fim das F5, F7, F9, F10 e F15 |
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
8. `main` avança até o commit publicado (merge local, sem conflito) e recebe a tag `prod-AAAAMMDD-n`. Push de `main` e das tags só com seu pedido (D-40).

**Releases das fases de correção** (D-85, D-86, D-99): R9 `v2.0.1` (F11), R10 `v2.0.2` (F12), R11 `v2.0.3` (F13) e R12 `v2.1.0` (F14 e F15, com UAT). Cada uma segue o roteiro acima.

**Rollback**
- **Hosting:** republicar a versão anterior pela API de releases (a IA faz, com confirmação) ou pelo console (Hosting → histórico → Reverter). A versão anterior fica sempre no REGISTRO.
  - Exemplo: no R-0003, a versão de rollback é `39964d4e00eab0fe`.
  - Antes, conferir a versão mínima: se ela for maior que a versão para a qual o app volta, baixá-la com `npm run ops:versao-minima` (R-0267). Senão, os aparelhos param em "Atualize o app".
- **Regras:** fazer de novo o deploy a partir do commit da tag anterior, porque o `deploy:prod` só publica um commit (passos em `docs/runbooks/deploy-e-rollback.md` §4.2). O Hosting volta antes das regras.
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

Premissas de volume (não medidas):
- 10 aparelhos, 500 produtos e 10 depósitos;
- pico de 300 vendas por dia, com 3 itens por venda; 4 feiras por mês, ou 1.200 vendas e 8 dias com venda em 31 dias;
- cada aparelho abre o app 4 vezes por dia e abre a aba Vendas ou troca o filtro dela 10 vezes;
- 3 aparelhos com a aba Vendas, Produtos ou Estoque aberta enquanto se vende;
- 2 pedidos de lucro por dia, sobre 31 dias (D-105), e 500 escritas administrativas (cerca de 167 edições de produto);
- 2 filtros combinados por dia (origem com categoria, por exemplo), cada um sobre as 300 vendas de uma origem em 31 dias (F15-T05.c, AF-63).

Para comparar: a loja real teve no máximo 116 vendas em 31 dias e 55 num dia (backup `2026-12-28-pos-r11`, R-0235).

**Custo de cada operação, medido no emulador (F14-T04, R-0235 a R-0239; filtros combinados: F15-T05.c, R-0264).** O E2E `tests/e2e/custoDeLeituras.spec.ts` mede cada fluxo e confere os números que a projeção usa (`CUSTO_MEDIDO` em `scripts/ops/lib/cotaCalculo.mjs`). A homologação não foi medida (escolha do usuário, R-0236). As leituras das regras não passam pelo aparelho: ficam pela conta estática do cabeçalho do `firestore.rules`, sem descontar as leituras repetidas num mesmo pedido, que o servidor não cobra de novo. É um limite superior (RSK-24).

| Consumo | Cálculo | Por dia |
|---|---|---:|
| Aberturas, com o cache e a sincronização incremental | 10 aparelhos × 4 × (13 da sessão + 8 coleções × 2: a contagem e o delta) | 1.160 |
| Aparelho novo, primeira carga (uma vez só) | cerca de 700 | — |
| Ranking de categorias do PDV (cache diário) | 10 × 60 resumos | 600 |
| Repercussão de cada venda nos aparelhos com Vendas, Produtos ou Estoque aberto | 300 × 3 × 2 (o resumo do dia e a venda na página ouvida; com Produtos ou Estoque, só o saldo) | 1.800 |
| Aba Vendas: abrir e trocar o filtro | 10 × 10 × (26 da página + 8 resumos de 31 dias, lidos uma vez) | 3.400 |
| Filtros combinados na aba Vendas (AF-63) | 2 × 300 vendas da origem em 31 dias, lidas uma vez para a lista, os indicadores e o lucro | 600 |
| Lucro sob pedido (D-105) | 2 × 1.200 vendas de 31 dias | 2.400 |
| Edições do cadastro nos outros aparelhos | 167 edições × 10 aparelhos × 1 (cada edição chega uma vez a cada aparelho, ao vivo ou no delta da abertura seguinte) | 1.670 |
| Regras (conta estática) | 2 por pedido (1.364 pedidos) + 13 por venda + 8 por edição de produto | 7.964 |
| **Leituras** | | **≈ 19.590 (39%)** |
| **Escritas** | 300 vendas × 5 (venda, depósito, resumo, uso do mês e auditoria) + 500 administrativas (a edição de produto grava 3: o produto, a versão e a auditoria) | **≈ 2.000 (10%)** |

Até a F14-T04, esta tabela era uma estimativa (≈ 12.300 leituras, 25%, e ≈ 2.300 escritas, 12%), sem o lucro, sem as edições do cadastro e com as regras a 2 leituras por pedido. A medição mostrou também custos que a estimativa não via e que a F14-T04 tirou: os saldos no PDV (AF-30), o custo gravado de cada venda e a releitura das vendas e dos resumos a cada venda com o histórico aberto (AF-50), e os resumos lidos duas vezes ao abrir o histórico.

**Filtros combinados (F15-T05.c, AF-63, R-0264).** A conta da F14 não os incluía. Neles, a página e o período inteiro eram consultados de novo a cada venda: com 300 vendas no período e a tela aberta, cada venda nova custava mais de 300 leituras. Agora custa 2, como nos outros filtros. O que resta é a abertura, que lê uma vez cada venda da origem no período. A folga até os 40% é de um filtro combinado a mais por dia (com 3, 39,8%; com 4, 40,4%).

**O que torna esses números possíveis**
1. O estoque fica separado do produto, num documento por depósito (D-43). O PDV não escuta estoque, e uma venda grava 5 documentos (venda, depósito, resumo, uso e auditoria), qualquer que seja o número de itens. **Auditoria de 2026-12-21:** hoje o PDV escuta `Estoques` (AF-30); a F14-T04 corrige isso ou refaz esta conta. **Corrigido na F14-T04.b (R-0236):** os saldos só ficam ligados enquanto uma tela que os mostra (Produtos, Estoque, depósitos e o histórico) está aberta; o E2E de custo confere que a venda não custa leitura ao PDV de nenhum aparelho.
2. Sincronização incremental sobre o cache persistente, com verificação por contagem.
3. A aba Vendas usa paginação, agregações e os resumos diários (D-68), sem baixar o histórico. Desde a F14-T04, ela ouve a primeira página e os resumos do período, e uma venda custa a ela 2 leituras (R-0238); o lucro sai sob pedido, para até 92 dias (D-105, R-0237).
4. Monitor de cota (F9-T08), com o consumo de cada empresa estimado pelos contadores de uso.
5. Backups incrementais e auditorias sobre o backup local (D-78). Um backup completo, com dezenas de milhares de documentos, gastaria boa parte da cota de um dia.

**Armazenamento (1 GiB no Spark):** cada venda ocupa cerca de 10 KB, contando a auditoria e os índices; cada foto, até 300 KB. Com 20 mil vendas por ano e 500 fotos, são cerca de 200 MB por ano, mais 150 MB de fotos. Cabe por alguns anos, e o monitor de cota acompanha (F9-T08). As isenções de índice (§5.4) reduzem o espaço.

A meta da DoD-17 é usar no máximo 40% da cota. No pico, uma loja no volume destas premissas usa cerca de 39% das leituras e 10% das escritas, com o custo medido (F14-T04, R-0239; F15-T05.c, R-0264). A folga é pequena: o que mais pesa são as regras (pelo limite superior), a aba Vendas e o lucro. O `npm run ops:cota` refaz a conta (`calcularProjecaoPicoSecao10`). A partir da segunda loja, a meta só se mantém no Blaze (Q-19).

---

## 11. Riscos

| ID | Risco | Mitigação |
|---|---|---|
| RSK-01 | A cota do Spark estoura durante uma feira | §10, monitor de cota e, como seguro, o Blaze com alerta de orçamento (Q-19) |
| RSK-02 | Um tablet com versão antiga grava no formato velho depois da migração | Raiz somente leitura na janela, VersionGate e `index.html` sem cache (F1-T09) |
| RSK-03 | O estoque diverge na migração | Conferência física com data e hora, com o que foi registrado depois aplicado por cima (M008), simulação, verificação por invariantes e ensaio na homologação |
| RSK-04 | Perda de dados sem PITR | Backup antes de toda escrita, proteção contra exclusão (ligada no R-0006), regras sem `delete`, exclusão sempre lógica e migração por cópia (D-42) |
| RSK-05 | Regressão ao quebrar os god components | Checklist §9 com IDs, E2E de caracterização, capturas de tela antes e depois, e UAT |
| RSK-06 | Venda offline recusada pelo servidor na sincronização | Mesma validação no cliente (Zod igual às regras), testes de regras, `ErrosApp` e alerta na tela |
| RSK-07 | A credencial do firebase-tools expira | `firebase login` (você), sem chave de conta de serviço em disco |
| RSK-08 | O escopo é grande | Fases independentes, cada uma com valor próprio e reversível. Nenhuma depende de terminar tudo |
| RSK-09 | O App Check bloqueia tablets legítimos | Uma a duas semanas em modo de monitoramento antes de aplicar, e tokens de debug |
| RSK-10 | Os dados já foram lidos pela conta desconhecida | Não dá para reverter. A contenção (R-0006) impede novos acessos. O sistema não tem dados de clientes (S-02) |
| RSK-11 | O repositório fica dentro do OneDrive (risco de travas e conflitos em `.git`, `node_modules` e dados do emulador) | A semente, os dados do emulador e o golden master ficam fora do repositório e do OneDrive (F0-T06). Mover o repositório para fora do OneDrive é recomendado, mas fica a seu critério. A conta do firebase-tools está vinculada ao caminho atual da pasta |
| RSK-12 | O repositório é público (D-40) e os documentos contêm dados de negócio | Nunca commitar backups, sementes, segredos ou e-mails completos; gitleaks (F8-T06); revisão final de segurança (F10-T07) |
| RSK-13 | Vazamento de dados entre empresas ou entre lojas | Verificação de membro em toda regra, construtor único de caminhos, testes de isolamento nas regras e no E2E com duas empresas e duas lojas, e cache local apagado na troca de conta (DoD-25) |
| RSK-14 | Uma empresa consome a cota de todas | Monitor de cota, contadores de uso por empresa, limites do plano (D-59) e Blaze com alerta antes da segunda loja (D-50) |
| RSK-15 | O limite de 20 acessos das regras por lote estoura na venda (5 documentos) | Contadores e auditoria só conferem a operação do lote (D-74), o que deixa a venda em 13 acessos no pior caso, e o lote que cria ou encerra uma loja em 17 (cabeçalho do `firestore.rules`; RSK-24). **Medido no protótipo (F6-T06.a, R-0121):** a venda em 12 no pior caso, antes das conferências da F12, e 3 no emulador, com a maior venda real (7 itens, 1 depósito); +2 por contribuidor, até 3 no pior caso de hoje. A saída não é necessária; a T06.b mantém um teste de folga sobre as regras geradas. Se um dia passar, o contador de vendas do mês sai do lote e passa a ser calculado pelos resumos, sem mudar o resto |
| RSK-16 | A reversão depois da virada perde o que foi feito no modelo novo | `reverter-corte.ts` ensaiado na homologação, janela sem feira e raiz intacta (§6.1) |
| RSK-17 | A arquitetura modular atrasa a entrega ou vira burocracia | "Prepare, não construa" (AGENTS.md, regra 14): um módulo só nasce com código real, os registros são mapas tipados simples, e cada fase continua entregando valor |
| RSK-18 | Contadores de uso e resumos divergem dos dados (falha, sincronização offline, script) | Incremento no mesmo lote da operação, invariantes no `audit:invariantes` (§5.3) e script de recálculo com simulação |
| RSK-19 | Um cliente fica acima do limite depois de mudar para um plano menor | As regras só bloqueiam cadastro novo: nada é apagado, nenhuma leitura é bloqueada, e a venda continua. A tela explica o que fazer |
| RSK-20 | A troca de conta no tablet apaga vendas feitas sem rede (o cache leva junto o que não foi enviado) | Troca só sem envios pendentes, bloqueio sem rede e teste E2E (§4.6, F4-T06) |
| RSK-21 | Vários agentes ao mesmo tempo geram conflitos no registro, nos arquivos ou no emulador | Protocolo do AGENTS.md §9: um coordenador, worktrees, arquivos exclusivos, emuladores separados e registros numerados na integração (D-77) |
| RSK-22 | Os dados reais mudam entre a semente, a contagem e a janela | Semente de ensaio posterior à R4, `--dry-run` na véspera e M008 com o que foi registrado depois da contagem (§6.4, D-75) |
| RSK-23 | Tirar o formato de tela v1 (F13) muda o comportamento sem querer | Um módulo por subtarefa (D-81); E2E, `test:visual`, `test:golden` e caracterização intactos; homologação antes da R11 (D-99) e UAT na R12 |
| RSK-24 | As correções de regras (F11-T01, F11-T02 e F12) estouram o limite de 20 acessos por lote (hoje 17 no pior caso) | Medir antes de cada mudança, com o maior lote real; o cabeçalho gerado do `firestore.rules` mostra o pior caso; o que não couber vira decisão registrada. **F11-T02 (R-0198):** o teto do `estoqueDelta` não muda os acessos (17 estáticos, 3 no emulador); o limite que o teto encontra é o de expressões por documento, medido por `tests/rules/v2/tetoDoEstoque.test.ts` (17 entradas num depósito, contra o teto de 15). **F12-T02 (R-0202):** a conferência da auditoria passa a um acesso só, registrado por entidade; o lote da venda cai para 13 de 20 na conta estática (3 no emulador), e o cabeçalho do `firestore.rules` mostra a soma do lote de referência. As entidades do estoque ficam na frente da escolha, para o teto continuar em 17 entradas medidas. **F12-T01 (R-0203):** a conferência da cópia `situacaoLojas` leva a empresa de 2 para 5 acessos e a loja de 5 para 6; o lote que cria ou encerra a loja fica em 17 de 20 na conta estática (loja 6, empresa 5, uso 4 e duas auditorias), também no cabeçalho, e passa no emulador |
| RSK-25 | Corrigir na F11 e na F12 um código que a F13 reescreve gera retrabalho | As correções ficam no domínio, no caso de uso e nas regras, com o teste no nível mais baixo possível; a F13 preserva esses testes como caracterização |

---

## 12. Git, commits e registro

**Branches**
- `main`: o que está em produção. A cada release, avança até o commit publicado da `refactor/arquitetura` (§9).
- `refactor/arquitetura`: integração da refatoração. Todas as releases saem daqui, a começar pela R1 (F1-T11).
- `hotfix/<nome>`: correção urgente entre releases. Sai de `main` e volta para a `refactor/arquitetura`. Depois da R2, os arquivos antigos mudam de lugar: o hotfix é refeito no destino que o MAPA indica, com o teste do bug e entrada própria no REGISTRO (D-76).

**Commits**
- Um commit por tarefa, ou uma pequena sequência.
- Formato da mensagem: `tipo(escopo): descrição [Fx-Tyy] (R-nnnn)`.
- Tipos: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `build`, `ci`, `perf` e `security`.

**Push e PR (D-40)**
- A branch `refactor/arquitetura` pode ir para o GitHub.
- Push em `main`, tags, PRs e repositórios novos só com pedido seu.
- O repositório é público: backups, sementes, segredos e e-mails completos nunca vão para ele.

**Tags:** `prod-AAAAMMDD-n` a cada deploy em produção e `v2.0.0` no encerramento.

**Vários agentes:** o protocolo está no [AGENTS.md](../../AGENTS.md) §9 (D-77). Só o coordenador numera as entradas do REGISTRO, integra as branches `agente/<tarefa>` e publica.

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
| Contador | Documento só de incremento (estoque, resumo do dia e uso), que muda junto com a operação que ele soma (D-74) |
| Slot de interface | Ponto declarado de uma tela em que um módulo de cima põe um componente, sem editar a tela (D-73) |
| Coordenador | O agente que integra o trabalho dos outros, numera os registros e publica (AGENTS.md §9) |
