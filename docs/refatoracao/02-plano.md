# Plano de refatoração do Crodiloja

**Data:** 2026-12-07
**Base:** commit `e08771e`, em produção desde o registro R-0003
**Branch de trabalho:** `refactor/arquitetura`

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
| `S-xx` | Suposição que ainda precisa ser validada | §2.3 |
| `Q-xx` | Pergunta em aberto para você | §2.4 |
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
- **DoD-04** Os campos e coleções legados foram removidos (M015), e não existe mais código de compatibilidade com o formato v1.
- **DoD-05** Backup e restauração estão automatizados e foram ensaiados: houve pelo menos uma restauração completa no emulador a partir de um backup de produção.

### Segurança
- **DoD-06** As regras do Firestore:
  - negam tudo por padrão;
  - validam o schema e o papel do usuário;
  - garantem o autor e o horário de cada escrita;
  - não permitem exclusão definitiva;
  - têm 100% de cobertura de testes no emulador.
- **DoD-07** O cadastro público está desligado. Só existem contas conhecidas, cada uma com seu papel (custom claim). Contas desconhecidas foram removidas.
- **DoD-08** O App Check está aplicado (modo obrigatório) no Firestore e no Auth.
- **DoD-09** O Hosting envia os cabeçalhos de segurança (CSP e outros). O repositório e o histórico do git não têm segredos: a varredura com gitleaks dá 0 ocorrências.
- **DoD-10** A auditoria fica numa coleção só de inclusão, com autor e horário garantidos pelas regras. Toda escrita de entidade gera uma entrada de auditoria no mesmo lote.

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
- **DoD-17** No pico estimado da escala-alvo (D-06), o consumo diário fica em no máximo 40% da cota do Spark (§10). A medição é feita pelo monitor de cota (F9-T08).
- **DoD-18** O app abre e registra vendas sem rede. As vendas sincronizam quando a conexão volta, sem duplicar. Isso é comprovado por um teste E2E.
- **DoD-19** O app é um PWA instalável e tira pelo menos 90 no Lighthouse em Desempenho, Acessibilidade e Boas práticas.
- **DoD-20** Acessibilidade:
  - o axe não aponta nenhuma violação séria ou crítica;
  - todas as telas podem ser usadas só com o teclado;
  - os fluxos principais atendem a WCAG 2.2 AA.

### Documentação e aceite
- **DoD-21** Todo commit do refactor tem uma entrada `R-nnnn` no REGISTRO. O script `check:registro` confere isso no CI.
- **DoD-22** O MAPA tem 100% das linhas com status final, e não sobra nenhum arquivo legado em `src/components/` ou `src/services/`.
- **DoD-23** O README e os runbooks estão atualizados: deploy, rollback, backup e restauração, migração, incidente, usuários e papéis.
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
| D-05 | O projeto fica no plano **Spark**. Nada pode depender de Cloud Functions, Storage, PITR ou exportação gerenciada | Usuário | §3.4, §5, §10 |
| D-06 | Escala-alvo: 5 a 10 usuários simultâneos e 5 a 10 depósitos, sem degradação. Hoje são cerca de 3 e 3 | Usuário | §10 |
| D-07 | Estoque negativo continua permitido. O PDV não valida nem mostra estoque, só dá baixa | Usuário | PDVVEN-02, PDVVEN-26 |
| D-08 | O estoque por depósito passa a ser a **única fonte da verdade**, e o total é derivado dele. O ponto de partida é a conferência física que você fará antes da migração | Usuário e IA | A1, A2, A3, A4, M3, EST-* |
| D-09 | Os descontos se acumulam. O manual **soma** aos automáticos, e as promoções continuam acumulando. Cada promoção vale no máximo o valor dos seus itens, e o total nunca fica negativo | Usuário | PDVVEN-11, PDVVEN-13, PDVVEN-14, M6, M17 |
| D-10 | O desconto padrão da regra de origem passa a ser **automático** | Usuário | PDVVEN-15, REGRA-12 |
| D-11 | Os descontos são aplicados **em cascata**: cada um incide sobre o que sobrou da etapa anterior. A ordem está em Q-01 | Usuário | §5.6, M17 |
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
| D-22 | Papéis por custom claim (`admin`, `vendedor`), atribuídos por script. O cadastro público fica desligado. A matriz de permissões depende de Q-03 | IA (técnica) e Usuário (matriz) | A10, §5.5 |
| D-23 | Os seeds (promoções padrão e produtos de teste) só existem fora de produção | IA (proposta) | A7, M21, PDVCAT-08, REGRA-20, REGRA-22 |
| D-24 | O estado das telas é preservado: carrinho, filtros e formulários sobrevivem à troca de aba, e o carrinho sobrevive ao recarregamento (rascunho local em cada aparelho) | IA (proposta) | M7, SHELL-10, VENHIS-13 |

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
| A7 | O auto-seed é removido. As promoções padrão só existem fora de produção | F1-T02 |
| A8 | Enter não envia mais o formulário de edição. Salvar só pelo botão | F1-T04 |
| A9 | Edição de venda recalculada com o contexto da época (D-14, D-15) | F7-T04 |
| A10 | Contenção (F1-T01) e segurança completa (F8) | F1-T01 e F8 |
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
| M21 | Seed de produtos de teste só fora de produção | F1-T02 |
| Baixa | Validações, moeda, rótulos, acessibilidade e lote acima de 500 | F2-T01, F3-T04, F5-T02, F7-T10 e F9-T07 |

### 2.3 Suposições a validar

