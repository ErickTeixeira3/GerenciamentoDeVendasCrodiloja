# Registro da refatoração

Este arquivo guarda **tudo o que foi feito**, do jeito que foi feito: código, configuração, dados, infraestrutura e o próprio plano. Ele serve para nunca perder o que mudou e por quê, e para achar a origem de bugs e erros de execução.

**Como usar para investigar um problema**
1. Pegue a versão do app em que o problema apareceu. A partir da F0-T14, ela aparece no app e fica gravada nas vendas e na auditoria.
2. Ache o commit: `git log --oneline`.
3. A mensagem do commit traz `(R-nnnn)`. Procure esse número aqui.
4. A entrada aponta para a tarefa no [02-plano.md](02-plano.md), para os itens do checklist no [01-diagnostico.md](01-diagnostico.md) §9 e para as linhas do [MAPA.md](MAPA.md) (de onde veio e para onde foi cada trecho).

**Regras** (detalhadas no [AGENTS.md](../../AGENTS.md) §3)
1. Toda mudança gera uma entrada nova no **fim** do arquivo, no **mesmo commit** da mudança. Ações em produção, que não são commits, viram uma entrada logo depois de executadas.
2. A numeração é sequencial (`R-0001`, `R-0002`…) e nunca reaproveitada. Cada entrada também ganha uma linha no índice abaixo.
3. Entradas antigas **não são editadas**.
   - A única exceção é completar um campo marcado como "a preencher".
   - Correções e reversões viram entradas novas que citam a original.
   - Tentativas que falharam também são registradas.
4. Fatos exatos, sem texto vago:
   - comandos executados e o resultado obtido;
   - números, IDs, caminhos de arquivo e versões publicadas.
5. Nunca registrar segredos, tokens, senhas, conteúdo de backups ou e-mails completos.

## Índice

