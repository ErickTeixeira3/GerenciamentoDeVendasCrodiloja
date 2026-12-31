# AGENTS.md: diretrizes obrigatórias para agentes de IA

**Projeto:** Crodiloja, sistema de PDV de vendas.
**Stack:** React 19 + Vite + Firebase (Firestore, Auth e Hosting), no plano Spark (gratuito).
**Situação:** em refatoração completa desde 2026-12.

Este arquivo vale para qualquer IA (Claude, Codex, Copilot, Cursor e outras). **Leia tudo antes de qualquer ação.**

---

## 1. Fontes da verdade

| Arquivo | Para quê |
|---|---|
| [docs/refatoracao/02-plano.md](docs/refatoracao/02-plano.md) | Decisões (D), suposições (S), perguntas (Q), arquitetura-alvo, modelo de dados v2, migrações, fases e tarefas |
| [docs/refatoracao/01-diagnostico.md](docs/refatoracao/01-diagnostico.md) | Estado atual, bugs (A1–A10, M1–M21) e checklist de regressão (§9, 203 IDs) |
| [docs/refatoracao/REGISTRO.md](docs/refatoracao/REGISTRO.md) | Tudo o que já foi feito. Leia as últimas entradas antes de começar |
| [docs/refatoracao/MAPA.md](docs/refatoracao/MAPA.md) | De onde veio e para onde vai cada trecho do código |
| `docs/refatoracao/04-matriz-verificacao.md` (criada na F0-T12) | Cada item do checklist ligado ao teste ou ao passo de UAT que o cobre |
| [docs/refatoracao/08-auditoria-de-conformidade.md](docs/refatoracao/08-auditoria-de-conformidade.md) (R-0183) | Auditoria de 2026-12-21: os achados `AF-01` a `AF-80` e a tarefa das fases F11 a F15 que corrige cada um. Leia antes de pegar uma tarefa dessas fases |

**Em caso de conflito**, vale nesta ordem:
1. a decisão mais recente do usuário que estiver registrada;
2. o plano;
3. o diagnóstico.

Se ainda houver dúvida, **pergunte ao usuário**.

---

## 2. Regras invioláveis

1. **Não escreva em produção sem confirmação.**
   - O projeto de produção é `crodiloja-599eb`. Ler é permitido.
   - Qualquer escrita exige confirmação explícita do usuário **na conversa atual e para aquela ação específica**, seguindo o protocolo do §6. Escrita inclui:
     - dados;
     - regras e índices;
     - Auth: contas e configurações;
     - Hosting: deploy e rollback;
     - configurações do banco.
   - Uma aprovação anterior não vale para uma ação nova.
   - Nas palavras do usuário (2026-12-07): "pode ler tudo que precisar de onde quiser", "só não exclui nem edita nada sem confirmar comigo".
2. **Faça backup antes de escrever em produção.** Sempre, e anote o caminho no REGISTRO.
3. **Nunca teste contra produção.**
   - Desde a F0-T04 (R-0015), a configuração vem dos arquivos `.env.*`: `npm run dev` usa o emulador, e o servidor local (`dev` e `preview`) se recusa a usar a produção. A versão de produção também se recusa a abrir num endereço local.
   - Nunca contorne essas travas e **não rode** scripts que escrevam na produção sem o protocolo do §6.
   - A versão local já gravou dados de teste em produção uma vez, pelo seed automático (diagnóstico §10.3).
   - Use o emulador (E1) ou a homologação (E2).
   - Os testes de scripts que acessam a produção usam só backups sintéticos e rodam com a rede bloqueada (`tests/suporte/`), nunca com um backup real (R-0017).