| ID | Suposição | O que muda se estiver errada | Validar até |
|---|---|---|---|
| S-01 | Ninguém precisa excluir dados definitivamente pelo app; tudo é exclusão lógica. Conferido: o código não usa `deleteDoc` | As regras precisariam de exceções para `delete` | F1-T01 |
| S-02 | O sistema não guarda dados pessoais de clientes, só os e-mails da equipe | Seria preciso tratar a LGPD (anonimização e retenção) | F6-T01 |
| S-03 | Ao trocar a origem numa edição, os preços dos itens continuam os mesmos. Um botão manual, "Reaplicar preços da nova origem", recalcula se você quiser | Os preços passariam a mudar sozinhos com a origem | F7-T04 |
| S-04 | Vendas anteriores à v2 são editadas em **modo legado**:<br>• sem promoções, porque a versão que estava em produção não aplicava promoções;<br>• taxa e desconto da forma de pagamento: os gravados na venda, ou a configuração de quando a migração rodar, se a forma mudar;<br>• comissão pela versão 1 da regra | Seria preciso reconstruir o contexto antigo | F7-T04 |
| S-05 | Para datas anteriores ao início do histórico de versões, o "preço da época" é a versão 1, gravada na migração. Quando os `historicoLogs` permitirem, a versão 1 é reconstruída a partir deles | Idem | F6-T04 |
| S-06 | `ativo: null` quer dizer ativo, como o app já trata hoje | A migração mudaria o status de 11 produtos | F6-T04 |
| S-07 | Nas 97 vendas antigas sem depósito, editar ou cancelar mexe no depósito padrão, com aviso na tela | A edição exigiria escolher o depósito | F7-T04 |
| S-08 | Os tablets têm internet pelo menos no começo do dia, para login e sincronização. Na feira, a venda precisa funcionar sem rede, mas edição e cancelamento podem exigir conexão | Edição e cancelamento teriam de funcionar offline | F3-T04 |
| S-09 | Existe só um depósito padrão por vez. Origens sem depósito vinculado usam o padrão, como hoje | O modelo de depósito mudaria | F6-T01 |
| S-10 | As promoções continuam sem vigência, prioridade ou exclusividade. A única novidade é a ordem da cascata (Q-01) | Seriam necessários campos novos em `Promocoes` | F7-T01 |

### 2.4 Perguntas em aberto

**Q-04, Q-07, Q-09 e Q-12 são urgentes.**

| ID | Pergunta | Proposta da IA | Precisa até |
|---|---|---|---|
| Q-01 | Em que ordem os descontos se aplicam na cascata? | Promoções (por ordem de criação) → desconto padrão da regra da origem → desconto da forma de pagamento → desconto manual | F7-T01 |
| Q-02 | Qual é a definição única de lucro? Hoje existem três fórmulas | `total − custo − taxa − comissão` | F7-T01 |
| Q-03 | Qual é a matriz de papéis (§5.5)? O vendedor pode ver o custo?<br>(a) esconder só na tela: simples, mas quem souber usar o navegador consegue ver;<br>(b) esconder de verdade: o custo vai para um documento separado | Matriz do §5.5 com a opção (b) | F6-T01 |
| Q-04 | De quem são as contas `mar…`, `cro…` e `eri…`, e qual o papel de cada uma? | As três entram na lista de contas permitidas da contenção | **F1-T01 (urgente)** |
| Q-05 | Excluir (exclusão lógica) os dados de teste em produção? São a origem "evento teste", o depósito "Testes", a regra "evento teste" e as 2 vendas de teste, que já estão canceladas | Sim, na migração M014 | F6-T04 |
| Q-06 | Renomear a coleção `Eventos` para `Origens` no banco, mantendo os mesmos IDs? | Sim (M004) | F6-T01 |
| Q-07 | Você reconhece a conta `fir…@gmail.com`? | Desabilitar já (F1-T01) e excluir depois (F8-T07) | **F1-T01 (urgente)** |
| Q-08 | As alterações de estoque de 28/11 (19:26–20:39, horário de Brasília) foram feitas por quem usa a conta `mar…`? Por eliminação, foi dessa sessão | — | F6-T03 |
| Q-09 | As 3 promoções "Combo", criadas pelo seed automático, **já estão valendo no PDV**. Manter, pausar ou excluir? | Pausar até você decidir. Não exclua as três antes da F1-T02, porque o seed as recria | **Agora** |
| Q-10 | O estoque pode ser fracionado (por exemplo, 0,5)? | Não, só inteiros | F6-T01 |
| Q-11 | Posso criar o projeto de homologação `crodiloja-hml` (Spark, gratuito) na sua conta Google? | Sim | F0-T08 |
| Q-12 | O repositório no GitHub parece **público**. Vai torná-lo privado, ou ele deve continuar público? Até lá, a IA não faz push | Tornar privado (1 minuto, em Settings) | **Antes de qualquer push** |

---

## 3. Ambientes e segurança dos dados reais

### 3.1 Ambientes

| Ambiente | O que é | Dados | Quem escreve |
|---|---|---|---|
| **E0, Produção** | Projeto `crodiloja-599eb` (Spark), em `southamerica-east1` | Reais | O app, pelos usuários. A IA **só com confirmação** (D-01) |
| **E1, Emulador** | Firebase Emulator Suite local (Auth e Firestore) | Cópia anonimizada do backup, com os mesmos IDs (F0-T06) | Livre. É onde todo o trabalho e todos os testes acontecem |
| **E2, Homologação** | Projeto separado `crodiloja-hml` (Spark), com hosting próprio (Q-11) | Mesma cópia anonimizada | Livre para a IA. É onde você testa nos tablets reais |

**Por que E2 existe:** o emulador roda só nesta máquina. Para testar nos tablets e em rede real, inclusive em modo offline, é preciso um projeto na nuvem que não seja a produção. Ele não tem custo no Spark.

### 3.2 Como os dados reais ficam protegidos

1. **Trava no código (F0-T04).** O modo de desenvolvimento não aceita a configuração de produção. `npm run dev` aponta sempre para o emulador.
2. **Trava nos scripts (F0-T03 e F0-T11).**
   - Scripts de produção são somente leitura por padrão: só aceitam GET e listagem.
   - Os que escrevem (deploy, migração, contas) exigem `--confirmar <código>` e fazem backup antes.