| Registro | Data | Tarefa | Resumo | Produção? |
|---|---|---|---|---|
| [R-0001](#r-0001) | 2026-12-07 | F0-T00 | Diagnóstico completo do código (6 auditorias) | Não |
| [R-0002](#r-0002) | 2026-12-07 | F0-T00 | Inspeção somente leitura da produção e backup completo | Leitura |
| [R-0003](#r-0003) | 2026-12-07 | F0-T00 | Commit do baseline `e08771e` e deploy em produção | **Sim** (hosting) |
| [R-0004](#r-0004) | 2026-12-07 | F0-T00 | Investigação complementar do incidente de segurança | Leitura |
| [R-0005](#r-0005) | 2026-12-07 | F0-T00, F0-T02 | Plano, diretrizes para IA, registro, mapa e `.gitignore` | Não |

## Modelo de entrada

Copie o bloco abaixo para cada entrada nova.

```markdown
## R-nnnn

**AAAA-MM-DD · Fx-Tyy · Título curto**

- **Decisões e IDs:** D-xx, bugs (A1, M5…), itens do checklist (PDVVEN-12…), migrações (M0xx)
- **Branch e commit:** `branch`; o commit é o que traz `(R-nnnn)` na mensagem (`git log --grep "R-nnnn"`)
- **Ambiente:** local | emulador | homologação | PRODUÇÃO (confirmada pelo usuário em AAAA-MM-DD HH:MM: "citação")
- **O que foi feito:** passo a passo exato (arquivos, funções, comandos)
- **Por quê:**
- **Arquivos:** criados, alterados e removidos (o MAPA mostra de onde veio cada trecho)
- **Como verificar:** comandos e resultados obtidos (ex.: `npm run verify` → 214 testes passando)
- **Impacto em dados de produção:** nenhum, ou descrição + caminho do backup usado
- **Riscos e pontos de atenção:**
- **Como reverter:**
- **Pendências geradas:**
```

---

## R-0001

**2026-12-07 · F0-T00 · Diagnóstico completo do código**

- **Decisões e IDs:** nenhuma decisão. Este registro gerou os IDs de bugs (A1–A10, M1–M21) e o checklist de regressão.
- **Base analisada:**
  - `main` em `892c4fb`;
  - as alterações ainda não commitadas na época: 9 arquivos modificados (cerca de 2,3 mil linhas) e 2 novos, `PromocaoModal.jsx` e `FormasPagamentoConfig.jsx`. Essas alterações viraram o commit `e08771e` no R-0003.
- **Ambiente:** local, somente leitura.
- **O que foi feito:**
  1. Seis auditorias independentes, executadas por agentes em paralelo:
     - camada de dados;
     - Produtos;
     - PDV e shell;
     - Regras de Preço;
     - Vendas, Origens, Common e CSS;
     - análise transversal (build, lint e duplicação).
  2. Cada arquivo foi lido linha a linha.
  3. Os bugs mais graves foram conferidos de novo diretamente no código. Eles estão marcados com ✔ no diagnóstico.
  4. `npm run build` foi usado para medir o bundle: um único chunk de 1.100 kB, 299 kB com gzip.
  5. `oxlint` foi usado para o lint: 53 avisos e 0 erros.
- **Por quê:** o usuário pediu uma visão 100% do estado atual antes de planejar uma refatoração completa sem perda de função.
- **Arquivos:** `docs/refatoracao/01-diagnostico.md`, seções 1 a 9. O arquivo só foi commitado no R-0005.
- **Como verificar:** ler o diagnóstico. Os números de linhas citados referem-se à árvore analisada, que é idêntica a `e08771e`.
- **Impacto em dados de produção:** nenhum.
- **Pendências geradas:** decisões de negócio (diagnóstico §7), respondidas e consolidadas no plano §2.

## R-0002

**2026-12-07 · F0-T00 · Inspeção somente leitura da produção e backup completo**

- **Decisões e IDs:** D-01 (somente leitura). Os achados estão no diagnóstico §10.
- **Ambiente:** PRODUÇÃO, **só leitura**. O usuário autorizou leituras: "pode ler tudo que precisar de onde quiser".
- **O que foi feito:**
  1. Um script de inspeção (`inspect-prod.mjs`, na pasta temporária da sessão; vai ser versionado em F0-T03) obteve um token de acesso com a conta dona do projeto.
     - Usou as funções internas do firebase-tools: `getProjectDefaultAccount` + `getAccessToken`.
     - O token ficou só em memória, nunca foi impresso nem gravado.
     - O script aceitava apenas GET e endpoints de listagem e consulta.
  2. Ele leu:
     - as releases do Hosting e os arquivos da versão publicada;
     - as regras ativas do Firestore;
     - a configuração do banco (região, PITR e proteção contra exclusão) e os índices;
     - a configuração do Auth;
     - as contas, sem hashes de senha;
     - os buckets do Storage;
     - **todos os documentos das 9 coleções**.
  3. A saída foi gravada em `C:\Users\erick\crodiloja-backups\2026-12-07-pre-deploy\`, fora do repositório e do OneDrive. Ali ficam:
     - `hosting/`, `rules/` e `firestore/database.json`;
     - `firestore/indexes.json` e `firestore/collections/<Coleção>.json` (formato REST);
     - `auth/config.json` e `auth/users.json`;
     - `storage/buckets.json` e `summary.json`.
  4. Um script de análise offline (`analyze-snapshot.mjs`) leu esse backup e calculou:
     - a frequência dos campos;
     - a divergência entre o estoque legado e o mapa por depósito;
     - estatísticas de vendas e imagens.
- **Problemas encontrados no caminho:**
  - **403 nas primeiras chamadas.** A conta global do firebase-tools era outra conta Google, sem acesso ao projeto.
    - Corrigido usando a conta vinculada à pasta do projeto, com `getProjectDefaultAccount(path.resolve(dir))` e `process.cwd()` como alternativa.
    - O script passou a rodar a partir da pasta do projeto, porque o firebase-tools associa a conta ao caminho Windows da pasta.
  - **403 na API do Storage.** Não foi erro: confirma que o Storage nunca foi ativado.
- **Como verificar:** o `summary.json` do backup tem as contagens: 15 categorias, 25 coleções, 8 eventos, 3 depósitos, 182 produtos, 118 vendas, 2 regras, 3 promoções e 1 configuração.
- **Impacto em dados de produção:** nenhum (só leitura).
- **Riscos e pontos de atenção:**
  - o backup contém e-mails da equipe;
  - ele nunca deve ir para o git nem para fora desta máquina sem decisão do usuário.
- **Pendências geradas:**
  - incidente de segurança (diagnóstico §10.2) e contenção F1-T01;
  - 19 produtos com estoque divergente, que vão para a conferência F6-T03.

## R-0003

**2026-12-07 · F0-T00 · Commit do baseline `e08771e` e deploy em produção**

- **Decisões e IDs:** D-03 e D-04.
- **Ambiente:** PRODUÇÃO, por ordem explícita do usuário em 2026-12-07: "independente do resultado, preciso que essa versão seja commitada e seja feito o deploy".
- **O que foi feito:**
  1. Conferência do Hosting pela API (R-0002): a produção rodava a release de 2026-10-30 19:13Z (`index-BGhwfczB.js`), **sem** as funcionalidades novas. O JS publicado tinha 0 ocorrências de "Promoções e Combos", `historicoLogs` e `excluido`.
  2. Foi criada a branch `feature/promocoes-pagamentos-auditoria` a partir de `main@892c4fb`.
  3. Commit `e08771e`, "feat: promoções, taxas/descontos por forma de pagamento, soft delete e auditoria", em 2026-12-07 15:01:22 -0300, com 11 arquivos:
     - `src/App.jsx` e `src/index.css`;
     - `src/components/PDV/PDVView.jsx` e `src/components/Produtos/ProdutosManager.jsx`;
     - `src/components/RegrasPreco/RegraPrecoModal.jsx`, `RegrasPrecoView.jsx`, `FormasPagamentoConfig.jsx` (novo) e `PromocaoModal.jsx` (novo);
     - `src/components/Vendas/EditSaleModal.jsx` e `VendasList.jsx`;
     - `src/services/firestoreService.js`.
  4. `npm run build` gerou `dist/assets/index-g2vKAx2j.js` e `index-BcoH26mB.css`.
  5. Deploy: `npx --no-install firebase deploy --only hosting --project crodiloja-599eb -m "e08771e baseline: promocoes, pagamentos, soft delete e auditoria"`.
  6. Release publicada em **2026-12-07T18:02:02.834Z**:
     - versão publicada: `sites/crodiloja-599eb/versions/b9c40f53eca8a369`;
     - versão anterior, para rollback: `sites/crodiloja-599eb/versions/39964d4e00eab0fe`.
  7. `main` avançou para `e08771e` (fast-forward, só local). Foi criada a branch `refactor/arquitetura` a partir de `main`.
- **Como verificar:**
  - o `index.html` publicado referencia `index-g2vKAx2j.js`;
  - esse JS contém "Promoções e Combos" (conferido pela API do Hosting depois do deploy).
- **Impacto em dados de produção:** o deploy **não grava dados**, mas mudou o comportamento em produção:
  - as 3 promoções "Combo" (criadas em 05/11 pelo seed automático da versão local) passaram a ser aplicadas no PDV;
  - as 2 vendas de teste canceladas deixaram de aparecer;
  - a configuração de pagamento no formato antigo é lida com a normalização nova.
- **Riscos e pontos de atenção:**
  - Um tablet pode ficar até 1 hora na versão antiga (`max-age=3600` no `index.html`) se não for recarregado. A correção é a F1-T09.
  - `origin/main` continua em `892c4fb`: nada foi enviado ao GitHub.
- **Como reverter:** republicar a versão `39964d4e00eab0fe`, pela API de releases do Hosting (com confirmação) ou pelo console (Hosting → histórico → Reverter).
- **Pendências geradas:** Q-09, sobre as promoções "Combo" que já estão valendo.

## R-0004

**2026-12-07 · F0-T00 · Investigação complementar do incidente de segurança**

- **Decisões e IDs:** A10. Os resultados estão no diagnóstico §10.2, em "Investigação complementar".
- **Ambiente:** PRODUÇÃO, só leitura, e o backup local do R-0002.
- **O que foi feito:**
  1. Script somente leitura (`auth-activity.mjs`, na pasta temporária da sessão; vai para `scripts/ops/contas.mjs` em F0-T03).
     - Chamou `POST accounts:query` do Identity Toolkit, que é um endpoint de listagem.
     - Imprimiu, para cada conta: e-mail mascarado, criação, último login, **`lastRefreshAt`** (último token emitido), troca de senha, `validSince`, verificação de e-mail e se está desabilitada.
     - Não imprimiu hashes nem tokens.
  2. Varredura do backup em busca de qualquer escrita entre 2026-11-22 18:30Z e 21:00Z (`createTime`, `updateTime` e campos de data) e de qualquer ocorrência do UID da conta desconhecida.
  3. `git -c credential.helper= ls-remote --heads origin`, com prompt desativado, para saber se o GitHub aceita acesso anônimo.
- **Resultados:**
  - A conta `fir…` teve o último token emitido em 22/11 19:07Z, no próprio cadastro. Com tokens de 1 hora, ela só acessou até cerca de 20:07Z.
  - Na janela investigada: **0 escritas** e **0 ocorrências** do UID.
  - A única conta com token emitido depois de 28/11 é a `mar…` (01/12 19:38Z). As outras pararam em 04/11 e 07/11.
  - O GitHub respondeu ao acesso anônimo (`refs/heads/main` em `892c4fb`): o repositório é provavelmente público.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:**
  - Não dá para descartar leitura nem exclusão definitiva pela conta desconhecida, porque não há logs de acesso a dados nem PITR.
  - Os documentos de `docs/refatoracao/` não devem ir para um repositório público (Q-12).
- **Pendências geradas:** Q-04, Q-07, Q-08 e Q-12.

## R-0005

**2026-12-07 · F0-T00, F0-T02 · Plano, diretrizes para IA, registro, mapa e `.gitignore`**

- **Decisões e IDs:** registra as decisões D-01 a D-24, as suposições S-01 a S-10 e as perguntas Q-01 a Q-12 do plano §2. Atende D-16 (diretriz de registro).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0001–R-0005)` na mensagem. **Sem push** (Q-12).
- **Ambiente:** local.
- **O que foi feito:**
  1. `docs/refatoracao/02-plano.md` (novo):
     - objetivo e Definição de Pronto (DoD-01 a DoD-24);
     - decisões, suposições e perguntas;
     - ambientes e proteção dos dados reais;
     - arquitetura-alvo e modelo de dados v2;
     - migrações M001–M015;
     - fases F0–F10 com tarefas, aceite e responsável;
     - cotas do Spark e riscos.
  2. `docs/refatoracao/REGISTRO.md` (este arquivo), com as regras, o modelo e as entradas R-0001 a R-0005.
  3. `docs/refatoracao/MAPA.md` (novo): rastreabilidade do código antigo (arquivo:linhas em `e08771e`) para o destino planejado, com tarefa e status.
  4. `AGENTS.md` (novo, na raiz): regras invioláveis para qualquer IA, diretriz de registro, protocolo de confirmação para produção, convenções e comandos. `CLAUDE.md` (novo) importa o `AGENTS.md`.
  5. `docs/refatoracao/01-diagnostico.md`:
     - IDs nos 203 itens do checklist §9 (`SHELL-01`…);
     - nota em §7 apontando para as decisões no plano;
     - adendo §10 (inspeção da produção) com a investigação complementar do R-0004.
  6. `.gitignore`: entradas para dados do emulador, backups, relatórios de teste e cobertura, `.env` locais e logs do emulador.
- **Como verificar:**
  - `grep -cE '^- \[ \] \*\*[A-Z]+-[0-9]{2}\*\*' docs/refatoracao/01-diagnostico.md` → **203**, sem duplicados.
  - Por prefixo: SHELL 26, COMUM 12, PDVCAT 16, PDVVEN 35, VENHIS 13, VENEDI 14, ORIG 6, PROD 20, EST 13, TAXDEP 7, REGRA 33 e DADOS 8.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit (só documentação e `.gitignore`).
- **Pendências geradas:**
  - confirmação da F1-T01;
  - respostas urgentes: Q-04, Q-07, Q-09 e Q-12;
  - início da F0.