4. **Proteja segredos e dados.** Nunca imprima, grave em arquivo ou faça commit de:
   - tokens, inclusive os do firebase-tools, que só podem existir em memória;
   - senhas ou chaves de conta de serviço;
   - backups ou sementes;
   - e-mails completos de usuários.

   Os backups ficam em `C:\Users\erick\crodiloja-backups\`, fora do repositório e do OneDrive. A semente, os dados do emulador e o golden master ficam em `C:\Users\erick\crodiloja-dados\`, também fora dos dois (F0-T06).
5. **Push e publicação (D-40).**
   - A branch `refactor/arquitetura` pode ir para o `origin` (GitHub).
   - Push em `main`, tags, PRs, repositórios novos e qualquer outra publicação só com pedido explícito.
   - O repositório é **público** por decisão do usuário, até a revisão final de segurança (F10-T07). Nunca envie backups, sementes, segredos ou e-mails completos.
6. **Não mude comportamento sem base.**
   - A refatoração preserva o comportamento (D-18).
   - Uma mudança visível precisa citar uma decisão `D-xx` ou um bug (`A1`, `M5`…) e atualizar o checklist e a matriz de verificação.
   - Diante de uma regra de negócio nova ou ambígua, pergunte. Não invente.
7. **Toda mudança pertence a uma tarefa `Fx-Tyy` do plano.** Se não existir tarefa, proponha uma e registre a mudança no plano.
8. **Só faça commit com tudo passando.**
   - Sempre: `npm run verify`, que o hook de pre-commit também roda (F0-T09, R-0018).
   - As linhas de base de `scripts/qualidade/` só diminuem. Quando o código melhora, o `verify` falha até a linha de base ser atualizada no mesmo commit, com `-- --atualizar` no script que falhou (por exemplo, `npm run lint:base -- --atualizar`).
   - Mudança nas regras do Firestore: rode também `npm run test:rules`.
   - Mudança em fluxo de uso: rode também `npm run test:e2e`.
   - Mudança em repositório, caso de uso ou adaptador do Firestore: rode também `npm run test:integracao`.
9. **REGISTRO e MAPA vão no mesmo commit da mudança** (§3). Sem exceção.
10. **Exclusão definitiva é proibida.** No app, só exclusão lógica. Em scripts, só com confirmação e backup.
11. **Não edite entradas antigas do REGISTRO.** Correções viram entradas novas. A única exceção é a devolução do texto apagado das R-0115, R-0116 e R-0117 (D-92, F15-T04).
12. **Não amplie o escopo por conta própria.** Uma melhoria fora da tarefa vira sugestão, não código.
13. **Cada empresa só acessa os próprios dados** (D-25, D-56). Dentro dela, cada membro só acessa as lojas em que tem papel. É requisito obrigatório do usuário.
    - Caminhos do Firestore só saem de `plataforma/tenancy/caminhos.ts`, e só para coleções declaradas por um módulo; nunca escreva o nome de uma coleção numa chamada. Só a camada `infra` importa os caminhos (D-72).
    - Nada de `collectionGroup` em dados de negócio (a única exceção é `Membros`).
    - Toda coleção nova ganha teste de regras com um membro de outra empresa e um de outra loja da mesma empresa, que precisam ser negados.
    - Chaves guardadas no aparelho levam a conta, a empresa e a loja.
    - Papéis (D-57): `admin` é da plataforma e acessa todas as empresas; `titular` é o dono da empresa; `gerente` administra a empresa toda ou uma loja; `vendedor` vende e mexe em vendas e estoque de uma loja.
    - O código pergunta "pode fazer esta ação?" (D-47), nunca "qual é o papel?". Recursos e limites do plano são consultados do mesmo jeito (D-59).
14. **Prepare, não construa.** As expansões marcadas com "Preparar" no plano §2.6 ganham só o ponto de encaixe (campo, tipo ou interface) e um teste. Construir a função exige pedido do usuário.
15. **Expanda sem puxadinho** (D-62 a D-64; plano §4.8).
    - Uma função nova entra como módulo novo ou por um ponto de extensão (registro, porta, evento ou slot de interface). Não edite um módulo existente para encaixar outro. Se faltar um ponto de extensão, proponha-o no plano e crie-o antes, numa tarefa própria.
    - Só registra num ponto de extensão quem está acima do dono no grafo de dependências, ou o `app/` (D-73).
    - Esta regra vale para as expansões. Durante as fases, as tarefas do plano editam os módulos normalmente.
    - Proibido: `if` por empresa, loja ou papel; valores sentinela; importar arquivo interno de outro módulo; módulo antigo importando módulo novo.
    - Campo novo é opcional, tem valor padrão e sobe a `schemaVersao`. As regras aceitam o campo antes do app que o grava. Nada é renomeado no lugar (expand/contract).
    - Uma regra de negócio que muda com o tempo ganha versão nova; a antiga continua valendo para o histórico.

---

## 3. Diretriz de registro (obrigatória)

**Objetivo:** nunca perder o que foi feito nem como foi feito, e conseguir rastrear qualquer bug até a mudança que o causou.

Faça isto para **cada** mudança (código, configuração, dados, infraestrutura, dependências ou o próprio plano):

1. **Crie a entrada.** Adicione uma entrada `R-nnnn` (o próximo número) **no fim** de `docs/refatoracao/REGISTRO.md`, usando o modelo daquele arquivo, e uma linha no índice. Com vários agentes, só o coordenador numera (§9).
2. **Escreva fatos exatos:**
   - arquivos e funções alterados;
   - comandos executados e resultados obtidos (quantidade de testes, tamanhos, contagens);
   - IDs: tarefa, decisões, bugs, itens do checklist e migrações;
   - em caso de deploy, a versão publicada e a versão de rollback.
3. **Diga como verificar e como reverter.**
4. **Atualize o MAPA e a matriz.** Em `docs/refatoracao/MAPA.md`, registre destino real, status e `R-nnnn` de cada trecho do código antigo que foi movido, dividido, substituído ou removido. A partir da F0-T12, ligue cada item do checklist tocado ao teste que o cobre, em `docs/refatoracao/04-matriz-verificacao.md`.
5. **Atualize o plano.** Mude o status da tarefa para `concluída (R-nnnn)`.
6. **Faça um só commit.** Tudo vai no **mesmo commit** da mudança, com a mensagem `tipo(escopo): descrição [Fx-Tyy] (R-nnnn)`.
7. **Ações em produção** não geram commit. Registre logo depois de executar, num commit próprio, citando a confirmação do usuário.
8. **Registre também o que falhou.** Uma tentativa que falhou ou foi revertida entra com o que se tentou, o erro e o que se aprendeu.

---

## 4. Convenções

- **Idioma:** português no domínio, nos dados, na interface e na documentação (`Venda`, `registrarVenda`, `precoCentavos`). Termos técnicos consagrados em inglês são aceitos (`use*`, `Provider`, `Repository`, `Store`).
- **Dinheiro:**
  - sempre inteiro em centavos (tipo `Centavos`);
  - percentual em pontos-base (tipo `Bp`, 1% = 100);
  - nunca `float` para dinheiro, nunca `toFixed` em cálculo.
- **Módulos e camadas:** siga o plano §4.1 a §4.3 e §4.8. Cada módulo tem `dominio`, `aplicacao`, `infra` e `ui`, e outro módulo só usa o `publico/` dele (D-72). Um componente nunca importa o Firebase.
- **Arquivos:**
  - componentes em `PascalCase.tsx`;
  - hooks em `useAlgo.ts`;
  - testes em `*.test.ts(x)`, ao lado do código;
  - testes E2E em `tests/e2e/`, marcados com os IDs do checklist (por exemplo `@PDVVEN-12`).
- **Commits:** pequenos, uma tarefa por commit (ou uma sequência curta).
- **Branches:** `refactor/arquitetura` para integração; `hotfix/<nome>` a partir de `main`.
- **Fins de linha:** LF (depois da F0-T01).

---

## 5. Ambientes e comandos

| Ambiente | Projeto | Uso |
|---|---|---|
| Produção (E0) | `crodiloja-599eb` | Somente leitura, salvo confirmação (§6) |
| Emulador (E1) | local (`demo-…`) | Todo o trabalho e todos os testes. Com vários agentes, cada um usa o próprio projeto e as próprias portas (§9) |
| Homologação (E2) | `crodiloja-hml` (criado na F0-T08, R-0025, no Spark e sem custo: D-39), em https://crodiloja-hml.web.app | Testes nos tablets. Só o coordenador acessa (§9) |

**Comandos**

| Comando | Disponível |
|---|---|
| `npm run build`, `npm run lint` | Já |
| `npm run emu`, `npm run emu:parar` | Já (F0-T05, R-0016): Firestore na 8180, Auth na 9099, interface em `http://127.0.0.1:4000` |
| `npm run seed:gerar`, `emu:seed` e `emu:exportar` | Já (F0-T06, R-0019). A semente padrão, `C:\Users\erick\crodiloja-dados\seed\teste`, é a congelada do formato antigo (raiz v1), usada pelo `test:golden`. Para usar o app, aponte `CRODILOJA_SEMENTE` para a `seed\teste-v2` (R-0256), que tem os dados v2 e uma empresa fictícia de duas lojas (`titular.ficticio@teste.local`). O `emu:seed` apaga o emulador da instância e carrega a semente; as contas têm os UIDs reais, e-mails `usuarioN@teste.local` e a senha `SENHA_DO_EMULADOR` de `scripts/seed/lib/carga.mjs`. O `emu:exportar` grava o emulador em execução em `crodiloja-dados\emulador\`, e `CRODILOJA_EMU_IMPORTAR=<pasta> npm run emu` o sobe com esses dados |
| `npm run dev` | Liberado desde a F0-T04 (R-0015): usa o emulador, que precisa estar rodando (`npm run emu`) |
| `npm run verify`, `test`, `test:rules`, `test:e2e` | Já (F0-T09, R-0018). O `test:rules` e o `test:e2e` sobem um emulador próprio, na instância livre mais alta (de 9 a 1), e o encerram no fim. O `test:e2e` roda a caracterização (F0-T12, R-0027) no build de produção servido pelo `vite preview`, com os dados sintéticos de `tests/e2e/suporte/dados.ts` recarregados antes de cada teste. A matriz `docs/refatoracao/04-matriz-verificacao.md` liga cada item do checklist ao teste ou ao passo de UAT |
| `npm run test:integracao` (F3-T06, R-0072): repositórios e casos de uso no emulador próprio, no layout `empresas` e com o `firestore.rules` de hoje, com dois aparelhos (concorrência) e um sem servidor. Dados sintéticos; roda no CI | Já |
| `npm run test:golden` (F2-T09, R-0051): recalcula as vendas da semente local com o `checkout@1` e grava o relatório em `crodiloja-dados\golden\`. Fora do `verify`; sem a semente, é pulado | Já |
| `npm run test:visual` (F5-T01.a, R-0101; D-81): compara cada tela com as capturas "antes" de `crodiloja-dados\capturas\antes\` (temas claro e escuro; tablet, celular em pé e celular deitado), com os dados sintéticos do E2E e o relógio fixo, num emulador próprio. Fora do `verify` e do CI (a imagem depende da máquina). `-- -g <trecho> -u` grava de novo as capturas de uma tela, só com a diferença explicada no REGISTRO | Já |
| Partes do `verify`: `lint:base`, `format:check`, `typecheck`, `test:cobertura` (os testes de unidade, exigindo pelo menos 95% de cobertura no domínio puro, no conjunto e em cada módulo; R-0040, R-0253), `check:dependencias`, `check:caminhos`, `check:tamanho`, `check:estilos` (F5-T01.b, R-0102: `style={{}}` fixo e cores fora dos tokens, DoD-13) e `check:bundle` | Já (F0-T09, R-0018). O `npm run format` aplica o Prettier |
| `npm run check:registro` (DoD-21): REGISTRO em sequência, índice completo e todo commit desde o `e08771e` citando uma entrada existente. Roda no CI | Já (F0-T10, R-0022). O CI (`.github/workflows/verify.yml`) roda o `verify`, o `knip`, o `check:registro`, o `check:segredos -- --historico`, o `test:rules` e o `test:integracao` a cada push na `refactor/arquitetura`, sem deploy e sem segredos |
| `npm run check:segredos` (gitleaks; com `-- --historico`, varre todos os commits) e `npm run knip` (código morto, DoD-14) | Já (F0-T09, R-0018; F8-T06, R-0155; F10-T02/T03, R-0178). Ambos rodam no CI (e o gitleaks também no pre-commit) |
| `npm run backup:prod` (somente leitura), `ops:contas` e `ops:comparar` | Já (F0-T03, R-0014). O `backup:prod` sem opções é o completo, o único aceito como `--backup-antes`. Com `-- --incremental`, lê só o que mudou desde o backup mais recente; com `-- --empresa <id>`, só uma empresa (F15-T02, R-0254; D-106) |
| `npm run audit:schema`, `audit:invariantes`, `audit:recalcular` e `audit:tudo` | Já (F6-T04, R-0131; F10-T03, R-0179). Rodam sobre um backup local. O `audit:tudo` usa o mais recente e falha se não houver nenhum; sem os dados, só com `-- --sem-dados` (F15-T02, R-0254) |
| `npm run hml:configurar` e `hml:contas` | Já (F0-T08, R-0025). Só tocam o `crodiloja-hml`, por uma lista fechada. O `hml:contas` cria as contas da semente com a senha de `CRODILOJA_HML_SENHA`, que nunca é gravada |
| `npm run ops:restaurar` | Já (F0-T03, R-0017; R-0025: origem `--semente` e destino `hml`). Simula por padrão e só grava com `--confirmar <código>`. Na produção, exige `--backup-antes` e o protocolo do §6 |
| `npm run ops:versao-minima` | Já (F15-T05.f, R-0267). Mostra o `Sistema/app.versaoMinimaApp` do ambiente (`--env emulator\|hml\|prod`). Com `--para <x.y.z>` ou `nenhuma`, simula, e só grava com `--confirmar <código>`. Na produção, exige `--backup-antes` e o protocolo do §6. Quando subir e quando baixar: `docs/runbooks/deploy-e-rollback.md` §4.3 |
| `npm run deploy:hml`, `npm run deploy:prod` (com `-- --so <alvos>`; padrão: hosting, regras e índices) | Já (F0-T11, R-0026). O predeploy do `firebase.json` faz o build no modo do projeto. O `deploy:prod` só publica um commit, com `--confirmar <código>` (protocolo do §6); lê a versão de rollback e roda o `backup:prod` antes. Um `firebase deploy` direto na produção é barrado pelo predeploy |

**Credenciais**
- Os scripts usam a conta do firebase-tools vinculada à pasta do projeto: rode-os a partir da raiz do repositório (veja `firebase login:list`).
- Se a credencial expirar, peça ao usuário para rodar `firebase login`.

**Processos locais** (R-0016)
- A máquina também roda outros projetos, com servidores e emuladores próprios. A porta 8080, por exemplo, já está ocupada.
- **Nunca encerre processos por nome ou por padrão** (`java`, `node`, `firebase`…). Encerre só o que a sessão iniciou: pelo PID que ela gravou, ou pela linha de comando que cita este repositório ou a pasta da instância do emulador.
- O emulador para com `npm run emu:parar`, com as mesmas variáveis `CRODILOJA_EMU_*` do `npm run emu`.
- No Windows, encerrar a tarefa do terminal não encerra os processos filhos (`node`, `java` e `vite`). No fim, confira as portas e encerre o que sobrou pelo PID.

---

## 6. Protocolo de confirmação para produção

Antes de qualquer escrita em produção, envie esta mensagem e **espere a resposta**:

```
AÇÃO EM PRODUÇÃO: preciso da sua confirmação
- O quê: <comando ou operação exata, e o alvo>
- Por quê: <tarefa Fx-Tyy, decisão ou bug>
- Impacto: <o que muda para quem usa; quais dados e quantos documentos>
- Testado em: <emulador ou homologação, com o resultado>
- Backup: <caminho do backup feito agora>
- Como reverter: <passos e tempo estimado>
Responda "confirmo" para eu executar exatamente isso.
```

- Execute **só** o que foi confirmado.
- Se algo sair diferente do previsto, **pare** e pergunte de novo.
- No fim, verifique e registre (§3).

---

## 7. Como investigar um bug

1. **Versão do app → commit.** Pegue a versão (exibida no app a partir da F0-T14; gravada nas vendas e na auditoria a partir da F3-T07). Desde a F11-T09 (D-86), ela é `<release>+<SHA>`, como `2.0.1+abc1234`: o SHA é o commit (`git show abc1234`), e a release leva à tag (`git rev-list -n 1 v2.0.1`). Até a v2.0.0, a versão é sempre `0.0.0`, e só o SHA vale. Um `.mod` no fim indica um build com mudanças não commitadas, que nunca vai para a produção.
2. **Commit → REGISTRO.** A mensagem do commit traz `(R-nnnn)`. A entrada diz o que mudou, por quê, como verificar e como reverter.
3. **MAPA → código antigo.** Mostra onde estava o código (`git show e08771e:<arquivo>`) e para onde foi.
4. **Checklist → comportamento esperado.** O diagnóstico §9 diz como deveria funcionar, e a matriz de verificação aponta o teste que cobre o item.
5. **Coleções de diagnóstico.** `Auditoria` e `ErrosApp` (a partir da F8) mostram o que aconteceu nos dados e os erros que o app registrou.

---

## 8. Estado atual

Atualize esta seção ao fim de cada fase.

- **Produção:**
  - app: commit `02f5299`, release R11 `v2.0.3` (F13, `R-0213` a `R-0222`; D-99) + App Check em monitoramento (`F8-T04`), versão do Hosting `a279509cd8946cd4`, publicada em 2026-12-28 às 14:12:44Z em `https://crodiloja-599eb.web.app`, com o app mostrando `v2.0.3+02f5299`. Versão para rollback: `4a59d9bed682d572` (commit `47fda34`, v2.0.2; anteriores: `8585496fcf77fb2e` / commit `dbec3a5`, v2.0.1, `83bc6f2d60ebfa03` / commit `240bc82`, v2.0.0, `f8bf8f0fb5156a01` / commit `723c917`, `4129d50b9bbf3ecf` / R8, `61dff7cc9d6b6e1a` / R6+R7, `2ac6cf536f337db9` / R5, `a25d5576c29d0971` / R4 tag `prod-20261214-1` e `d8ec8e23013762f2` / R1 tag `prod-20261209-1`). `Sistema/app.versaoMinimaApp` = `2.0.2` desde a R10 (D-86, R-0212), sem mudança na R11 (D-99). Voltar o Hosting para a v2.0.2 não exige mudar a versão mínima; para a v2.0.1, exige antes baixá-la para `2.0.1` (R-0211). Cabeçalhos de cache e segurança ativos (`Content-Security-Policy` estrita com `worker-src 'self'; manifest-src 'self'` sem Google Fonts, `frame-ancestors 'none'`, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, HSTS, `no-cache` em `**` e 1 ano `immutable` em `/assets/`, R-0038, R-0154, R-0169, R-0174);
  - regras e índices do Firestore: regras v2 + M015 + F11 + F12 (1.571 linhas, ruleset `96484a9a-43fa-4a05-b4f2-c0af23208b0d`: da F12, auditoria e estoque conferidos no lote, `situacaoLojas` só junto com a loja e reativação só pelo admin, um titular só e a equipe do gerente de loja só das suas lojas; da F11, teto do `estoqueDelta` em 15, restauração de excluídos e resumos na `schemaVersao` 3; raiz v1 somente leitura para `ehAdmin()`) publicadas em 2026-12-22 às 17:16:41Z (rollback: ruleset `0303d5af-45b0-44f0-966f-bf13c691f1a4`, do `dbec3a5`) e 15 índices v2 (`11` compostos + `Membros.uid` incluindo `COLLECTION_GROUP`) em estado `READY`, sem mudança desde a v2.0.0 (R-0142, R-0165, R-0182, R-0200, R-0211); a R11 não mudou regras nem índices (R-0222). Backups da R11: `2026-12-28-pre-r11`, `2026-12-28-pre-deploy-02f5299` e `2026-12-28-pos-r11`. Backups da R10: `2026-12-22-pre-r10`, `2026-12-22-pre-deploy-47fda34` e `2026-12-22-pos-r10` (os da R9: `2026-12-22-2026-12-22-pre-r9`, `2026-12-22-pre-deploy-dbec3a5` e `2026-12-22-pos-r9`; os da Fase 10: `2026-12-18-f10-auditoria-final`, `2026-12-18-pre-f10-prod`, `2026-12-18-pre-deploy-240bc82` e `2026-12-18-final-v2-0-0`);
  - dados e Auth: dados em `Empresas/crodiloja` (`1.910` documentos em subcoleções / `2.368` totais verificados, `M015` aplicada e verificada com `0` erros, raiz v1 preservada com `436` docs somente leitura; os 7 resumos recalculados na `schemaVersao` 3 com o "sem regra" na R9, R-0201; `audit:schema` e `audit:invariantes` ok e `audit:recalcular` sem diferenças no backup `2026-12-28-pos-r11`, R-0222), 3 contas ativas (`mar…`, `cro…`, `eri…` com `plataformaAdmin: true`), cadastro público desligado e conta desconhecida `fir…` excluída definitivamente (R-0006, R-0142, R-0165, R-0182);
  - banco: proteção contra exclusão ligada (R-0006).