3. **Trava de processo (AGENTS.md).** Nenhuma escrita em produção acontece sem confirmação sua, na conversa, para aquela ação. Uma aprovação anterior não vale para outra ação.
4. **Trava no banco.**
   - As regras negam `delete` (F1-T01).
   - A proteção contra exclusão do banco fica ligada (F1-T10).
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
    gates/       AuthGate, RoleGate, VersionGate (versaoMinimaApp), ErrorBoundary
    layout/      AppShell, Navbar, OrigemSelector
  shared/
    lib/         money.ts (Centavos, Bp, parse e formatação pt-BR), dates.ts, text.ts (busca sem acento),
                 sort.ts (collator pt-BR), ids.ts, result.ts, imagem/ (WebP e miniatura)
    config/      env.ts, storageKeys.ts, breakpoints.ts, formasPagamento.ts, sentinelas.ts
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
  data/
    firebase/    client.ts (initializeFirestore, cache persistente, emuladores, App Check), errors.ts (código → PT)
    auth/        authService.ts
    schemas/     Zod por coleção (v1 tolerante e v2 estrito)
    mappers/     documento ↔ domínio; ÚNICO lugar que conhece o formato gravado e o legado
    repositories/ base (exclusão lógica, metadados, auditoria) + um por agregado
    use-cases/   registrarVenda, editarVenda, cancelarVenda, ajustarEstoque, definirEstoque, reporEstoque,
                 transferirEstoque, definirDepositoPadrao, excluirDeposito, salvarProduto, salvarRegra,
                 salvarPromocao, salvarFormasPagamento, ...
    sync/        sincronização incremental por atualizadoEm, verificação por contagem
  state/         sessao, catalogo, precos, estoque, vendas, carrinho (persistido), ui
  features/
    auth/        LoginPage
    pdv/         PdvPage, catalogo/, carrinho/, checkout/, hooks/
    vendas/      VendasPage, filtros/, kpis/, VendaCard, editar/
    catalogo/    produtos/, estoque/, taxonomia/ (categorias e coleções), depositos/
    precos/      origens/, promocoes/, pagamentos/
    origens/     OrigensModal
    admin/       auditoria, erros do app, diagnóstico (só admin)
scripts/
  ops/         backup-prod, restaurar, contas (somente leitura), cota
  admin/       papeis (custom claims e Usuarios), contas (desabilitar, cadastro) — exigem --confirmar
  migrations/  executor + M001…M015
  seed/        backup → emulador/homologação (anonimizado)
  audit/       schema, invariantes, reconciliação de estoque
tests/
  rules/       @firebase/rules-unit-testing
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

**Registrar venda (funciona offline)**

1. O carrinho ganha um `vendaId` (`doc(collection(db,'Vendas')).id`) assim que recebe o primeiro item. O id fica no rascunho persistido no aparelho.
2. `calcularCheckout` (domínio) produz os itens, os ajustes, os totais e o `contextoPreco`.
3. `registrarVenda` monta **um único `writeBatch`**, sem nenhuma leitura:
   - cria `Vendas/{vendaId}`;
   - incrementa `Estoques/{produtoId}`;
   - cria `MovimentosEstoque/{vendaId}-1-{produtoId}-{depositoId}`;
   - cria `Auditoria/Venda-{vendaId}-1`.
4. O commit é aplicado no cache local na hora. A tela mostra **"Venda registrada"**, com o indicador **"pendente"** até a confirmação do servidor.
5. **Duplicidade é impossível:**
   - os ids são determinísticos;
   - as regras só permitem criar `Vendas` e `MovimentosEstoque`;
   - um reenvio vira atualização, que as regras negam, e o lote inteiro é rejeitado.
6. Se o servidor rejeitar a venda (regra), aparece um alerta. O rascunho fica guardado para revisão e o erro é registrado em `ErrosApp`.

**Editar ou cancelar venda (exige conexão)**

1. Uma `runTransaction` lê a venda e confere `status === 'ativa'` e a `versao` esperada.
2. O domínio planeja os movimentos de estoque e os novos totais (§5.7).
3. A transação grava a venda com `versao + 1`, os incrementos, os movimentos e a auditoria.
4. As regras exigem `versao == anterior + 1`: um segundo aparelho desatualizado é recusado.

**Sincronização incremental (F9-T01)**

- **Catálogo e configurações:**
  1. Lê do cache persistente.
  2. Escuta só `where('atualizadoEm', '>', ultimaSync − margem)`.
  3. Confere a contagem com `count()` (1 leitura). Se divergir, faz uma ressincronização completa.
- **Vendas:** lista por período, paginada, com KPIs por agregação (F9-T02).

**Versão mínima**

- O `VersionGate` compara a versão do app com `Configuracoes/geral.versaoMinimaApp`.
- Se a versão do aparelho for menor, ele bloqueia o app e mostra "Atualizar agora".
- É isso que garante que nenhum tablet antigo grave no formato velho depois de uma migração.

---

## 5. Modelo de dados v2

### 5.1 Convenções

- **Nomes:** coleções em `PascalCase` e campos em `camelCase`, em português, como hoje.
- **IDs:** string. Quando o id garante unicidade ou idempotência, ele é determinístico:

  | Coleção | Formato do id |
  |---|---|
  | RegrasPreco | `{origemId}` |
  | Estoques | `{produtoId}` |
  | FotosProdutos | `{produtoId}` |
  | MovimentosEstoque de venda | `{vendaId}-{versao}-{produtoId}-{depositoId}` |
  | Auditoria | `{Entidade}-{id}-{versao}` |

- **Dinheiro:** inteiro em centavos, sempre com o sufixo `Centavos`. Nunca float.
- **Percentual:** inteiro em pontos-base (1% = 100), com o sufixo `Bp`.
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
- **Versão do schema:** `Configuracoes/geral.schemaVersao` diz qual formato o app deve gravar (1 ou 2). É a chave da migração (§6.1).

### 5.2 Coleções

| Coleção | Campos (além dos metadados) | Quem escreve | Observações |
|---|---|---|---|
| `Configuracoes/geral` | `depositoPadraoId`, `versaoMinimaApp`, `schemaVersao` | admin | Novo. Substitui o `padrao` espalhado pelos depósitos (A3, M14) |
| `Configuracoes/formasPagamento` | `metodos.{pix,dinheiro,debito,credito}: { habilitado, taxa: {ativo, ...Ajuste}, desconto: {ativo, ...Ajuste} }` + `Versoes/{n}` | admin | Fim do formato antigo misturado (M5, REGRA-32) |
| `Usuarios/{uid}` | `nome`, `papel` (cópia do claim, para exibição), `ativo` | só scripts | Leitura: o próprio usuário e admin |
| `Categorias`, `Colecoes` | `nome`, `nomeBusca` | admin | Fim do `Nome` duplicado |
| `Origens` (ex-`Eventos`, Q-06) | `nome`, `nomeBusca`, `depositoId` (`null` = padrão) | admin | Mesmos IDs de hoje |
| `Depositos` | `nome`, `descricao` | admin | O padrão fica em `Configuracoes/geral` |
| `Produtos` | `nome`, `nomeBusca`, `precoCentavos`, `custoCentavos`, `categoriaId`, `colecaoId`, `ativo` (bool), `miniatura` (WebP ≤ 8 KB), `temFoto` + `Versoes/{n}` (`vigenteDesde`) | admin | `custoCentavos` pode ir para `ProdutosCustos/{id}`, se Q-03 for (b). Sem estoque e sem foto grande |
| `FotosProdutos/{produtoId}` | `dataUrl` (WebP 600 px, ≤ 300 KB), `bytes`, `largura`, `altura` | admin | Lida sob demanda (D-21) |
| `Estoques/{produtoId}` | `porDeposito: {depositoId: inteiro}` (todos os depósitos), `total` (= soma) | admin e vendedor (só incremento) | Separado do produto:<br>• o PDV não recebe leituras a cada venda;<br>• o vendedor dá baixa sem poder mudar preço;<br>• acabam as atualizações perdidas (A4) |
| `MovimentosEstoque` | `produtoId`, `depositoId`, `delta` (≠ 0), `tipo`, `vendaId`, `vendaVersao`, `loteId`, `motivo`, `uid`, `em`, `registradoEm` | admin e vendedor (só criação) | Tipos: VENDA, ESTORNO_VENDA, EDICAO_VENDA, AJUSTE, DEFINICAO, REPOSICAO, TRANSFERENCIA_SAIDA, TRANSFERENCIA_ENTRADA, INVENTARIO, MIGRACAO |
| `RegrasPreco/{origemId}` | `nome`, `ativo`, `comissao` (Ajuste ou `null`), `descontoPadrao` (Ajuste ou `null`, automático), `precosPorCategoriaCentavos`, `precosPorColecaoCentavos`, `precosPorProdutoCentavos` + `Versoes/{n}` | admin | O id igual ao da origem garante uma regra por origem (M4) |
| `Promocoes` | `nome`, `ativo`, `tipoAlvo`, `alvoIds[]`, `quantidadeMinima`, `modoAplicacao` (lote ou atingiu), `desconto` (Ajuste), `todasOrigens`, `origemIds[]`, `ordem` + `Versoes/{n}` | admin | Fim do sentinela `['todas']` |
| `Vendas` | Ver abaixo | vendedor cria; admin edita e cancela (Q-03) | Exclusão é sempre cancelamento |
| `Auditoria` | `entidade`, `entidadeId`, `acao`, `versao`, `uid`, `em`, `appVersao`, `origem` (app, script ou migracao), `resumo`, `alteracoes` (≤ 20 KB) | todos (só criação) | Leitura: admin |
| `ErrosApp` | `em`, `uid`, `appVersao`, `rota`, `mensagem`, `pilha` (≤ 8 KB), `contexto` | todos (só criação) | Leitura: admin. Ajuda a achar erros de execução |
| `Migracoes` | `id`, `ambiente`, `executadaEm`, `executadaPor`, `status`, contagens, `backup`, `verificacao` | só scripts | Controla quais migrações já rodaram |

**Venda v2 (`Vendas/{id}`)**

- **Identificação:** `codigo` (6 caracteres do id, para exibição), `status` (`ativa` ou `cancelada`), `versao`, `registradaEm`, `criadoEm`, `vendedorUid`, `vendedorNome`, `appVersao`, `versaoMotor` (`checkout@2`).
- **Contexto:**
  - `origemId`, `origemNome`, `depositoId`, `depositoNome`, `formaPagamento`;
  - `contextoPreco: { regra: {id, versao} | null, promocoes: [{id, versao}], pagamentos: {versao} }`, com **todas** as promoções ativas no momento (de qualquer origem), para que a edição possa trocar a origem;
  - `descontosDesligados: [chave]` (D-12).
- **Itens (`itens[]`):** `produtoId`, `produtoVersao`, `nome`, `categoriaId`, `categoriaNome`, `colecaoId`, `colecaoNome`, `quantidade`, `precoTabelaCentavos`, `precoUnitarioCentavos`, `origemPreco`, `custoUnitarioCentavos`, `subtotalCentavos`, `descontoAlocadoCentavos` e `totalCentavos`.
  - Valores de `origemPreco`: `TABELA`, `REGRA_PRODUTO`, `REGRA_COLECAO`, `REGRA_CATEGORIA` e `MANUAL`.
- **Ajustes (`ajustes[]`), na ordem da cascata:** `chave`, `tipo`, `refId`, `nome`, `config` (Ajuste), `baseCentavos`, `valorCentavos` e `automatico`.
  - Valores de `tipo`: `PROMOCAO`, `DESCONTO_REGRA`, `FORMA_PAGAMENTO` e `MANUAL`.
- **Totais:** `subtotalCentavos`, `descontoCentavos`, `totalCentavos`, `taxaCentavos`, `comissaoCentavos`, `custoCentavos`, `liquidoCentavos`, `lucroCentavos` e `itensQtd`.
- **Campos para consulta:** `categoriaIds[]`, `colecaoIds[]`, `semCategoria` e `semColecao`.
- **Outros:** `observacoes` e `cancelamento: {em, porUid, motivo} | null`.
- **Vendas antigas:**
  - os campos v1 ficam intactos;
  - os campos v2 são acrescentados pela M012, com `legado: true`.

### 5.3 Invariantes

Verificadas por `npm run audit:invariantes`.

1. Em `Estoques`, `total == Σ porDeposito`. As chaves são exatamente os depósitos existentes; um depósito excluído tem saldo 0.
2. Para cada par (produto, depósito), `porDeposito[d] == Σ delta` dos `MovimentosEstoque`, contando a partir do INVENTARIO da migração.
3. Em cada venda:
   - `subtotal == Σ itens.subtotal`;
   - `desconto == Σ ajustes.valor == Σ itens.descontoAlocado`;
   - `total == subtotal − desconto`, e `total ≥ 0`;
   - `liquido == total − taxa`;
   - o lucro segue a definição de Q-02.
4. Numa venda cancelada, os movimentos de estorno são o inverso exato dos movimentos vigentes da venda.
5. Existe exatamente uma regra por origem. O id garante isso.
6. `depositoPadraoId` aponta para um depósito que não foi excluído.
7. Todo documento editável tem os metadados completos e `versao ≥ 1`. Toda versão de uma entidade versionada tem seu documento em `Versoes`.
8. Referências órfãs (categoria, coleção, origem, depósito ou produto) aparecem no relatório. Referências a itens excluídos são aceitas.
9. Nenhum documento passa de 900 KB. O limite do Firestore é 1 MiB.

### 5.4 Índices (`firestore.indexes.json`)