- **Branch de trabalho:** `refactor/arquitetura`, enviada ao `origin` até a publicação da R11, a pedido do usuário (R-0210 a R-0212, R-0219 e R-0222; D-40). Os commits da F14 e da F15 (R-0223 a R-0272) estão só no local. A `main` local está no `02f5299`, a versão em produção (R-0267), com as tags locais `prod-20261218-2`, `prod-20261222-1`, `prod-20261222-2`, `prod-20261228-1` e `v2.0.0`; a tag `v2.0.1` marca o `dbec3a5` (R9) e já está no `origin` (R-0202); as tags locais `v2.0.2` e `v2.0.3` marcam o `47fda34` (R10) e o `02f5299` (R11). `origin/main` continua em `892c4fb`, até o usuário pedir push de `main` e tags. Desde a R-0200, os commits não levam a linha `Co-Authored-By` (pedido do usuário).
- **Plano:** respostas do usuário, requisito multi-loja (R-0007), papéis revistos, preparação para clientes pagantes e lista de expansões (R-0008); empresa acima das lojas, assinatura com limites, edições, lote e validade, todas as expansões preparadas e arquitetura modular extensível (R-0009); quarta rodada de respostas, sem perguntas em aberto (R-0010); revisão final antes da F0, com fases detalhadas, trabalho com vários agentes, camadas, contadores, virada e custo (R-0011); descontos das vendas legadas mantidos na migração, confirmado pelo usuário (R-0012); auditoria de conformidade, decisões D-85 a D-87, perguntas Q-32 a Q-38, DoD-29 e fases de correção F11 a F15 (R-0183); Q-32 a Q-38 respondidas pelo usuário, todas pela recomendação: D-88 a D-94 (R-0184). Em aberto, com o usuário: a Q-39 (cor dos três botões principais), a Q-40 (quem lê o estoque de outra loja) e a Q-41 (textos dos Termos e da Política), no §2.5.
- **F0 (2026-12-09): concluída.** As 14 tarefas estão concluídas (R-0013 a R-0030). Ferramentas: `verify` no pre-commit e no CI, emulador por instância, semente de teste, `ops:*` com travas, `deploy:hml` e `deploy:prod` com trava, caracterização E2E (33 testes) e matriz de verificação. A homologação `crodiloja-hml` está publicada (commit `ba6d57f`), com a semente e as 4 contas da semente; a senha não é gravada (R-0030).
- **F1 (2026-12-09): concluída.** As 11 tarefas estão concluídas (R-0006, R-0031 a R-0039). Hotfixes A5, A7, A8, M1, M5, M8, M9 e M21, cada um com o teste de caracterização invertido (o M8 ganhou teste novo e o item DADOS-09), e cabeçalhos de cache. Release R1 publicada no Hosting (só o Hosting). Sobram com `[BUG]` ou `[DECIDIR]` só o M13 (F7-T09) e o M6 (F7-T01 e F7-T02). E2E: 35 testes; instabilidade ocasional nas esperas de 5 s do início, com o emulador lento (R-0035, R-0037, R-0038), sem falha em 105 execuções seguidas.
- **F2 (2026-12-09): concluída.** As 14 tarefas estão concluídas (R-0040 a R-0056). Domínio puro em `src/plataforma/{dominio,registros,acesso,assinatura,alertas}` e nos `dominio/` dos módulos catalogo, estoque, pagamentos, precificacao, promocoes e vendas, com 100% de cobertura de branches. Diferenciais contra cópias literais do código antigo (`tests/referencia/v1/`) e golden master local do `checkout@1` (`npm run test:golden`: 118 vendas da semente, 0 diferenças). As telas antigas calculam pelo domínio (F2-T10); diferenças explicadas: meio centavo (R-0042) e comissão e taxa sobre o total arredondado (R-0051). E2E: 35 testes. Bundle: 296,42 kB de 300 kB.
- **F3 (2026-12-10): concluída.** As 10 tarefas estão concluídas (R-0058 a R-0072). Fachada `firestoreService.js` sobre repositórios e casos de uso, sem o SDK do Firestore; Unidade de Trabalho, eventos de domínio, caminhos por empresa e loja (layout `raiz`), Auth atrás da porta `Autenticacao` e `appVersao` gravado. Testes: 610 de unidade, 39 E2E, 21 de integração e 7 de regras. Bundle: 328,25 kB de 329 kB (D-79). A homologação tem o `81cb25b`; a **R2 não foi publicada**: o usuário a adiou (D-80, R-0073), e ela sai junto com a próxima release.
- **F4 (2026-12-11): concluída.** As 8 tarefas estão concluídas, em subtarefas (R-0073 a R-0099). Shell em TypeScript (`src/app/`): stores da sessão, loja e seção na URL com `<Activity>` (M7), providers, `ErrorBoundary` por seção, `VersionGate`, `EmpresaLojaGate` (escolha da loja e "Sem acesso"), troca de conta no aparelho só sem envios pendentes, `t()` e catálogo pt-BR, marca, módulos que declaram coleções, eventos, ações, seções e slots (teste de extensão em `tests/extensao/`), `PermissaoGate` e `RecursoGate`, e carga sob demanda: o login baixa 119,7 kB com gzip (DoD-16: até 250 kB), e o `check:bundle` mede cada parte (`.size-limit.mjs`). Testes: 693 de unidade, 22 de integração, 50 E2E e 8 de regras. Itens novos do checklist: SHELL-28 a SHELL-32 (matriz: 210 itens). Nada publicado: a R2 continua adiada (D-80), e a homologação continua com o `81cb25b`.
- **F5 (2026-12-14): concluída.** As 8 tarefas estão concluídas, em subtarefas (R-0100 a R-0116; a T06 por um executor em worktree, R-0115). Kit de UI em `src/plataforma/ui/` (tokens, temas, modal, campos, abas, `MultiSelect`, `Lightbox`, `BottomSheet`), registro de abas (`AbaDef`, R-0113) e cada tela no `ui/` do módulo dono: PDV e Vendas (vendas), Produtos (catálogo e estoque), Preços (precificação, promoções e pagamentos) e Origens. Saíram `src/components/` e `src/services/` inteiros; as 5 listas de exceções de `scripts/qualidade/` estão vazias (DoD-13). Bugs corrigidos: M10, M12 e M16. Capturas "antes" e "depois" em `crodiloja-dados\capturas\` (`npm run test:visual`). Testes: 825 de unidade (141 arquivos), 52 E2E. Bundle: abertura 128,75 kB (limite 130), depois do login 198,68 (200), total 387,5 (389). Conferência contra a R1 com os dados reais e correções (F5-T09, R-0117). **R4 publicada em 2026-12-14** (R2 + R3 + R4, R-0118); a homologação também está no `8103bb8`. Falta a UAT (DoD-01).
- **F6 (2026-12-16): concluída.** Todas as tarefas T01 a T10 estão concluídas (R-0119 a R-0142). App v2 no layout `empresas` publicado (R5, `2ac6cf536f337db9`), 35 arquivos v1 removidos, decisões F6-T03 e `2a`–`2d` implementadas (R-0140), `firestore.rules` v2 (1.268 linhas) e 15 índices v2 (`READY`) publicados em `crodiloja-hml` e em produção (`crodiloja-599eb`), dados migrados em produção (`1.907` docs, `197` vendas conferidas sem diferença, auditorias pós-migração sem erros) e claim `plataformaAdmin` aplicada em `wItVVP…` (`eri…`).
- **F7 (2026-12-16): concluída e publicada (R6, R-0143 a R-0152, R-0165).** Tarefas T01, T02, T04–T10 concluídas (`F7-T03` absorvida na F6) no commit `0b80f69` e publicadas em produção no `41ef97b`: motor `checkout@2` com registro de etapas e cascata D-31 (`M6` e `M17` corrigidos), PDV e edição v2 sobre `Versoes` (`S-03`, `S-04`, `A9`, `M19`), cancelamento v2 ligado a `status`, histórico e KPIs exclusivamente pelo retrato gravado (`M11`, `D-13`, `D-29`, `D-30`), estoque v2 com transferências, histórico por produto e confirmação de zerar/transferir depósito (`A1`–`A3`), remoção do estoque absoluto na edição via slots declarativos (`A4`, `D-73`), "Sem categoria"/"Sem coleção" unificados com `M13` corrigido (`PROD-15`) e validações/acentos da lista "baixa".
- **F8 (2026-12-17): concluída e publicada (R7, R-0153 a R-0165; resta ativação do App Check no console).** Tarefas T01, T03–T13 concluídas (`F8-T02` absorvida na F6) no commit `41ef97b`, homologadas em `crodiloja-hml` (`b397300f1eee6c10`) e publicadas em produção (`61dff7cc9d6b6e1a`, R-0165): módulos `equipe`, `empresa` e `admin`; convites por link (`/convite/:empresaId/:conviteId`) e "Esqueci minha senha" (`SHELL-26`); interface por permissão (`acoesQualquer`, `usePodeOpcional`, `PermissaoGate`); inicializadores declarados pelos módulos (`estoque`, `pagamentos`) e criação de empresa/loja (app + `scripts/admin/empresa.ts`); exportação JSON/CSV com BOM e proteção contra fórmulas (E-28) e encerramento; planos versionados, situação/assinatura e `AcessoDaPlataforma` com motivo (D-71); `ErrosApp` determinístico e diagnóstico; `TermosGate` versionado em `Usuarios/{uid}.aceites`; cabeçalhos de segurança + CSP sem script inline (`public/tema-inicial.js`); App Check + runbook; `gitleaks` no pre-commit e no CI; `scripts/admin/plataforma.mjs` e exclusão definitiva da conta `fir…` em produção (`BjmRm6OV…`). Testes: 200 arquivos / 1.081 unidade (97,02% branches no domínio), 178 regras v2 (100% de 5.209 expressões), 31 integração, 61 E2E. Pendente: acompanhar 1–2 semanas de monitoramento do App Check no console de produção antes de ativar o *Enforce* (`F8-T04`, `docs/refatoracao/runbook-app-check.md`; chaves reCAPTCHA Enterprise configuradas e publicadas no R-0175/R-0176).
- **F9 (2026-12-17): concluída e publicada (R8, R-0166 a R-0174).** Tarefas T01 a T08 concluídas no commit `3074f3a`, homologadas em `crodiloja-hml` (`f2cae250edf73a17`) e publicadas em produção (`4129d50b9bbf3ecf`, R-0174): sincronização incremental de catálogo/configurações (`sincronizacaoIncremental.ts`); histórico paginado por cursor (`consultaVendasV2.ts`), KPIs via `Resumos` (`relatorios`, E-14, slot `vendas.historico.kpis`, D-73) e remoção do listener irrestrito de `Vendas`; ranking do PDV por `Resumos.porCategoria` com cache diário; PWA offline (`manifest.webmanifest`, Workbox `dist/sw.js`, `@fontsource/inter`, `theme-color` dinâmico, CSP `worker-src`/`manifest-src`); experiência offline (selos, pendentes, recusa em `ErrosApp` + restauração e desvio de relógio > 5 min); render (`ListaVirtualizada` ≥ 300 itens, fallback JPEG Safari, `React.memo`, `useContagensDasColecoes`); WCAG 2.2 AA (zoom liberado, `touch-action: manipulation`, `:focus-visible`, contraste AA claro/escuro, `axe-core` em CI e E2E); e `npm run ops:cota` (DoD-17: `24,6%` leituras e `11,5%` escritas na projeção §10). Verificações: `verify` (`213` arquivos / `1.141` testes / `97,13%` branches / abertura `135,6 kB` gzip), `test:rules` (`178` / `100,0%`), `test:integracao` (`31`), `test:e2e` (`65` aprovados), Lighthouse Mobile (`97`/`100`/`100`) e `check:segredos` (`0` vazamentos).
- **F10 (2026-12-18): concluída e publicada em produção (R-0177 a R-0182; `v2.0.0`).** Concluídas T01 (`M015` arquivo somente leitura da raiz v1 publicada em `firestore.rules` e `M015` aplicada/verificada em `crodiloja-hml` e `crodiloja-599eb`), T02 (100% `src/` em TypeScript strict com `allowJs: false`, remoção dos 7 `mapperV1.ts` e `plataforma/infra/v1.ts` e `knip` com `0` código morto), T03 (`npm run audit:tudo`, backup `2026-12-18-f10-auditoria-final` auditado com `0` erros, `MAPA.md` 100% final e `05-relatorio-final.md`), T04 (`README.md` v2 e 7 runbooks em `docs/runbooks/`), T07 (`06-revisao-seguranca.md`, `npm audit fix` zerando vulnerabilidades de produção, gitleaks `151` commits / `0` vazamentos, cabeçalhos e Auth conferidos) e T06 (deploy Hosting `83bc6f2d60ebfa03` + ruleset `6bc268d9-bf33-46d9-845d-a9901bedb313`, backup final `2026-12-18-final-v2-0-0`, merge local em `main` e tags `prod-20261218-2` / `v2.0.0`). Verificações: `audit:tudo` (`9/9`), `verify` (`206` arquivos / `1.125` testes / `97,13%` branches / abertura `138,69 kB` gzip), `knip` (`0`), `test:rules` (`187` / `100,0%` de `5.218` expressões), `test:integracao` (`31`), `test:migracoes` (`12`), `test:e2e` (`65/65`), `ops:cota` (`24,6%` leituras / `11,5%` escritas / `0,3%` armazenamento). Roteiro UAT em `docs/refatoracao/07-roteiro-uat-final.md` (F10-T05). App Check *Enforce* (`F8-T04` / DoD-08) mantido para depois por decisão explícita do usuário.
- **F11 a F15 (2026-12-21): planejadas (R-0183, D-85).** A auditoria de conformidade (`docs/refatoracao/08-auditoria-de-conformidade.md`) mostrou que a refatoração não foi concluída por completo: 47 achados (`AF-01` a `AF-47`), entre partes não feitas de tarefas dadas como concluídas, defeitos com efeito em produção e erros nos documentos. As fases de correção "relâmpago" os corrigem: F11 (dados e vendas, R9 `v2.0.1`), F12 (regras, acesso e sessão, R10 `v2.0.2`), F13 (fim do formato de tela v1, R11 `v2.0.3`; D-99), F14 (plataforma) e F15 (testes, operação, documentos e fechamento, R12 `v2.1.0`). A refatoração só termina com a DoD-29.
- **F11 (2026-12-22): concluída e publicada (R9 `v2.0.1`, R-0185 a R-0201).** As 10 tarefas estão concluídas e fecham, cada uma com teste, os achados AF-01 a AF-11, AF-13 e AF-38: restaurar e recriar excluídos (D-87), teto de estoque 15 medido no emulador (D-88), vendas pendentes com valor, edição de venda corrigida, sincronização incremental pelo cache, um só "sem regra" com o recálculo dos resumos, foto concorrente, criação de empresa e loja retomável, exclusão de depósito retomável (D-95, D-96), recarga só quando necessária e a versão da release no app (D-86). Verificações no `dbec3a5`: `verify` (`215` arquivos / `1.189` testes), `test:rules` (`194` / `100,0%` de `5.245` expressões), `test:integracao` (`43`), `test:e2e` (`70`), `knip` (`0`) e gitleaks (`170` commits, `0` vazamentos). Homologação no mesmo commit (Hosting `01733fab8e4fe726`, ruleset `ea105a67-…`), com fumaça, recálculo e versão mínima.
- **F12 (2026-12-22): concluída e publicada (R10 `v2.0.2`, R-0202 a R-0212).** As 8 tarefas estão concluídas e fecham, cada uma com teste, os achados AF-12 e AF-14 a AF-24: auditoria e estoque conferidos no lote (T02), situação das lojas com reativação só pelo admin (T01, D-89), um titular só com as invariantes no caso de uso (T03, D-93), tenancy e dependência nas regras (T07, D-94), só leitura em todas as telas e sessão que acompanha o membro (T04), entrada na loja com o acesso do admin registrado e `Usuarios/{uid}` num repositório só (T06, D-71) e convite só para conta existente (T05, D-90). Itens novos do checklist: SHELL-33 a SHELL-39 (matriz: 217 itens). Verificações no `47fda34`: `verify` (`217` arquivos / `1.227` testes / `97,14%` branches / abertura `139,13 kB` gzip), `test:rules` (`239` / `100,0%` de `5.922` expressões), `test:integracao` (`53`), `test:e2e` (`76`), `knip` (`0`) e gitleaks (`180` commits, `0` vazamentos); CI verde. Homologação no mesmo commit (Hosting `d428b378d2244412`, ruleset `778411c9-…`), com fumaça e versão mínima.
- **F13 (2026-12-24): concluída; publicada em 2026-12-28 (R11 `v2.0.3`, R-0213 a R-0222; D-99).** As 7 tarefas estão concluídas e fecham o AF-25, o AF-27 e o AF-34, e as partes do AF-32 e do AF-33 que eram da fase (D-97, D-98): a sessão sobre as entidades, com um listener por coleção (T01); o catálogo em centavos (T02); o estoque sem o sentinela `'all'` (T03); preços, promoções, formas e origens sem o `['todas']`, com o `escopo.lojaIds` mantido na edição da promoção (T04, AF-32); o PDV sobre as entidades, com o id da venda no rascunho do carrinho e sem venda duplicada no reenvio (T05, AF-27, PDVVEN-36); o histórico e a edição sobre a venda v2 (T06); e a remoção final do formato de tela v1 e do código morto, com o código v1 das migrações, do golden master e dos diferenciais em `scripts/migrations/lib/v1/` e o `knip` 0 sem a máscara do `publico/` (T07, DoD-04, DoD-14). A T06 e a T07 foram feitas por executores em worktree e integradas com squash (§9). Item novo do checklist: PDVVEN-36 (matriz: 218 itens). O `test:visual` compara com a base `crodiloja-dados\capturas\f13-base` (D-98): o "PDV › descontos" falha também na base e fica para a F15-T03, e a captura `precos-promocao-tablet` é instável também na base (R-0219). Verificações no commit da R-0219: `verify` (`233` arquivos / `1.253` testes / `97,83%` branches / abertura `139,27 kB` gzip), `knip` (`0`, sem máscara), `test:integracao` (`54`), `test:migracoes` (`12`), `test:golden` (`118` vendas, `0` diferenças), `test:e2e` (`76`) e `test:visual` (só as falhas conhecidas). Release R11 (F13-T08, R-0220 a R-0222): portões no `02f5299` (`verify` `1.253`, `test:rules` `239` / `100,0%`, `test:integracao` `54`, `test:e2e` `76`, `knip` `0`, gitleaks `191` commits / `0`), homologação (Hosting `586b3fed00f4cb04`) e produção (Hosting `a279509cd8946cd4`; só o Hosting: regras, índices e `versaoMinimaApp` sem mudança), com fumaça nas duas e o backup `2026-12-28-pos-r11` auditado.
- **F14 (2026-12-29): concluída e homologada (R-0223 a R-0251; D-100 a D-105).** As 7 tarefas estão concluídas e fecham, cada uma com teste, os achados AF-26, AF-28 a AF-33 e AF-48 a AF-53: a leitura conferida pelo esquema e pela `schemaVersao` antes dos mappers, com a empresa num formato desconhecido barrada (T01, SHELL-40); os pontos de extensão montados no `app/`, sem loja inventada, com os registros, os gates, os provedores e o módulo de exemplo passando pela montagem do app (T02, DoD-27); o "N de M" do plano nos cadastros, com o limite conferido no servidor (T03, D-102, SHELL-41); o custo de leituras medido no emulador, com o estoque sob demanda, o lucro sob pedido (até 92 dias) e o histórico nos últimos 31 dias (T04, D-105; DoD-17: cerca de 38% das leituras e 10% das escritas no pico); a leitura que falha com o motivo (T05); as expansões preparadas (o status que diz se a venda edita, o estoque mínimo, o importador, a cor da loja e o `disponivelEm`; T06, D-101, D-103); e as regras de negócio fora da `infra`, com a venda lendo os outros módulos por portas, os casos de uso do catálogo, da precificação, das promoções e dos pagamentos, e o documento `Empresas` lido num lugar só (T07, D-104). Itens novos do checklist: SHELL-40 e SHELL-41 (matriz: 221 itens). Verificações no `76ddbb6`: `verify` (`259` arquivos / `1.404` testes / `97,87%` branches / abertura `140,24 kB` gzip), `test:rules` (`246` / `100,0%` de `5.983` expressões), `test:integracao` (`58`), `test:migracoes` (`12`, na R-0248), `test:e2e` (`84`), `knip` (`0`) e gitleaks (`221` commits, `0` vazamentos). Homologação no mesmo commit (Hosting `0b31fcae296668b3`, ruleset `200c5e34-…`), com fumaça. A produção não mudou: a F14 sai na R12 `v2.1.0`, junto com a F15 (D-99).
- **F15 (2026-12-31): T01 a T05 concluídas; T06 em andamento, com a R12 `v2.1.0` na homologação (R-0252 a R-0272; D-106 a D-109).** Os 80 achados da auditoria têm tarefa, entrada e teste ou decisão (`08-auditoria-de-conformidade.md` §7): a suíte de contrato das portas e os fluxos recusados pelo servidor (T01); o backup incremental e por empresa, a exportação completa, o `admin:empresa` e a semente de duas lojas (T02); as janelas, as abas e os campos no kit, com o axe e o teclado em cada tela (T03, SHELL-43); os documentos conferidos contra o código (T04, D-92); e a auditoria final, com 20 achados novos corrigidos, entre eles a edição de venda pelo retrato, a consulta sem rede que falha com o motivo, a atualização do app instalado, o `ops:versao-minima` e a restauração completa ensaiada (T05). Dos 29 DoD, 24 estão cumpridos; DoD-01, 08, 20, 24 e 25 dependem do usuário (`05-relatorio-final.md`). Verificações no `d43bddf`: `verify` (`276` arquivos / `1.570` testes / `97,95%` branches / abertura `141,57 kB` gzip), `test:rules` (`279` / `100%` de `6.001` expressões), `test:integracao` (`118`), `test:e2e` (`116`), `knip` (`0`) e gitleaks (`242` commits, `0` vazamentos). A `v2.0.3` também passa inteira contra as regras novas (R-0271). Homologação no mesmo commit (Hosting `4a1add5db4b089d0`, ruleset `0ea0a36a-…`, 12 índices `READY`), com fumaça. A produção não mudou.
- **Próximos passos:**
  - **UAT do usuário nos tablets**, na homologação, com o roteiro `docs/refatoracao/07-roteiro-uat-final.md` (F15-T06, DoD-01 e DoD-24). Cada falha vira uma tarefa, e a release espera.
  - Com a UAT aprovada, a R12 `v2.1.0` na produção, com o pedido do §6: backup completo, o índice novo de `MovimentosEstoque` sozinho, o Hosting e as regras depois de ele estar `READY`, e a `main` e a tag `v2.1.0` locais. A `versaoMinimaApp` fica em `2.0.2` (AF-64).
  - Respostas do usuário à Q-39, à Q-40 e à Q-41 (plano §2.5).
  - Push da `refactor/arquitetura` com os commits da F14 e da F15, quando o usuário pedir, como nas releases anteriores (D-40).
  - Push de `main` e das tags locais (`v2.0.3` e anteriores) e a visibilidade do repositório: só com pedido do usuário (D-40, `docs/refatoracao/06-revisao-seguranca.md`).
  - Acompanhar no console do Firebase App Check (`crodiloja-hml` e `crodiloja-599eb`) as requisições verificadas durante 1–2 semanas antes de ligar o *Enforce* (`F8-T04`, `docs/refatoracao/runbook-app-check.md`).
  - Restringir a chave da API web do Firebase aos domínios do app no Google Cloud Console (homologação e produção).
  - Sugestões fora do escopo:
    - corrigir o endpoint `/admin/v2/.../config` de `politica-senha` em `scripts/admin/plataforma.mjs`;
    - planejar upgrade futuro de `firebase-tools` para `16.x`;
    - da F12, nenhuma construída (AGENTS §2.12):
      - ferramenta do admin para reativar uma loja encerrada (R-0203, D-89);
      - ferramenta do admin para transferir a titularidade (R-0204, D-93);
      - operação `criar-conta` no `admin:plataforma`, com o e-mail já verificado, que permitiria o `email_verified` no aceite do convite (R-0208, D-90);
      - guardar no aparelho, por um tempo, o registro de acesso do admin, que hoje pede o motivo a cada abertura do app. Seria uma decisão nova (R-0207).
    - da F14, nenhuma construída (AGENTS §2.12):
      - o `observarAlertas` não reavalia quando só o recurso do plano muda, e assina também os saldos sob demanda (R-0244);
      - os casos E2E "editar: adicionar produto e observação" (esperar a linha do produto) e PDVVEN-22 (`test.setTimeout` coerente com a espera de 60 s) só mudam com tarefa própria (§9);
      - sem rede e fora do cache, o `lerFoto` mostra "sem foto" em vez da falha (R-0242);
      - sem rede, os indicadores do histórico aparecem depois de 2 s, a espera do retrato (R-0238).
    - da F15, nenhuma construída (AGENTS §2.12):
      - avisar quem salva o produto com uma quantidade digitada e não aplicada (R-0257);
      - dizer "convite cancelado", e não "sem acesso", quando o convite é cancelado com a página aberta (R-0253).
- **Urgências:** nenhuma. O incidente de segurança foi contido (R-0006).

---

## 9. Trabalho com vários agentes (D-77)

Vale quando mais de um agente trabalha ao mesmo tempo. Com um agente só, ele mesmo é o coordenador.

**Coordenador**
- Trabalha na pasta principal do repositório, onde vale a credencial do firebase-tools.
- É o único que:
  - integra o trabalho dos executores na `refactor/arquitetura`;
  - numera as entradas do REGISTRO e mexe no índice dele e no §8 deste arquivo;
  - instala dependências;
  - acessa a homologação e a produção.
- Distribui as tarefas pela ficha (plano §0.2), que diz os arquivos de cada uma.

**Executores**
- Cada um trabalha num `git worktree` fora do OneDrive (`C:\Users\erick\crodiloja-wt\<tarefa>`), na branch local `agente/<tarefa>`, que não vai para o `origin`.
- Usam só o emulador, com projeto e portas próprios:
  - `CRODILOJA_EMU_PROJETO=demo-<tarefa>` e `CRODILOJA_EMU_INSTANCIA` com o número de 1 a 9 que o coordenador indicar (a 0 fica com ele);
  - as mesmas variáveis no `npm run emu`, no `npm run dev` e no `npm run emu:parar`. Se a porta 5173 estiver ocupada, o Vite usa a próxima livre e mostra o endereço;
  - a semente vem pelo caminho absoluto (`C:\Users\erick\crodiloja-dados\`).
- Mexem só nos arquivos da sua ficha. Os arquivos compartilhados (`package.json`, `plataforma/ui`, `tokens.css`, `app/router.tsx`, `app/modulos.ts`, `app/composicao.ts` e `firestore.rules`) ficam com a tarefa de base ou com o coordenador.
- Os testes de caracterização só ganham casos novos: nenhum caso existente é alterado ou apagado.
- Escrevem a entrada do registro em `docs/refatoracao/pendentes/<tarefa>.md`, com o número `R-????`.

**Integração**
- O coordenador integra na ordem das dependências (plano §7.0), com squash, e roda `verify` e E2E depois de cada integração. Os outros executores fazem rebase.
- No mesmo commit, ele numera a entrada, a move para o REGISTRO e apaga o arquivo pendente. O `check:registro` aceita `R-????` só nas branches `agente/*`.
- Um arquivo grande é cortado por um agente só, antes do trabalho em paralelo (plano §7.0).
- Num conflito numa linha de base de `scripts/qualidade/`, o coordenador fica com qualquer um dos lados e roda o `-- --atualizar` de novo. Ele recusa qualquer número acima da linha de base.

**O que cada executor lê antes de começar**
- Sempre:
  - este arquivo;
  - plano §0, §1 e §7.0, e a ficha da tarefa;
  - plano §4.3 e o que é proibido no §4.8;
  - os IDs citados na ficha, com as linhas do MAPA e da matriz;
  - as 3 últimas entradas do REGISTRO.
- Conforme o tipo de tarefa:
  - domínio: plano §5.6 e §5.7;
  - dados: plano §5.1 a §5.4 e §6;
  - interface: plano §4.4, §4.7 e §4.8 (slots) e o diagnóstico §9 da tela;
  - regras: plano §5.5;
  - produção: §2 e §6 deste arquivo. Só o coordenador executa.