| Coleção | Campos | Uso |
|---|---|---|
| Vendas | `status` ↑, `registradaEm` ↓ | Lista e KPIs por período |
| Vendas | `origemId` ↑, `status` ↑, `registradaEm` ↓ | Filtro por origem |
| Vendas | `categoriaIds` (array), `status` ↑, `registradaEm` ↓ | Filtro por categoria |
| Vendas | `colecaoIds` (array), `status` ↑, `registradaEm` ↓ | Filtro por coleção |
| MovimentosEstoque | `produtoId` ↑, `em` ↓ | Histórico do produto |
| MovimentosEstoque | `vendaId` ↑, `em` ↓ | Movimentos de uma venda |
| Auditoria | `entidade` ↑, `entidadeId` ↑, `em` ↓ | Histórico da entidade |

**Isenções de índice** (para economizar escrita e espaço): `Vendas.itens`, `Vendas.ajustes`, `Auditoria.alteracoes`, `FotosProdutos.dataUrl`, `Produtos.miniatura` e `ErrosApp.pilha`.

### 5.5 Regras de segurança e papéis

**Princípios das regras v2 (F6-T06 e F8-T02)**
- Tudo é negado por padrão.
- Cada coleção tem lista de campos permitidos (`keys().hasOnly`), tipos, faixas e campos imutáveis.
- Carimbos de horário obrigatórios: `criadoEm`/`atualizadoEm == request.time`.
- O autor é obrigatoriamente quem está logado: `*PorUid == request.auth.uid`.
- `versao` precisa ser a anterior + 1.
- O papel vem de `request.auth.token.papel`.
- Toda escrita de entidade exige a auditoria correspondente no mesmo lote (`existsAfter(/Auditoria/{Entidade}-{id}-{versao})`).
- `delete` é negado em tudo.
- `Usuarios` e `Migracoes` ficam fora do alcance do cliente.
- O App Check é aplicado no nível do serviço (F8-T04).
- Há testes de permissão e de negação para cada coleção × papel × operação, com cobertura de regras de 100%.

**Matriz de papéis proposta (Q-03)**

| Ação | admin | vendedor |
|---|---|---|
| Entrar, escolher a origem e vender no PDV | sim | sim |
| Ver o histórico de vendas | sim | sim, sem custo e lucro |
| Editar ou cancelar uma venda | sim | não |
| Ver custo e lucro | sim | não (opção b: o custo fica num documento separado) |
| Cadastrar e editar produtos, categorias, coleções e origens | sim | não |
| Ajustar, definir e repor estoque; transferir entre depósitos | sim | não (a proposta pode mudar se o vendedor repõe estoque na feira) |
| Gerenciar depósitos | sim | não |
| Regras de preço, promoções e formas de pagamento | sim | não |
| Auditoria e erros do app | sim | não |

**Regras provisórias da contenção (F1-T01)**

São aplicadas antes da v2. Os UIDs completos entram no arquivo na hora da execução, depois de Q-04 e Q-07.

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function contaConhecida() {
      return request.auth != null
        && request.auth.uid in ['<uid mar…>', '<uid cro…>', '<uid eri…>'];
    }
    match /{document=**} {
      allow read, create, update: if contaConhecida();
      allow delete: if false; // o app só faz exclusão lógica (S-01)
    }
  }
}
```

### 5.6 Motor de checkout v2 (`checkout@2`)

**Entrada**
- Linhas: produto (versão), quantidade e preço unitário resolvido.
- Contexto: regra da origem, promoções da época e configuração de pagamento.
- Forma de pagamento.
- Desconto manual (`Ajuste` ou nada).
- Chaves dos descontos automáticos desligados.

**Etapas, na ordem proposta em Q-01**
1. **Preço unitário** pela cadeia produto → coleção → categoria → tabela (PDVVEN-10). `subtotal = Σ preço × quantidade`.
2. **Promoções** (automáticas, D-09).
   - Cada promoção incide sobre o **valor que sobrou dos seus itens-alvo** (cascata, D-11) e vale no máximo esse valor.
   - O desconto de cada promoção é **alocado nos itens** pelo método do maior resto, e a promoção seguinte já parte dos valores atualizados.
   - Ordem entre promoções: campo `ordem` (padrão: ordem de criação).
3. **Desconto padrão da regra da origem** (automático, D-10), sobre o que sobrou da venda toda.
4. **Desconto da forma de pagamento**, sobre o que sobrou.
5. **Desconto manual**, em R$ ou %, sobre o que sobrou. Ele **soma** aos anteriores (D-09). Fica por último para que quem está no caixa veja o número final.
6. `total = o que sobrou`, nunca negativo.
7. **Taxa** da forma de pagamento sobre o total. **Comissão** da regra sobre o total.
   - `liquido = total − taxa`.
   - `custo = Σ custo × quantidade`.
   - `lucro` conforme Q-02.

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

**Edição** (exige conexão; D-13, D-14, D-15)
1. Carrega a venda e as versões referenciadas no `contextoPreco`. Uma venda legada usa o modo legado (S-04).
2. **Itens existentes:** o preço unitário gravado é mantido. Mudá-lo é edição manual e grava `origemPreco: MANUAL`.
3. **Quantidade alterada, item removido ou item adicionado:** as promoções são recalculadas com as **definições da época** e o motor da venda. Se a condição deixar de valer, o desconto some; se passar a valer, o desconto entra.
4. **Item novo:** o preço é resolvido pela regra da origem da venda **na versão vigente em `registradaEm`** e pela tabela do produto naquela data (`Produtos/{id}/Versoes`). Se o produto estiver inativo, ele aparece sinalizado (M19).
5. **Troca da forma de pagamento:** taxa e desconto da nova forma, conforme a configuração da época.
6. **Troca de origem (D-15):**
   - a comissão e o desconto padrão passam a ser os da regra da nova origem, na versão da época;
   - o estoque volta ao depósito antigo e é baixado do depósito **atual** da nova origem;
   - os preços dos itens são mantidos (S-03). O botão "Reaplicar preços da nova origem" é a ação manual que os recalcula.
7. O desconto manual e os descontos desligados são mantidos como estavam e reaplicados na cascata.
8. **Estoque:** para cada par (produto, depósito), devolve o que a versão anterior baixou e baixa o que a versão nova pede. Cada diferença gera um movimento `EDICAO_VENDA`. A prévia na tela usa o mesmo cálculo (corrige VENEDI-09).
9. A auditoria guarda a diferença completa: itens, ajustes, totais, origem, forma de pagamento e estoque.

**Cancelamento**
- É uma transação que só age se `status == 'ativa'`.
- Estorna os movimentos vigentes da venda no depósito em que eles aconteceram.
- Grava `cancelamento` e aumenta a `versao`.
- É idempotente: um clique duplo ou dois tablets não estornam duas vezes (M1).

---

## 6. Migrações de dados

### 6.1 Estratégia: expandir → migrar → contrair

1. **Expandir (F6-T02).**
   - O app passa a **ler os dois formatos** (v1 e v2).
   - Ele grava no formato indicado por `Configuracoes/geral.schemaVersao`. Ausente equivale a 1.
   - Essa versão é publicada com o formato 1.
2. **Bloquear versões antigas.** `versaoMinimaApp` é elevada até essa versão, o que tira de circulação qualquer tablet com código velho.
3. **Migrar (janela, §6.4).** As migrações M001–M014 rodam com backup antes e verificação depois.
4. **Virar a chave.** `schemaVersao = 2`, e o app passa a gravar v2. As regras v2 são aplicadas.
5. **Contrair (F10-T01).** Depois de pelo menos 14 dias estáveis, a M015 remove o legado e o código de compatibilidade é apagado.

### 6.2 Executor de migrações (`scripts/migrations/`)

- **Ambientes:** `--env emulator|hml|prod`. Usa o firebase-admin com a credencial do dono, mantida só em memória.
- **Simulação por padrão (`--dry-run`):** gera um relatório com quantos documentos mudam e exemplos da diferença.
- **`--apply`:**
  - em produção, exige `--confirmar <código mostrado na simulação>`;
  - faz um backup automático antes;
  - grava um **arquivo de desfazer** com o estado anterior de cada documento alterado;
  - escreve em lotes de no máximo 400 operações.
- **Idempotência:** rodar de novo não muda nada. Cada migração verifica o próprio estado em `Migracoes/{id}`.
- **`--verify`:** valida com Zod v2 e com as invariantes e grava o resultado em `Migracoes/{id}` e no REGISTRO.
- **Testes:** cada migração tem teste sobre a semente anonimizada no emulador. O ensaio completo também roda na homologação.

### 6.3 Lista de migrações

| ID | O que faz | Depende de |
|---|---|---|
| M001 | Cria `Configuracoes/geral` com:<br>• `depositoPadraoId` (o depósito com `padrao:true`; havendo mais de um, o mais antigo, com aviso);<br>• `versaoMinimaApp`;<br>• `schemaVersao: 1` | — |
| M002 | Cria `Usuarios/{uid}` e o custom claim `papel` | Q-03, Q-04 |
| M003 | Categorias e coleções: `nome` único (com `Nome` como fonte se faltar), `nomeBusca` e metadados v2 | — |
| M004 | Copia `Eventos` para `Origens` com os mesmos IDs e campos v2. `Eventos` fica congelada e as regras negam escrita nela | Q-06 |
| M005 | Depósitos: metadados v2. Remove `padrao`, que passa a ficar em M001 | M001 |
| M006 | Produtos:<br>• centavos, com arredondamento half-up e relatório de qualquer valor com mais de 2 casas;<br>• `categoriaId` e `colecaoId` como string (hoje `colecao` é DocumentReference);<br>• `ativo` booleano (`null` vira `true`, S-06);<br>• `nomeBusca`;<br>• `Versoes/1`, reconstruída dos logs quando possível (S-05) | Q-10 |
| M007 | Fotos: `fotoUrl` vai para `FotosProdutos/{id}`, e uma miniatura de 96 px é gerada. Os fallbacks `foto`, `imagemUrl` e `imagem` são incluídos | — |
| M008 | Estoque: cria `Estoques/{produtoId}` com **todos** os depósitos, a partir da **conferência física** (F6-T03), e um movimento INVENTARIO para cada par (produto, depósito). O relatório mostra a diferença entre o contado e o calculado antes | F6-T03, M005, M006 |
| M009 | Regras de preço: doc id = `origemId`, valores em centavos e `Versoes/1`. As antigas recebem exclusão lógica com `migradoPara`, e `idLegado` é preservado | M004 |
| M010 | Promoções: `desconto` como Ajuste, `todasOrigens`, `ordem` e `Versoes/1` | M004 |
| M011 | Formas de pagamento: schema v2 (fim do formato antigo misturado) e `Versoes/1` | — |
| M012 | Vendas (**só acrescenta campos**):<br>• `status`, `versao`, `registradaEm`;<br>• centavos, `ajustes` (vindos de `auditoriaDesconto`);<br>• `contextoPreco` legado, campos de consulta e `legado:true`.<br>**Os campos v1 não são alterados** | M004, M009–M011 |
| M013 | `historicoLogs` vai para `Auditoria` (`origem: migracao`, preservando o horário original). O campo só é removido na M015 | — |
| M014 | Dados de teste: exclusão lógica conforme Q-05 | Q-05 |
| M015 | **Contração:**<br>• remove `Nome`, `estoque`, `estoquePorDeposito`, `fotoUrl` e fallbacks, `historicoLogs` e `padrao`;<br>• congela `Eventos` e as regras antigas;<br>• acontece depois de pelo menos 14 dias estáveis, com nova confirmação | F10-T01 |

### 6.4 Janela de migração em produção (F6-T07)

1. Você escolhe um dia **sem feira** e avisa a equipe.
2. **Ensaio final na homologação:** M001–M014 completas e verificadas, com relatório no REGISTRO.
3. A IA envia o pedido de confirmação com a lista **exata** das migrações. Se algo fugir do previsto, ela para e pergunta de novo.
4. Backup da produção.
5. Deploy da versão com leitura dupla (se ainda não estiver em produção), e `versaoMinimaApp` elevada até ela.
6. M001 → M014, cada uma com simulação, aplicação e verificação.
7. `audit:schema` e `audit:invariantes` sem erros.
8. `schemaVersao = 2` e deploy das regras v2.
9. Smoke test (IA) e teste de aceitação (Você).
10. Registro completo, com o caminho do backup e dos arquivos de desfazer.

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
| F6 | Modelo v2, migrações e regras v2 | **Dados** | R5 |
| F7 | Regras de negócio novas (cascata, edição, histórico) | Deploy do app | R6 + UAT |
| F8 | Segurança completa (papéis, App Check, cabeçalhos) | Auth, regras e configuração | R7 |
| F9 | Desempenho, offline, PWA e acessibilidade | Deploy do app | R8 + UAT |
| F10 | Contração, auditoria final e aceite | Dados (M015) | v2.0.0 |

**Dependências**

- A F1-T01 é **urgente** e independe das demais: pode rodar já.
- Caminho principal: F0 → F1 → F2 → F3 → F4 → F5 → F6 → F7 → F9 → F10.
- A F8 começa depois da F4. A F8-T02 (regras com papéis) só depois da F6.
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
    - exporta para `firebase-data/seed`, que fica fora do git.
  - Aceite: no emulador aparecem 182 produtos e 118 vendas; nenhum e-mail real no seed.
  - Status: planejada.
- **F0-T07 · Regras e índices versionados.** Resp.: IA.
  - Fazer: `firestore.rules` com cópia exata das regras atuais e `firestore.indexes.json` vazio. Sem deploy.
  - Aceite: diff contra o backup vazio.
  - Status: planejada.
- **F0-T08 · Projeto de homologação `crodiloja-hml`.** Resp.: IA; depende de Q-11.
  - Fazer:
    - criar o projeto pela CLI, com Firestore em `southamerica-east1`;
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
  - Só depois de Q-12 e de pedido explícito de push.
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
  - Os botões de seed ("Carregar Promoções Padrões" e "Carregar Produtos de Teste") só aparecem fora de produção (D-23).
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
- **Release R2.**

### F4. Shell do app

- **F4-T01 · Stores.**
  - Sessão: usuário, papel e origem atual validada, o que corrige A5 e M15.
  - Coleções com seletores: um listener por coleção para o app todo.
  - Carrinho persistido (D-24).
- **F4-T02 · Router com rotas lazy.**
  - Rotas: `/pdv`, `/vendas`, `/produtos/{lista,estoque,categorias,colecoes}`, `/precos/{origens,promocoes,pagamentos}` e `/login`.
  - O botão voltar do Android funciona.
  - O estado das telas é preservado (M7).
- **F4-T03 · Providers.**
  - Toast e Confirm com fila (M20).
  - Tema.
  - ErrorBoundary por rota.
  - VersionGate.
  - Estado de conexão.
- **F4-T04 · Code splitting.**
  - Chunks separados para Firebase e React, e um por rota.
  - Orçamento de tamanho verificado no CI.
- **F4-T05 · Componentes extraídos.** Navbar, seletor de origem e Login.
- **Release R3.**

### F5. Kit de UI e quebra dos god components (sem mudar comportamento)

- **F5-T01 · Tokens de design completos.**
  - Cores: semânticas, de coleção e de texto sobre a cor primária.
  - Escalas: z-index, espaçamento, raios e sombras.
  - Breakpoints únicos.
  - CSS Modules e fim das cores literais.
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

### F6. Modelo de dados v2 e migrações

- **F6-T01 · Schema v2 final.** Em `docs/refatoracao/03-modelo-dados-v2.md` e em Zod v2. Depende de Q-03, Q-06 e Q-10.
- **F6-T02 · Leitura dupla e escrita por `schemaVersao`** (§6.1).
- **F6-T03 · Conferência física do estoque.** Resp.: Você conta; a IA faz todo o resto.
  1. A IA gera a planilha (produto × depósito), com os valores atuais do sistema: legado, mapa e efetivo.
  2. Você conta e preenche.
  3. A IA valida faltas, duplicidades, negativos e produtos inativos, e monta o ponto de partida da M008.
- **F6-T04 · Executor e migrações M001–M014,** com testes.
- **F6-T05 · Ensaio completo.** Primeiro no emulador com a semente real anonimizada, depois na homologação. Os relatórios vão para o REGISTRO.
- **F6-T06 · Regras v2** (§5.5) com os testes completos, prontas antes da janela.
- **F6-T07 · Janela de migração em produção** (§6.4). Você confirma a data e a lista.
- **Release R5.**

### F7. Regras de negócio novas

- **F7-T01 · Motor `checkout@2`** (§5.6), com testes de propriedades.
- **F7-T02 · PDV com `checkout@2`.**
  - Linhas de ajuste com interruptores.
  - Desconto manual em R$ ou % que soma aos demais.
  - Os botões "⚡ Auto" e "⚡ Aplicar" saem, substituídos por D-09, D-10 e D-12. O checklist registra a mudança.
  - A venda passa a gravar o `contextoPreco`.
- **F7-T03 · Entidades versionadas.** Toda alteração de produto, regra, promoção ou forma de pagamento grava uma `Versoes/{n}` no mesmo lote.
- **F7-T04 · Edição de venda v2** (§5.7). Aplica S-03, S-04 e S-07 e corrige A9 e M19.
- **F7-T05 · Cancelamento v2.** Idempotente, com estorno no depósito certo.
- **F7-T06 · Histórico e KPIs só com o que foi gravado** (D-13, M11).
  - Filtros por `categoriaIds` e `colecaoIds` da venda.
  - Com filtro ativo, os KPIs somam só os itens que casam.
  - "Faturamento sem regra" usa o preço de tabela gravado.
  - Lucro conforme Q-02.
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

### F8. Segurança completa

- **F8-T01 · Papéis (D-22).** Script `scripts/admin/papeis.mjs`, matriz de Q-03 e migração M002.
- **F8-T02 · Regras v2 com papéis em produção,** com 100% de cobertura no emulador.
- **F8-T03 · Interface por papel.** `RoleGate`; ações e dados escondidos conforme Q-03.
- **F8-T04 · App Check.**
  - Provedor reCAPTCHA. A IA cria a chave pela API; se não houver API no Spark, você cria seguindo um roteiro de 5 minutos.
  - De 1 a 2 semanas em modo de monitoramento, depois aplicação obrigatória no Firestore e no Auth.
  - Tokens de debug para emulador e E2E.
- **F8-T05 · Cabeçalhos de segurança no Hosting.** CSP, `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` e HSTS.
- **F8-T06 · gitleaks** no pre-commit e no CI, e revisão do histórico do git.
- **F8-T07 · Revisão final das contas.**
  - Excluir a conta desconhecida (Q-07).
  - Política de senha, se o plano permitir.
- **F8-T08 · Erros do app.** Coleção `ErrosApp`, com criação limitada, e tela de diagnóstico para admin.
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

- **F10-T01 · M015.** Remove o legado, com confirmação.
- **F10-T02 · Fim da compatibilidade.** Remove os mappers v1 e desliga o `allowJs`.
- **F10-T03 · Auditoria final.**
  - `npm run audit:tudo`: schema, invariantes, regras, cobertura, tamanho, acessibilidade e segredos.
  - Resultado em `docs/refatoracao/05-relatorio-final.md`, com a evidência de cada DoD.
- **F10-T04 · README novo e runbooks.**
  - Deploy, rollback, backup e restauração, migração e incidente.
  - Adicionar usuário e trocar papel.
- **F10-T05 · Teste de aceitação final e aceite (Você).**
- **F10-T06 · Fechamento.** Backup final, tag `v2.0.0` e merge em `main`.

---

## 8. Quem faz o quê

| Atividade | Quem | Quando |
|---|---|---|
| Código, testes, scripts, migrações (emulador e homologação), documentação, REGISTRO, MAPA e análises | **IA** | Sempre |
| Preparar todo pedido de confirmação (o quê, por quê, impacto, backup, reversão) | **IA** | Antes de cada ação em produção |
| Confirmar cada ação em produção | **Você** | A cada pedido |
| Responder às perguntas Q-xx | **Você** | Até a fase indicada no §2.4 |
| Conferência física do estoque (F6-T03), na planilha preparada pela IA | **Você** | Antes da janela de migração |
| Teste de aceitação nos tablets, com roteiro preparado pela IA | **Você** | Fim das F5, F7, F9 e F10 |
| Avisar a equipe e recarregar os tablets depois de um deploy (até o VersionGate existir) | **Você** | Depois de cada release |
| Reautenticar o firebase-tools (`firebase login`, que abre o navegador) quando expirar | **Você** | Quando for preciso |
| Criar a chave reCAPTCHA, só se não houver API | **Você** | F8-T04 |
| Tornar o repositório privado, ou decidir mantê-lo público (Q-12) | **Você** | Antes de qualquer push |
| Plano Blaze e cartão de crédito (só se um dia quiser Storage, Functions ou PITR) | **Você** | Opcional |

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
- **Dados:** restauração seletiva a partir do backup ou do arquivo de desfazer da migração (§3.4).

---

## 10. Cotas do plano Spark

**Limites diários do Firestore:** 50 mil leituras, 20 mil escritas e 20 mil exclusões. Armazenamento de 1 GiB. Quando uma cota estoura, **o app para até o dia seguinte**. Esse é o maior risco operacional numa feira.

**Hoje (v1)**
- Cada abertura do app lê **tudo**: cerca de 357 documentos, inclusive todas as vendas desde sempre.
- O custo cresce com o histórico. Com 10 mil vendas, seriam 10 mil leituras por abertura, e 10 aparelhos abrindo 4 vezes ao dia estourariam a cota.

**v2 na escala-alvo**

Premissas:
- 10 aparelhos, 500 produtos e 10 depósitos;
- pico de 300 vendas por dia, com 3 itens por venda;
- cada aparelho abre o app a frio 4 vezes por dia.

| Consumo | Cálculo | Por dia |
|---|---|---:|
| Aberturas a frio, com sincronização incremental | 10 aparelhos × 4 × cerca de 100 leituras | 4.000 |
| Aparelho novo, primeira carga (uma vez só) | cerca de 700 | — |
| Repercussão de cada venda nos aparelhos com Vendas ou Estoque aberto (estimados 3) | 300 × 3 × (1 venda + 3 estoques) | 3.600 |
| Aba Vendas (páginas e agregações) | 10 × 10 consultas × cerca de 30 | 3.000 |
| Ranking de categorias do PDV (cache diário) | 10 × 60 | 600 |
| **Leituras** | | **≈ 11.200 (22%)** |
| **Escritas** | 300 vendas × 9 (1 venda + 3 estoques + 3 movimentos + 1 auditoria + folga) + 500 administrativas | **≈ 3.200 (16%)** |

**O que torna esses números possíveis**
1. O estoque fica separado do produto (`Estoques`). O PDV não escuta estoque, então uma venda não gera leituras nos outros PDVs.
2. Sincronização incremental sobre o cache persistente, com verificação por contagem.
3. A aba Vendas usa paginação e agregações, sem baixar o histórico.
4. Monitor de cota (F9-T08).

A meta da DoD-17 é usar no máximo 40% da cota.

---

## 11. Riscos

| ID | Risco | Mitigação |
|---|---|---|
| RSK-01 | A cota do Spark estoura durante uma feira | §10, monitor de cota e, como seguro opcional, o Blaze com alerta de orçamento (decisão sua) |
| RSK-02 | Um tablet com versão antiga grava no formato velho depois da migração | VersionGate, `index.html` sem cache (F1-T09) e regras v2 que recusam o formato v1 |
| RSK-03 | O estoque diverge na migração | Conferência física, simulação, arquivo de desfazer, verificação por invariantes e ensaio na homologação |
| RSK-04 | Perda de dados sem PITR | Backup antes de toda escrita, proteção contra exclusão, regras sem `delete` e exclusão sempre lógica |
| RSK-05 | Regressão ao quebrar os god components | Checklist §9 com IDs, E2E de caracterização, capturas de tela antes e depois, e UAT |
| RSK-06 | Venda offline recusada pelo servidor na sincronização | Mesma validação no cliente (Zod igual às regras), testes de regras, `ErrosApp` e alerta na tela |
| RSK-07 | A credencial do firebase-tools expira | `firebase login` (você), sem chave de conta de serviço em disco |
| RSK-08 | O escopo é grande | Fases independentes, cada uma com valor próprio e reversível. Nenhuma depende de terminar tudo |
| RSK-09 | O App Check bloqueia tablets legítimos | Uma a duas semanas em modo de monitoramento antes de aplicar, e tokens de debug |
| RSK-10 | Os dados já foram lidos pela conta desconhecida | Não dá para reverter. A contenção impede novos acessos. O sistema não tem dados de clientes (S-02) |
| RSK-11 | O repositório fica dentro do OneDrive (risco de travas e conflitos em `.git`, `node_modules` e dados do emulador) | Os dados do emulador ficam fora do git. Mover o repositório para fora do OneDrive é recomendado, mas fica a seu critério. A conta do firebase-tools está vinculada ao caminho atual da pasta |
| RSK-12 | O repositório é público e os documentos contêm dados de negócio | Q-12. Nenhum push sem pedido explícito. Nunca commitar backups ou sementes |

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

**Push e PR:** só com pedido explícito seu (Q-12).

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
