# Auditoria de conformidade da refatoração

**Data:** 2026-12-21
**Base:** commit `515c233` (branch `refactor/arquitetura`; produção em `v2.0.0`, R-0182)
**Registro:** R-0183
**Fases que corrigem:** F11 a F15 do plano (§7, D-85)

**Documentos relacionados**

| Documento | Papel nesta auditoria |
|---|---|
| [02-plano.md](02-plano.md) | Referência do que devia ser feito. As fases F11 a F15 corrigem os achados daqui |
| [REGISTRO.md](REGISTRO.md) | Referência do que foi declarado como feito |
| [05-relatorio-final.md](05-relatorio-final.md) | Evidência dos DoD. A versão de 2026-12-18 é contestada aqui (AF-41); a de hoje foi refeita na F15-T05.i |
| [04-matriz-verificacao.md](04-matriz-verificacao.md) | Ligação do checklist aos testes. Os erros apontados aqui (AF-45) foram corrigidos na F15-T04 |

---

## 1. Como esta auditoria foi feita

- **Duas análises independentes** confrontaram o plano e o REGISTRO com o código. Depois, uma **auditoria cruzada** conferiu cada ponto das duas no código, nas regras e nos documentos.
- Ficou só o que o código confirma. Os pontos descartados estão no §5, para não serem levantados de novo.
- **Verificações rodadas no commit-base**, todas verdes:
  - `npm run typecheck`;
  - `check:dependencias` (722 módulos, 0 violações);
  - `check:caminhos`, `check:tamanho`, `check:estilos` e `lint:base`;
  - `knip` (veja AF-34: o `knip.json` esconde parte do código morto);
  - `npm run rules:gerar -- --conferir`.
- **Limite.** O comportamento da sincronização sem rede (AF-06) foi deduzido do funcionamento do Firestore, sem execução. A F11-T05 começa por um teste que o reproduz.
- **Nada foi alterado** no código, nos dados ou na produção durante a auditoria.

## 2. Veredito

> **Situação em 2026-12-31 (R-0270):** as fases F11 a F15 corrigiram os achados. O fechamento de cada um está no §7. O texto abaixo é o veredito de 2026-12-21.

**A refatoração não foi concluída por completo.** A estrutura do plano existe, e passam os tipos, as camadas, o lint e a conferência do gerador de regras. Mas:
- algumas tarefas marcadas como concluídas deixaram partes sem fazer, e nenhuma entrada do REGISTRO diz isso (§3.3);
- há defeitos com efeito real em produção (§3.1 e §3.2).

Os mais graves:
- uma regra de preço ou uma foto excluída não pode ser recriada (AF-01);
- o titular consegue mudar a situação das lojas à vontade, contornando o limite de lojas e o encerramento (AF-14);
- o valor das vendas pendentes aparece como zero (AF-03);
- a edição de uma venda antiga apaga os ajustes de desconto (AF-04);
- o que se cria ou edita sem rede não aparece no catálogo até o servidor confirmar (AF-06);
- para quem vê custo, os indicadores do histórico leem todas as vendas do período (AF-30).

## 3. Achados

Cada achado `AF-xx` traz quatro campos:
- **Onde:** o arquivo e a função ou o trecho;
- **Contraria:** a parte do plano, a decisão ou a entrada do REGISTRO;
- **Efeito:** o que acontece na prática;
- **Tarefa:** a tarefa que corrige.

Um achado só fecha quando essa tarefa é concluída com um teste que falhava antes, ou quando uma decisão registrada (`D-xx`) o aceita com o motivo (DoD-29).

### 3.1 Correção e integridade de dados

**AF-01 · Exclusão lógica sem volta.**
- **Onde:**
  - `edicao(d, a)` em `scripts/rules/comuns.rules` (em `firestore.rules:160-167`) exige `a.excluido == false`, e assim nenhuma gravação passa num documento excluído;
  - regra de preço: `criar` grava com o id da origem (`{ id: origemId }`, em `src/modulos/precificacao/infra/repositoriosV2.ts:104-106`). Depois da exclusão, a origem volta a aparecer "sem regra", e criar a regra de novo vira uma atualização de documento excluído, que as regras negam;
  - foto: reanexar uma foto removida chama `fotos.editar` com `excluido: false` (`src/modulos/catalogo/infra/repositoriosV2.ts:230-238`), e isso também é negado;
  - `restaurar` existe nos repositórios, mas as regras sempre o negam.
- **Contraria:** plano §4.6, passo 4 ("restaurar consome de novo"); AGENTS §2.10 (exclusão lógica no lugar da definitiva).
- **Efeito:** dois fluxos normais da tela falham em produção.
- **Tarefa:** F11-T01 (D-87).

**AF-02 · Teto de entradas de estoque por lote ignorado.**
- **Onde:** `TETO_DO_ESTOQUE_DELTA` (10, em `src/plataforma/infra/esquemas/plataforma.ts`) só é respeitado na reposição e na transferência (`estoqueV2.ts`, `transferenciaV2.ts`). `registrarVendaV2` e `operarNaVenda` (edição e cancelamento), em `src/modulos/vendas/aplicacao/vendasV2.ts`, não o conferem.
- **Contraria:** §4.6 e §5.5; pendência aberta no R-0135 e não fechada.
- **Efeito:** uma venda com mais de 10 pares produto × depósito é recusada pelo servidor depois de gravada no aparelho.
- **Tarefa:** F11-T02 (Q-32, respondida pela D-88).

**AF-03 · Vendas pendentes.**
- **Onde:** `src/modulos/vendas/ui/pdv/useFinalizarVenda.ts`:
  - na linha 48, lê `venda['total']`, mas o objeto vem de `vendaDoPdvV2`, que só tem `totalCentavos`;
  - nas linhas 55-64, a lista de pendentes só existe na memória.
- **Contraria:** §4.6, passo 7 do registro de venda (a recusa do servidor vira alerta, rascunho guardado e `ErrosApp`); F9-T05 (R-0170); DoD-18.
- **Efeito:**
  - o valor de cada venda pendente aparece como zero;
  - depois de recarregar a página, as pendentes não se resolvem nem aparecem;
  - não há E2E da recusa pelo servidor.
- **Tarefa:** F11-T03.

**AF-04 · A edição de uma venda antiga apaga os ajustes.**
- **Onde:** `calcularModoLegado`, em `src/modulos/vendas/dominio/edicao/edicaoV2Legado.ts`:
  - o hook nunca passa `ajustesOriginais`, e a linha 317 grava `ajustes: []` com `descontoCentavos > 0`;
  - nas linhas 282-288, o desconto original não é limitado ao subtotal.
- **Contraria:** F7-T04 (§5.7, D-15, D-75).
- **Efeito:** o detalhe do desconto se perde; ao remover itens, `subtotal − desconto = total` deixa de fechar.
- **Tarefa:** F11-T04.

**AF-05 · Outros defeitos da edição.**
- **Onde:** `src/modulos/vendas/ui/historico/editar/useEditarVenda.ts`, salvo indicação:
  - nas vendas `checkout@2` sem desconto manual, o campo de desconto abre com o desconto total (linhas 89-91);
  - `carregarContexto` e `escolherOrigem` (linhas 111-125 e 173-185) não tratam erro e não travam o botão Salvar;
  - `itemEditavelNovo` é chamado sem os nomes de categoria e coleção (linha 204);
  - a observação é cortada em 1.000 caracteres (`src/modulos/vendas/infra/edicaoParaVendaV2.ts:85`), mas o esquema aceita 2.000;
  - trocar a origem mantém o `contextoPreco` antigo, tanto no salvar quanto em `edicaoParaVendaV2.ts:77-102`;
  - a prévia de estoque usa `diferencaDaEdicaoV1` (linha 168), mas a gravação usa a conta v2.
- **Contraria:** F7-T04; VENEDI-09 (a matriz o dá como coberto).
- **Efeito:**
  - preço e desconto gravados com o contexto errado;
  - itens novos sem nomes;
  - texto cortado;
  - prévia de estoque diferente do que é gravado.
- **Tarefa:** F11-T04.

**AF-06 · A sincronização incremental perde gravações do próprio aparelho.**
- **Onde:** `src/plataforma/infra/sync/sincronizacaoIncremental.ts:89-116`:
  - o listener de mudanças filtra `atualizadoEm > desde`. Um documento gravado localmente tem o horário do servidor ainda pendente, e não casa com o filtro no cache;
  - o `mapa` só recebe acréscimos: nada sai quando é excluído;
  - o `count()` é comparado antes de as mudanças chegarem;
  - os erros caem num `.catch` silencioso.
- **Contraria:** §4.6 (sincronização incremental); F9-T01 (R-0166); D-20.
- **Efeito:**
  - o que se cria, edita ou exclui sem rede só aparece quando o servidor confirma, e um item editado continua com a versão antiga;
  - um documento novo vindo de outro aparelho faz a coleção inteira ser relida.
- **Tarefa:** F11-T05.

**AF-07 · O indicador "sem regra" muda conforme o caminho do cálculo.**
- **Onde:**
  - os resumos somam o preço de tabela bruto (`src/modulos/relatorios/dominio/resumoDoDia.ts:122-123`);
  - o cálculo local usa `total + Σ(tabela − praticado)`, ou seja, já desconta o desconto (`diferencaGravadaDaVenda`, em `src/modulos/vendas/dominio/historicoV2.ts`).
- **Contraria:** D-68 e F9-T02 (os resumos devem dar o mesmo número que o cálculo).
- **Efeito:** o número exibido muda conforme o filtro cai num caminho ou no outro.
- **Tarefa:** F11-T06.

**AF-08 · Excluir um depósito não é atômico.**
- **Onde:**
  - `src/modulos/estoque/ui/depositos/useDepositos.ts:119` desliga as origens;
  - depois, `excluir` (`src/modulos/estoque/infra/repositoriosV2.ts:207-223`) transfere ou zera o estoque em lotes próprios;
  - só então exclui o depósito.
- **Contraria:** §4.4, Unit of Work ("cada operação é um lote ou uma transação atômica"); F7-T07.
- **Efeito:**
  - uma falha no meio deixa o estado parcial;
  - zerar e excluir o depósito padrão grava `depositoPadraoId: null`.
- **Tarefa:** F11-T07.

**AF-09 · Criar empresa ou loja grava em vários lotes, com duas implementações.**
- **Onde:**
  - `src/modulos/empresa/infra/criadorDeEmpresaV2.ts` grava em 4 lotes seguidos (linhas 70, 166, 196 e 208);
  - `criarLoja` grava em 2;
  - o app e `scripts/admin/empresa.ts` têm implementações separadas.
- **Contraria:** E-17 e F8-T09 (uma criação de empresa só); §4.4, Unit of Work.
- **Efeito:** uma falha no meio deixa uma empresa ou loja pela metade.
- **Tarefa:** F11-T07.

**AF-10 · Uma edição concorrente pode trocar a foto pela miniatura antiga.**
- **Onde:** a troca de foto é detectada comparando a miniatura do formulário com a do cache (`src/modulos/catalogo/infra/repositoriosV2.ts:196-197`).
- **Contraria:** §4.4, Optimistic Concurrency (campo `versao`).
- **Efeito:** se outro aparelho trocar a foto enquanto o formulário está aberto, salvar grava a miniatura antiga como foto.
- **Tarefa:** F11-T07.

**AF-11 · A página pode recarregar sozinha no meio do uso.**
- **Onde:** `precarregarTelas` (`src/app/layout/AppShell.tsx:93`) usa `comRecarga` (`src/app/recarga.ts:25-35`).
- **Contraria:** §4.6 e D-20 (o PDV funciona sem rede): uma falha de rede em segundo plano não deveria interromper a venda.
- **Efeito:** uma falha passageira ao baixar uma tela em segundo plano recarrega a página, uma vez por versão, mesmo no meio de uma venda.
- **Tarefa:** F11-T08.

**AF-12 · Duas gravações disputam `Usuarios/{uid}` no primeiro acesso.**
- **Onde:**
  - `entrarNaLoja` (`src/app/composicao.ts`) dispara `salvarUltimoContexto` sem esperar;
  - o `TermosGate` chama `salvarAceites` logo depois;
  - as duas leem e regravam com `versao + 1`, fora da `UnidadeDeTrabalho`, e as regras exigem exatamente +1;
  - `ultimoContexto` só é gravado, nunca lido;
  - o documento é montado em três lugares.
- **Contraria:** §4.6, passo 3 da entrada (a escolha da loja "lembra a última", `Usuarios/{uid}.ultimoContexto`); §4.4, Unit of Work.
- **Efeito:** uma das gravações é recusada. A última loja escolhida não é lembrada pela conta.
- **Tarefa:** F12-T06.

**AF-13 · A versão do app é sempre `0.0.0`.**
- **Onde:**
  - o `package.json` não acompanha as releases;
  - `scripts/migrations/migracoes/m001m002.ts:47-54` só preserva o `versaoMinimaApp` que já existia.
- **Contraria:** D-44, F4-T03.d (VersionGate) e AGENTS §7, passo 1 (versão do app → commit).
- **Efeito:**
  - o `VersionGate` não tem efeito;
  - a versão gravada nas vendas e na auditoria não identifica o commit.
- **Tarefa:** F11-T09 (D-86).

### 3.2 Regras de segurança e acesso

**AF-14 · O titular pode mudar livremente a situação das lojas.**
- **Onde:**
  - `titularMudaEmpresa` (`src/plataforma/regras.rules:51-53`) limita quais campos mudam, mas não os valores de `situacaoLojas`;
  - `lojaGravavel` (`firestore.rules:135`) lê só essa cópia.
- **Contraria:** DoD-28 (limite de lojas) e F8-T10 (encerramento).
- **Efeito:** chamando a API direto, o titular reativa uma loja encerrada ou marca como ativo um id sem documento de Loja, sem gastar o limite.
- **Tarefa:** F12-T01 (Q-33, respondida pela D-89).

**AF-15 · Auditoria e estoque sem conferência da entidade.**
- **Onde:**
  - `temConferenciaDaAuditoria` só confere `Membro`, `Convite` e `Venda` (`src/plataforma/regras.rules:233`; `firestore.rules:313`);
  - `estoqueMovido` aceita uma operação de qualquer entidade (`src/modulos/estoque/regras.rules:41-48`);
  - `Versoes` exige `existsAfter` só em `Planos`, não nas entidades da empresa.
- **Contraria:** §5.5 e D-74 (cada lote confere a própria operação).
- **Efeito:** quem pode ajustar estoque consegue mudar o saldo sem criar `MovimentosEstoque`, e o histórico do produto fica sem o registro. O `audit:invariantes` só acusaria depois.
- **Tarefa:** F12-T02.

**AF-16 · A equipe aceita mais de um titular, e as invariantes só valem na tela.**
- **Onde:** as invariantes são conferidas só em `src/modulos/equipe/ui/TelaDeEquipe.tsx:85`, e não no caso de uso.
- **Contraria:** §5.3, item 6 ("exatamente um titular ativo"); o R-0159 diz que valem no caso de uso.
- **Efeito:** a interface deixa marcar um segundo titular, e um caminho de gravação que não passe pela tela não confere as invariantes.
- **Tarefa:** F12-T03 (Q-37, respondida pela D-93).

**AF-17 · O modo "só leitura" vale só em parte da interface.**
- **Onde:** PDV, edição, cancelamento, Preços, Promoções e Formas não consultam a situação da empresa ou da loja.
- **Contraria:** F6-T02.b2 e F8-T12 (empresa suspensa ou loja encerrada: só leitura).
- **Efeito:** as ações aparecem e falham no servidor com erro genérico, sem a explicação que as outras telas dão.
- **Tarefa:** F12-T04.

**AF-18 · A sessão não acompanha mudanças no membro.**
- **Onde:** `atualizarAtor` (`src/plataforma/ui/sessao/store.ts:51`) não tem chamador, e nada escuta o documento do membro.
- **Contraria:** D-47 e D-57 (permissões vêm do membro).
- **Efeito:** trocar o papel ou desativar alguém não muda a sessão já aberta: a interface mostra o que as regras já negam.
- **Tarefa:** F12-T04.

**AF-19 · Convite.**
- **Onde:**
  - `src/modulos/equipe/ui/TelaDeConvite.tsx:72` sai da conta sem esperar os envios pendentes, fora do `prepararConta`;
  - com o cadastro público desligado, a criação de conta nova pelo convite falha;
  - `aceiteDeConviteDoMembro` não confere `email_verified`.
- **Contraria:**
  - F4-T06 e RSK-20 (trocar de conta só sem envios pendentes);
  - F8-T11 (contas e convites).
  - Sobre o `email_verified`: o risco é latente e só existe se o cadastro for religado, como prevê a F8-T11.
- **Efeito:**
  - vendas feitas sem rede podem ir embora com o cache;
  - uma pessoa sem conta não consegue entrar pelo convite.
- **Tarefa:** F12-T05 (Q-34, respondida pela D-90).

**AF-20 · O admin entra numa empresa sem registro pela URL ou pela última loja lembrada.**
- **Onde:** só `confirmarAcesso` (`src/modulos/admin/ui/TelaDeAdmin.tsx:101-120`) grava o `AcessoDaPlataforma`.
- **Contraria:** D-71 (todo acesso da plataforma a uma empresa fica registrado, com motivo).
- **Efeito:** há acessos a dados de cliente sem trilha.
- **Tarefa:** F12-T06.

**AF-21 · Uma falha ao abrir a loja vira tela genérica, ou passa despercebida.**
- **Onde:**
  - `src/app/gates/EmpresaLojaGate.tsx:89` descarta `r.erro` e oferece só "tentar de novo" e "sair";
  - `entrarNaLoja` (`src/app/composicao.ts:337`) segue em frente quando a leitura da empresa falha.
- **Contraria:** §4.6, passo 4 da entrada (o `EmpresaLojaGate` mostra "sem acesso", "empresa suspensa" ou "recurso fora do plano"); §4.4, erros como valores.
- **Efeito:**
  - a pessoa não sabe o que houve;
  - a interface entra sem limites e sem só leitura (as regras continuam barrando no servidor).
- **Tarefa:** F12-T06.

**AF-22 · Chave do aparelho sem conta, empresa e loja.**
- **Onde:** `crodiloja_erros_enviados` (`src/plataforma/infra/errosApp/repositorio.ts:19`).
- **Contraria:** AGENTS §2.13.
- **Efeito:** num aparelho com mais de uma conta ou loja, o controle dos erros já enviados é compartilhado entre elas.
- **Tarefa:** F12-T07.

**AF-23 · Dependência invertida nas regras.**
- **Onde:** `src/modulos/origens/regras.rules:5` usa a ação `edicao.editar`, que é declarada em `vendas`.
- **Contraria:** D-72 e D-73 (`origens` não depende de `vendas`).
- **Efeito:** mudar as ações de `vendas` quebra as regras de `origens` sem aviso do dependency-cruiser.
- **Tarefa:** F12-T07.

**AF-24 · O gerente de uma loja lê toda a equipe da empresa.**
- **Onde:** `leitorDaEquipe`, nas regras de `equipe`.
- **Contraria:** AGENTS §2.13 ("cada membro só acessa as lojas em que tem papel"). A escolha não está registrada.
- **Efeito:** o gerente de uma loja vê nomes, papéis e convites das outras lojas.
- **Tarefa:** F12-T07 (Q-38, respondida pela D-94).

### 3.3 Faltas em relação ao plano

**AF-25 · O formato de tela v1 continua ativo.**
- **Onde:**
  - `ouvirParaTelaV1` em `src/app/colecoesDaSessao.ts`;
  - `src/modulos/vendas/infra/vendaParaTelaV1.ts` e `vendaDaTelaV1.ts`;
  - os conversores `*DeLegado` em `src/modulos/vendas/ui/pdv/useVendaDoPdv.ts`;
  - `telaV1.ts` e `ajusteDaTelaV1`;
  - os listeners tipados `ouvir` (`src/modulos/catalogo/infra/repositoriosV2.ts:267` e `classificacaoV2.ts:39`) não têm chamador;
  - o sentinela `['todas']` é recriado em `promocaoParaTelaV1` (`src/modulos/promocoes/infra/repositoriosV2.ts:48`).
- **Contraria:** D-84 (troca na F7), F10-T02 e DoD-04 (o 05-relatorio-final as marca como cumpridas); AGENTS §2.15 (sentinelas proibidos).
- **Efeito:** dois modelos de dados ao mesmo tempo:
  - centavos convertidos em reais e de volta;
  - `Record<string, unknown>` e `as unknown as` em toda a interface.

  Daí vêm defeitos que o compilador não pega, como o AF-03.
- **Tarefa:** F13.

**AF-26 · Não há validação de esquema nem conversão de versões.**
- **Onde:**
  - os mappers v2 não validam o documento lido com os esquemas (`zod/mini`);
  - não há conversão de versões antigas (upcasters);
  - `formatoDosDados` só é escrito (`src/modulos/empresa/aplicacao/empresaRegras.ts:124`).
- **Contraria:**
  - §4.4 (mappers com upcasters), §4.5 e D-64;
  - §5.1: "o app só abre uma empresa num formato que conhece";
  - o R-0120 afirma que os mappers importam os esquemas.
- **Efeito:**
  - um documento fora do esquema entra na tela sem aviso;
  - uma mudança futura de formato não tem onde ser convertida.
- **Tarefa:** F14-T01.

**AF-27 · O carrinho não guarda o `vendaId`.**
- **Onde:** `src/modulos/vendas/ui/carrinho.ts` não tem o campo; o id nasce em `registrarVendaV2`.
- **Contraria:** §4.6 (o rascunho da venda nasce com o id, para que reenviar não duplique).
- **Efeito:** se a gravação for repetida depois de uma falha, a mesma venda pode ganhar dois ids.
- **Tarefa:** F13-T05.

**AF-28 · A conferência de limites no aparelho quase nunca funciona.**
- **Onde:** `src/plataforma/infra/limites.ts` lê `Uso/atual` só do cache, e nada carrega esse documento fora da `TelaDaEmpresa`. Na prática, o uso conta como 0.
- **Contraria:** §4.6, passo 1 (mostrar o uso antes de salvar) e passo 5 (exigir conexão quando há limite). O REGISTRO só documenta "sem cache = 0".
- **Efeito:** o cadastro acima do limite só é barrado no servidor, com erro genérico.
- **Tarefa:** F14-T03.

**AF-29 · Os pontos de extensão não estão montados.**
- **Onde:**
  - os registros ficam congelados dentro dos módulos;
  - o `requerRecurso` não chega às seções;
  - as fontes de alerta nunca são montadas;
  - `PermissaoGate` e `RecursoGate` só aparecem nos testes;
  - `src/app/layout/AppShell.tsx` conhece cada provedor de módulo;
  - `src/app/composicaoF8.ts` fixa `lojaId: 'principal'`.
- **Contraria:** §4.8, F2-T14, F4-T08, F8-T03 (`PermissaoGate`), D-73 e DoD-27 (o 05-relatorio-final a marca como cumprida). O R-0161 cita o `PermissaoGate`.
- **Efeito:** uma expansão nova precisaria editar o shell e os módulos, que é o "puxadinho" que a D-62 proíbe.
- **Tarefa:** F14-T02.

**AF-30 · Custo de leituras acima do previsto.**
- **Onde:**
  - **indicadores com custo:** para quem vê custo, `src/modulos/relatorios/aplicacao/relatoriosV2.ts:89` chama `listarParaCalculo` sem paginação, mais uma leitura de `VendasCustos` por venda (`src/modulos/vendas/infra/consultaVendasV2.ts:85-96` e `177-182`);
  - **PDV:** escuta `Estoques`, porque `ouvirParaTelaV1` do catálogo chama `ouvirSaldos` (`src/modulos/estoque/infra/repositoriosV2.ts:262-272`);
  - **`Origens`:** tem dois listeners (`src/modulos/precificacao/infra/repositoriosV2.ts:90-98`);
  - **DoD-17:** a projeção é uma conta com valores fixos (`scripts/ops/cota.mjs:212`).
- **Contraria:**
  - F9-T02;
  - §10, "o PDV não escuta estoque" (premissa da projeção);
  - §4.4, um listener por coleção;
  - DoD-17 (o 05-relatorio-final a marca como cumprida).
- **Efeito:** os principais usuários (titular e gerente) não ganham a economia da F9, e a meta de 40% da cota não tem medição real.
- **Tarefa:** F14-T04 (Q-35, respondida pela D-91).

**AF-31 · Falha de leitura tratada como "não existe".**
- **Onde:**
  - o leitor não distingue "não existe" de "não deu para ler", e as leituras lançam exceção enquanto as escritas devolvem `Result`;
  - há dezenas de `catch` que engolem o erro, por exemplo:
    - `src/modulos/vendas/ui/historico/useHistorico.ts`;
    - `exportarJson`, com `.catch(() => [])`.
- **Contraria:** §4.4 (erros como `Result`, com motivo).
- **Efeito:**
  - o histórico vazio esconde erros;
  - os indicadores usam só a página carregada ou ficam com os valores do filtro anterior;
  - a exportação sai incompleta sem aviso.
- **Tarefa:** F14-T05.

**AF-32 · Expansões preparadas e peças previstas que faltam.**
- **Onde:**
  - **E-27:** o campo `estoqueMinimo` não existe em nenhum esquema;
  - **E-28:** `ImportadorDePlanilha` (`src/modulos/empresa/aplicacao/planilhas.ts:12`) não tem teste;
  - **E-06:** `editarVendaV2` recusa só o status fixo `'cancelada'` (`src/modulos/vendas/aplicacao/vendasV2.ts:222`), sem consultar o registro de status;
  - não há consulta por edição;
  - **D-53:** `aplicarCorDaLoja` nunca é chamado, embora o esquema tenha `marca.tema` (R-0102: "ninguém chama ainda");
  - `src/plataforma/i18n/formatacao.ts` não tem importador;
  - `CentralDeAvisos` (reservada, D-61), `SeletorEmpresaLoja` e `AuthProvider`, previstos no §4.2, não existem;
  - nada lê `disponivelEm`, e a edição de promoção sempre grava `escopo.lojaIds: null` (`src/modulos/promocoes/infra/repositoriosV2.ts:36`), apagando outro valor que exista.
- **Contraria:** §2.6, AGENTS §2.14 ("ponto de encaixe e um teste") e DoD-26.
- **Efeito:** as expansões E-06, E-27 e E-28 viram reescrita em vez de acréscimo, e a cor da loja decidida na D-53 não aparece.
- **Tarefa:** F14-T06. O `escopo.lojaIds` fica com a F13-T04.

**AF-33 · Regras de negócio na `infra` e acoplamento entre módulos.**
- **Onde:**
  - `catalogo`, `pagamentos`, `precificacao` e `promocoes` não têm a camada `aplicacao/`;
  - há regras de negócio dentro da `infra` em catálogo (por exemplo, `criar()`), precificação, promoções, pagamentos, empresa e admin;
  - `vendas/infra` lê o formato gravado do catálogo e da precificação;
  - o documento `Empresas` é interpretado à mão em três lugares;
  - `src/modulos/precificacao/dominio/legado.ts` continua no domínio.
- **Contraria:** §4.1 a §4.3 e D-72.
- **Efeito:**
  - mudar o formato de um módulo quebra outro;
  - as regras de negócio ficam sem teste em memória (DoD-15).
- **Tarefa:** F14-T07. O `legado.ts` fica com a F13-T07.

**AF-34 · Código morto escondido pelo `knip.json`.**
- **Onde:**
  - `VendaGravada` (`src/modulos/vendas/dominio/venda.ts`);
  - as funções de `campoDeDesconto.ts`, usadas só em testes;
  - `INICIALIZADOR_DO_ESTOQUE`, `INICIALIZADOR_DE_PAGAMENTOS` e `resolverRegraAtivaPelaUltima`;
  - o listener sem restrição de `Vendas`;
  - os ramos v1 de `registrar` e `editar`, que a interface nunca aciona;
  - `atualizarAtor`, até a F12-T04;
  - comentários que afirmam o que o código não faz, em `PreviaDoEstoque.tsx`, `estoqueDaVendaV2.ts` e `entrada.ts`.
- **Contraria:** DoD-14. O R-0178 omite que a mudança no `knip.json` esconde esse código.
- **Efeito:** caminhos v1 continuam vivos e confundem quem lê.
- **Tarefa:** F13-T07.

**AF-35 · Faltam a suíte de contrato e os testes dos fluxos recusados.**
- **Onde:**
  - não há suíte comum aos adaptadores em memória e Firestore;
  - a cobertura não é medida por módulo;
  - os fluxos que as regras recusam não têm teste de integração, por exemplo:
    - o teto de estoque;
    - recriar depois de excluir;
    - o limite do plano;
    - o modo só leitura.
- **Contraria:** DoD-15 (o 05-relatorio-final a marca como cumprida).
- **Efeito:** os defeitos AF-01 e AF-02 passaram pelos testes de unidade.
- **Tarefa:** F15-T01.

**AF-36 · Lacunas de operação.**
- **Onde:**
  - `scripts/ops/backup-prod.mjs` não tem modo incremental nem `--empresa`;
  - a exportação deixa coleções de fora (AF-31);
  - o `audit:invariantes` não confere os saldos de um depósito excluído;
  - o `audit:tudo` termina com sucesso sem auditar dados quando não há backup;
  - a segunda empresa fictícia da semente foi feita à mão, e não pelo criador de empresa.
- **Contraria:** D-78 e §10 (backups incrementais); F8-T10 (exportação); F10-T03; DoD-25.
- **Efeito:**
  - um backup completo gasta boa parte da cota de um dia;
  - uma auditoria pode passar sem conferir nada.
- **Tarefa:** F15-T02.

**AF-37 · O kit de UI e a acessibilidade ficaram pela metade.**
- **Onde:**
  - as telas não usam os componentes do kit da F5 (modal, campos e abas) onde os duplicam;
  - o ícone de carregamento não gira, porque a classe `animate-spin` não existe;
  - não há prova de uso só com o teclado nem de leitor de tela em todas as telas.
- **Contraria:** F5-T02; DoD-20 (o 05-relatorio-final a marca como cumprida). O R-0104 cita "21 testes com axe".
- **Efeito:** a interface fica inconsistente, e a DoD-20 não tem evidência.
- **Tarefa:** F15-T03.

**AF-38 · A primeira venda de R$ 0 de uma categoria no dia grava a fatia fora do esquema.**
- **Onde:** a fatia de `Resumos` é gravada sem `totalCentavos`. O leitor (`fatiaDeDados`) trata o campo ausente como 0, então a tela não mostra valor errado.
- **Contraria:** o esquema estrito de `Resumos` (o `audit:schema` acusaria).
- **Efeito:** um alarme falso na auditoria.
- **Tarefa:** F11-T06.

### 3.4 Registros e documentos

**AF-39 · Entradas antigas do REGISTRO foram mutiladas.**
- **Onde:**
  - as entradas R-0115, R-0116 e R-0117 perderam linhas em commits posteriores;
  - na cópia de trabalho do dia 2026-12-21, há uma alteração não commitada que apaga mais duas linhas da R-0115 (os arquivos alterados e os removidos).
- **Contraria:** AGENTS §2.11.
- **Efeito:** a trilha do que foi feito na F5-T06 a T09 está incompleta.
- **Tarefa:** F15-T04 (Q-36, respondida pela D-92).

**AF-40 · Entradas do REGISTRO afirmam o que não aconteceu.**
- **Onde:**
  - **R-0120:** os mappers importariam os esquemas;
  - **R-0137:** teria removido os mappers v1, que só saíram no R-0178;
  - **R-0159:** as invariantes da equipe valeriam no caso de uso;
  - **R-0156:** `plataforma.mjs` configuraria a política de senha e teria `--dry-run`;
  - **R-0161:** cita o `PermissaoGate`, sem uso fora dos testes;
  - **R-0104:** "21 testes com axe";
  - **R-0178:** omite que o `knip.json` esconde código morto;
  - **R-0181:** cita o `firebase` 13.5.0, mas é o 13.5.1.
- **Contraria:** AGENTS §3, item 2 ("fatos exatos").
- **Efeito:** quem investiga um bug pelo REGISTRO (AGENTS §7) parte de uma premissa falsa.
- **Tarefa:** F15-T04, com uma entrada nova de correção, sem editar as antigas.

**AF-41 · O `05-relatorio-final.md` marca como cumpridos DoD que não estão.**
- **Onde:** DoD-04 (AF-25), DoD-15 (AF-35), DoD-17 (AF-30), DoD-20 (AF-37) e DoD-27 (AF-29).
- **Tarefa:** F15-T05, que refaz o relatório com a evidência de cada DoD.

**AF-42 · Erros factuais no plano.**
- **Onde:**
  - o §5.5 e o RSK-15 falam em 12 acessos no pior caso de uma venda, mas o cabeçalho gerado de `firestore.rules` dá 17;
  - na F0-T10, a linha 1404 diz que "`(R-0115)` só vale em `agente/*`", em vez de `(R-????)`;
  - a F0-T10 (linha 1401) diz que o E2E "usa a semente", mas ele usa os dados sintéticos de `tests/e2e/suporte/dados.ts` desde a F0-T12.
- **Tarefa:** F15-T04.

**AF-43 · O `06-revisao-seguranca.md` está desatualizado.**
- **Onde:**
  - a linha 32 diz "Pendente deploy" para a M015, publicada no R-0182;
  - a linha 31 diz "maior lote 12/20", e o cabeçalho das regras dá 17.
- **Tarefa:** F15-T04.

**AF-44 · O `03-modelo-dados-v2.md` diverge do código.**
- **Onde:**
  - a auditoria de alertas tem nomes diferentes nas migrações e no app;
  - os mapas dos resumos aparecem como obrigatórios.
- **Tarefa:** F15-T04.

**AF-45 · A matriz de verificação tem erros.**
- **Onde:**
  - o resumo soma 91 + 114 = 205 para 210 itens;
  - 5 arquivos de teste citados não existem: `useProdutoForm.test.ts`, `firestoreService.test.ts`, `AppDaConta.test.tsx`, `registrarVenda.test.ts` e `ajustesDeEstoque.test.ts`;
  - o VENEDI-09 é dado como coberto, mas a prévia usa a conta v1 (AF-05).
- **Tarefa:** F15-T04.

**AF-46 · O MAPA aponta destinos que não existem.**
- **Tarefa:** F15-T04, que confere cada destino do MAPA contra a árvore de `src/` e `scripts/`.

**AF-47 · O diagnóstico e o AGENTS estão desatualizados.**
- **Onde:**
  - o diagnóstico §9 não foi atualizado na F7;
  - o AGENTS §5 diz que o `test:integracao` usa o layout `raiz`.
- **Tarefa:** F15-T04.

### 3.5 Achados do mapeamento da F14 (2026-12-28, D-101, R-0223)

Antes da F14, quatro análises só de leitura conferiram no código (HEAD `14af054`) cada achado da fase. Os pontos abaixo não estavam na auditoria; cada um entra na tarefa da F14 que mexe nos mesmos arquivos. Fatos que mudaram desde a auditoria:
- a segunda escuta de `Origens` (AF-30) saiu na F13-T01 (R-0213), e o caminho `ouvirParaTelaV1` → `ouvirSaldos` não existe mais; o efeito continua por outro caminho, que o AF-30 cobre: os saldos (`Estoques`) viraram uma coleção da sessão, ligada para todos;
- o `escopo.lojaIds` (AF-32) foi corrigido na F13-T04 (R-0216), e o `precificacao/dominio/legado.ts` (AF-33) saiu na F13-T07 (R-0219).

**AF-48 · Loja e fuso fixos fora do `composicaoF8.ts`.**
- **Onde:** `src/modulos/admin/infra/repositoriosV2.ts:107` (`abrirEmpresa`) e `:238` (`registrarAcessoDaPlataforma`) abrem a sessão com `lojaId: 'principal'`; o aceite do convite conta o uso com o fuso `America/Sao_Paulo` fixo (`src/app/composicaoF8.ts:124`).
- **Contraria:** §4.7 (ids gerados, sem depender do nome), D-67 (fuso da loja) e AGENTS §2.15.
- **Efeito:** as operações da empresa abrem uma sessão de uma loja que só existe na Crodiloja; hoje elas só gravam na empresa, mas um caminho de loja aberto por elas iria para uma loja inexistente.
- **Tarefa:** F14-T02.

**AF-49 · Quem cria um cadastro com limite não lê o uso.**
- **Onde:** `src/plataforma/regras.rules:199-205` só deixa ler `Uso/atual` quem tem `assinatura.ver` (titular e gerente da empresa). O gerente de uma loja cria vendedores (limite de membros) e não lê o uso. No adaptador em memória, o `lerDoCache` lê o banco (`src/plataforma/infra/leitura.ts:319`), o que esconde nos testes a falta do documento no cache (AF-28).
- **Contraria:** §4.6, passo 1.
- **Efeito:** mesmo com o `Uso/atual` carregado na sessão (AF-28), o gerente de loja não veria o "N de M".
- **Tarefa:** F14-T03 (D-102).

**AF-50 · Custos do histórico que a projeção não conta.**
- **Onde:**
  - `src/modulos/vendas/infra/consultaVendasV2.ts:86-97` lê `VendasCustos/{vendaId}` no servidor para cada venda, mas esse documento só existe nas vendas migradas (`src/modulos/vendas/infra/esquemas.ts:148-150`): nas vendas v2, a leitura volta vazia e é cobrada;
  - o histórico recalcula a página e os indicadores, inclusive o lucro, a cada mudança nos `Resumos` do período, ou seja, a cada venda em qualquer aparelho (`src/modulos/vendas/ui/historico/useHistorico.ts:149-188`);
  - com a data inicial vazia, a consulta do lucro não tem limite de período (`consultaVendasV2.ts:33-38`).
- **Contraria:** §10 e DoD-17 (premissas da projeção).
- **Efeito:** com o histórico aberto por quem vê custo, cada venda feita em qualquer aparelho custa de novo a leitura de todas as vendas do período, dos resumos do período e da página, mais um `VendasCustos` por venda ainda não lida.
- **Tarefa:** F14-T04.

**AF-51 · Falhas de leitura que a auditoria não lista.**
- **Onde:**
  - sem rede e sem cache, o leitor devolve vazio (`[]`, `null` ou `0`) em vez de falhar (`src/plataforma/infra/leitura.ts:135-137`, `160-162` e `268-270`);
  - por isso, `vendas.existe` (`src/modulos/vendas/infra/repositoriosV2.ts:252`) devolve `false` sem rede, e uma venda pendente que já existe pode ser recusada (`src/modulos/vendas/ui/vendasPendentes.ts:160-170`);
  - a exportação sai só com a loja atual, sem aviso, quando a empresa não pode ser lida (`src/modulos/empresa/infra/repositoriosV2.ts:260`);
  - a falha ao ler o token da conta vira "não é admin" (`src/plataforma/infra/auth/firebase.ts:44`);
  - na equipe, o link aparece como copiado mesmo quando a cópia falha (`src/modulos/equipe/ui/TelaDeEquipe.tsx:121`);
  - leituras sem tratamento nenhum, que só chegam ao `unhandledrejection`: `src/modulos/estoque/ui/estoque/MovimentosProdutoModal.tsx:38-43` e `src/modulos/vendas/ui/historico/editar/useEditarVenda.ts:250-252`.
- **Contraria:** §4.4 (erros como `Result`, com motivo).
- **Efeito:** o mesmo do AF-31: a falha some ou vira um dado errado.
- **Tarefa:** F14-T05.

**AF-52 · O registro de status não diz o que é editável.**
- **Onde:** o `StatusDaVenda` (`src/modulos/vendas/dominio/registrosDeVendas.ts:7-13`) só tem `rotulo`, `consomeEstoque` e `transicoes`; a edição recusa pelo status fixo `'cancelada'` (`src/modulos/vendas/aplicacao/vendasV2.ts:264`). O teste "devolvida recusa se status não permite" (`tests/extensao/edicaoV2.test.ts:153`) não confere nenhuma recusa.
- **Contraria:** §4.8 (status da venda como máquina de estados) e E-06.
- **Efeito:** um status novo (por exemplo, `devolvida`) exigiria editar o caso de uso.
- **Tarefa:** F14-T06.

**AF-53 · Acoplamento que a auditoria contou a menos.**
- **Onde:**
  - a `vendas/infra` lê os campos gravados de 7 coleções de 5 módulos: `Produtos`, `Categorias`, `Colecoes` e `ProdutosCustos` (catálogo), `RegrasPreco` (precificação), `Promocoes`, `Configuracoes/formasPagamento` e `Depositos` (`src/modulos/vendas/infra/repositoriosV2.ts:69-89`, `137-139`, `172-189`, `226`, `238`; `consultaVendasV2.ts:78-83`; `vendaDoHistorico.ts:31-39`);
  - o documento `Empresas` é interpretado em 5 lugares: `empresa/infra/repositoriosV2.ts:38-59`, `admin/infra/repositoriosV2.ts:57-78`, `src/app/entradaNaLoja.ts:41-47` e `89-90`, `src/plataforma/infra/participacoes/v2.ts:53-56` e `empresa/infra/criadorDeEmpresaV2.ts:193`;
  - a regra do `testeAte` está copiada no admin (`admin/infra/repositoriosV2.ts:211-222`), e a versão do domínio (`aplicarPlanoNaAssinatura`, `empresa/aplicacao/empresaRegras.ts:152-168`) só é usada no teste.
- **Contraria:** §4.3 e D-72. O texto da F14-T07 ("a `vendas/infra` usa só o `publico/`") também contraria a regra `infra-nao-usa-outros-modulos` do dependency-cruiser; a D-104 o revê.
- **Efeito:** o mesmo do AF-33.
- **Tarefa:** F14-T07 (D-104).

### 3.6 Achados do mapeamento e da execução da F15 (2026-12-30, D-106, R-0254, R-0255, R-0257, R-0258, R-0260 e R-0261)

Antes da F15, o código foi conferido de novo contra cada achado da fase. Os pontos abaixo não estavam na auditoria, e alguns só apareceram durante a execução; cada um entra na tarefa da F15 que mexe nos mesmos arquivos.

**AF-54 · O Enter no campo de estoque do produto descarta o valor digitado.**
- **Onde:** `src/modulos/estoque/ui/slots/SlotDefinirEstoque.tsx`. O campo da quantidade fica dentro do formulário do produto, e o Enter nele envia o formulário.
- **Contraria:** F5-T02 e DoD-20 (uso só com o teclado).
- **Efeito:** o produto é salvo, e o estoque digitado e não aplicado se perde sem aviso. Reproduzido no navegador (`tests/e2e/produtos.spec.ts`, R-0257).
- **Tarefa:** F15-T03.

**AF-55 · O `npm run admin:empresa` não roda.**
- **Onde:** o `package.json` roda `scripts/admin/empresa.ts` pelo `scripts/modelo/executar.mjs`, que exige a função `principal(argumentos)`, e o script não a exporta. Todo comando termina com "não exporta principal(argumentos)". É assim desde que o script entrou, na F8 (`41ef97b`). O teste dele chama as funções direto, e não o comando.
- **Mais dois defeitos no mesmo script,** vistos ao fazê-lo rodar (R-0256):
  - a trava de escrita (`exigirEscritaDeRestauracao`) recusava toda gravação, porque a lista de documentos permitidos levava o caminho curto, e ela confere o nome completo;
  - o código de confirmação não dependia do nome, do titular nem da loja: o mesmo código servia para uma empresa diferente da simulada.
- **Contraria:** F8-T09, F8-T10 e o runbook `empresas-lojas-planos.md`, que mandam criar e encerrar empresa por ele.
- **Efeito:** criar ou encerrar uma empresa só é possível pelo app. Nada foi gravado errado: o comando para antes de qualquer leitura, e a trava recusaria a escrita.
- **Tarefa:** F15-T02.

**AF-56 · Sem rede, a exportação sai só com o que está no aparelho; e o `Uso/atual` sai duas vezes e vira um erro falso.**
- **Onde:**
  - `exportarJson` (`src/modulos/empresa/infra/repositoriosV2.ts`) lia pelo `consultarColecao` e pelo `lerDocumento`, que sem rede respondem com o cache do aparelho;
  - a coleção `Uso` é declarada duas vezes (`Uso/atual` e os meses, D-73), e a lista dos meses também traz o `atual`. A leitura conferida (`src/plataforma/infra/leituraConferida.ts`) o julgava pelo formato dos meses.
- **Contraria:** F8-T10 e o AF-31 (a exportação incompleta sem aviso).
- **Efeito:** sem conexão, a tela diz "Exportação concluída" com um arquivo parcial. Com conexão, cada exportação da empresa grava no `ErrosApp` um "Documento fora do formato em empresa/Uso" que não existe. Reproduzido no emulador (`tests/integracao/exportacao.test.ts`).
- **Tarefa:** F15-T02.

**AF-57 · No celular deitado, o "Salvar" e o "Fechar" do formulário do produto ficam fora da tela.**
- **Onde:** `src/modulos/catalogo/ui/produtos/ProdutoFormModal.module.css`. O painel não tem altura máxima nem rolagem, e o formulário é mais alto que a tela. O ESC e o clique no fundo não fecham esta janela, por decisão da F5-T05. A janela das origens (`OrigensModal.module.css`) tem a mesma falta e passaria da tela com mais origens.
- **Contraria:** F5-T02 e o aceite da F5 (tablet, celular em pé e celular deitado).
- **Efeito:** com o celular deitado, não dá para tocar no "Salvar" nem no "Fechar"; só girando o aparelho. Aparece nas capturas `produtos-formulario-celular-deitado` da F13 e da F15. Reproduzido no navegador (`tests/e2e/produtos.spec.ts`, R-0258).
- **Tarefa:** F15-T03.

**AF-58 · Textos com pouco contraste e alvos pequenos, em estados que o teste de acessibilidade não abria.**
- **Onde:** `tests/e2e/acessibilidade.spec.ts` media só o login e as quatro telas principais, sem abrir janelas, abas nem estados. Com o axe em cada tela, aba e janela, nos dois temas, apareceram:
  - no PDV: a forma de pagamento escolhida (2,8:1), o desconto dela (2,1:1) e o "% | R$" no tema escuro (4,2:1);
  - na edição da venda: o lucro (2,0:1); no produto: "Ativo" (2,1:1);
  - na regra de preço: a coleção e a diferença negativa de cada produto;
  - nas formas de pagamento: a taxa ligada, e o "% | R$" do ajuste desligado, que parecia travado mas recebia o foco e mudava pelo teclado;
  - nos cartões pausados (regra e promoção) e no produto inativo, esmaecidos por inteiro: todos os textos, a partir de 3,1:1;
  - nas origens: o nome e o depósito de cada linha com 20 e 21 pixels de altura (o mínimo é 24).
- **Contraria:** DoD-20 (nenhuma violação séria ou crítica; WCAG 2.2 AA) e o que a R-0172 e o 05-relatorio-final dão como cumprido.
- **Efeito:** textos difíceis de ler em tablets sob sol e para quem enxerga menos; alvos difíceis de tocar.
- **Fora do alcance do axe:** o texto branco sobre degradê dos três botões principais (Q-39).
- **Tarefa:** F15-T03.

**AF-59 · O checklist e o modelo de dados têm mais lacunas do que o AF-44, o AF-45 e o AF-47 apontavam.**
- **Onde:**
  - o diagnóstico §9 não foi atualizado só na F7: também faltavam mudanças da F6 (dados v2, foto, depósito padrão), da F8 (telas novas e "Esqueci minha senha"), da F9 (páginas, resumos, zoom), da F11 e da F13;
  - o `03-modelo-dados-v2.md` não tinha o `estoqueMinimo` (F14-T06) e dava 10 entradas no `estoqueDelta`, quando o teto é 15 desde a F11-T02;
  - o teste da F7-T07 levava a marca `@TAXDEP-10`, um item que não existe no checklist;
  - o §4.2 do plano citava providers e um `AuthGate` que não existem com esses nomes (a sugestão da R-0245).
- **Contraria:** AGENTS §2.6 e §3 (o checklist, a matriz e o modelo mudam no mesmo commit).
- **Efeito:** quem investiga um bug pelo checklist (AGENTS §7, passo 4) toma por defeito o que é o comportamento certo de hoje.
- **Tarefa:** F15-T04.

### 3.7 Achados da auditoria final (2026-12-30, F15-T05, R-0262)

Seis análises só de leitura, feitas por agentes que não participaram das correções, confrontaram de novo o plano, o REGISTRO e o código no commit `96c5d15`. Cada uma cobriu uma área: dados e regras; vendas, estoque e catálogo; arquitetura e testes; telas, sessão e checklist; operação e documentos; decisões e tarefas. O coordenador conferiu no código os achados com efeito no app e nas regras; os outros são conferidos na subtarefa que os corrige.

Os dados reais não têm nenhum caso do AF-60 nem do AF-61: das 198 vendas do backup `2026-12-30-f15-completo`, uma só usa o contexto novo e está cancelada, e nenhuma das duas regras de preço tem desconto ou comissão.

**AF-60 · A edição de venda usa preços, comissões e custos que não valiam na venda.**
- **Onde:**
  - `src/app/layout/edicaoDeVenda.ts`: a venda gravada sem regra (`contextoPreco.regra` nulo) é tratada como se faltasse o dado, e a edição procura uma regra da origem;
  - `src/modulos/precificacao/infra/repositoriosV2.ts` (`lerVigenteComVersaoEm`): aceita uma regra pausada, excluída ou criada depois da venda;
  - `src/modulos/vendas/dominio/edicao/edicaoV2Legado.ts` (`comissaoParaCalculo`): sem regra com comissão, mantém o valor gravado e esvazia `comissoes[]`;
  - `src/modulos/vendas/ui/historico/editar/useEditarVenda.ts` (`adicionar`): o produto incluído entra com o custo de hoje.
- **Contraria:** D-13, D-14, D-15 e D-29; plano §5.6 e §5.7.
- **Efeito:** corrigir só a observação de uma venda de R$ 100,00 sem regra pode levar o total a R$ 90,00 e criar comissão. A comissão mantida sem `comissoes[]` faz o `audit:invariantes` falhar. O custo errado só muda o lucro mostrado na tela.
- **Tarefa:** F15-T05.b. **Corrigido (R-0263).**

**AF-61 · Campos de quantidade aceitam o que não devem.**
- **Onde:**
  - `ItensDaEdicao.tsx` e `alterarQuantidadeEditavel`: uma quantidade com casa decimal derruba a tela de edição;
  - `src/modulos/estoque/ui/slots/SlotDefinirEstoque.tsx`: o campo vazio vale 0 e zera o saldo do depósito.
- **Contraria:** D-33; VENEDI-05, PROD-18 e EST-08.
- **Tarefa:** F15-T05.b. **Corrigido (R-0263).**

**AF-62 · Sem rede, uma consulta devolve o que está no aparelho como se fosse o resultado completo.**
- **Onde:** `src/plataforma/infra/leitura.ts` (`consultarSnapshots`). Sem rede, o `getDocs` não falha: devolve o cache, vazio ou parcial, com `fromCache`. O código e o teste supunham uma falha.
- **Contraria:** AF-31, AF-51 e a R-0240, que diz que a leitura falha em vez de devolver `[]`.
- **Efeito, sem rede:** o "Calcular lucro" soma só as vendas do aparelho; a equipe, os convites e os movimentos do produto aparecem vazios ou incompletos, sem aviso; e a ordem das categorias do PDV, gravada para o dia inteiro, pode ficar errada até o dia seguinte.
- **Tarefa:** F15-T05.c. **Corrigido (R-0264).**

**AF-63 · Com filtros combinados, cada venda relê a página e o período inteiro do histórico.**
- **Onde:** `useHistorico.ts`, `agregacaoResumos.ts` (modo `local`) e `consultaVendasV2.ts`. Acontece com origem mais categoria ou coleção, com categoria mais coleção, e com "Sem categoria" ou "Sem coleção".
- **Contraria:** plano §10 e F9-T02, que pedia uma medição antes; DoD-17.
- **Efeito:** no pico real da loja, de 3 mil a 10 mil leituras por dia num aparelho. Na escala do §10, pode passar da cota de 50 mil. O §10 e o E2E de custo não contam esse caso.
- **Tarefa:** F15-T05.c. **Corrigido (R-0264).**

**AF-64 · O "Atualizar agora" da versão mínima não atualiza o app instalado.**
- **Onde:** `src/app/gates/VersionGate.tsx` só recarrega a página. Com o service worker ativo, a recarga traz de novo a versão antiga; quem ativa a nova é o `aplicarAtualizacao` (`src/app/pwa.ts`), chamado só pelo aviso do `AppShell`, que o gate esconde.
- **Contraria:** D-44, D-86 e a finalidade do SHELL-29.
- **Efeito:** o tablet fica preso na tela "Atualização necessária" até alguém fechar o app por completo. **A v2.0.3, em produção, tem o defeito:** subir o `versaoMinimaApp` junto com a R12 prenderia os tablets.
- **Tarefa:** F15-T05.d; a R12 (F15-T06) não sobe a versão mínima antes de os tablets se atualizarem. **Corrigido (R-0265).**

**AF-65 · Nenhum teste prova que o app abre sem rede.**
- **Onde:** `tests/e2e/pdvSemRede.spec.ts` abre o app com rede e só depois a corta. O service worker não é registrado no build do emulador (`deveRegistrarPwa`).
- **Contraria:** DoD-18.
- **Tarefa:** F15-T05.d. **Corrigido (R-0265).**

**AF-66 · O modo só leitura ainda falha em dois pontos** (resto do AF-17).
- **Onde:**
  - `src/app/entradaNaLoja.ts` lê a situação da empresa e da loja só na entrada: a sessão já aberta continua oferecendo vender;
  - `AbaDaTaxonomia.tsx`, `LinhaDaTaxonomia.tsx` e `LinhaDoEstoque.tsx` oferecem criar, renomear, excluir e ajustar em só leitura.
- **Contraria:** SHELL-35, D-47 e plano §4.6.
- **Tarefa:** F15-T05.d. **Corrigido (R-0265).**

**AF-67 · Falhas de tela sem saída ou sem registro.**
- **Onde:**
  - `src/app/gates/ErrorBoundary.tsx`: o "Tentar de novo" não baixa de novo o arquivo que falhou, porque o `React.lazy` guarda a falha;
  - `src/app/App.tsx`: o erro do shell não vai para o `ErrosApp`, e a rota do convite não tem `ErrorBoundary`.
- **Contraria:** SHELL-32, F8-T08 e plano §4.4.
- **Tarefa:** F15-T05.d. **Corrigido (R-0265).**

**AF-68 · Dois passos do PDV perdem o que estava na tela.**
- **Onde:**
  - `AppShell.tsx` e `carrinho.ts` (`restaurar`): "Restaurar no carrinho" troca, sem perguntar, os itens que já estavam no carrinho;
  - `Fechamento.module.css`: no celular deitado, desligar os descontos automáticos esconde os interruptores que os religam.
- **Contraria:** PDVVEN-14 e PDVVEN-15 (D-12); D-20.
- **Tarefa:** F15-T05.b. **Corrigido (R-0263).**

**AF-69 · Textos da tela.**
- **Onde:**
  - três botões de lista não dizem de qual item são (`PriceOverrideGrid.tsx`, `ProdutosDaRegra.tsx` e `ItensDaEdicao.tsx`), contra o SHELL-43;
  - o histórico diz "Nenhuma venda registrada ainda" quando só os últimos 31 dias estão vazios (VENHIS-08, D-105);
  - alguns textos ficam fora do `t()` (D-67), e a Equipe mostra a situação do convite como está no banco.
- **Tarefa:** F15-T05.d. **Corrigido (R-0265).**

**AF-70 · Quem tem mais de uma loja não consegue trocar de loja pelo app.**
- **Onde:** nada no app leva à escolha da loja depois da entrada, e a `TelaDeEscolha` mostra os ids no lugar dos nomes.
- **Contraria:** D-56 e plano §4.6 (passo 3) e §4.7. Sem efeito hoje: a Crodiloja tem uma loja.
- **Tarefa:** F15-T05.d. **Corrigido (R-0265).**

**AF-71 · O estoque de uma loja é visível e pode ser registrado por membros de outra loja da mesma empresa.**
- **Onde:** `src/modulos/estoque/regras.rules`:
  - depósitos, saldos, movimentos e lotes são lidos por qualquer membro da empresa, e o histórico do produto mostra os movimentos de todas as lojas;
  - um movimento pode citar um depósito de outra loja, sem mudar o saldo. Só pela API: o app não faz isso.
- **Contraria:** AGENTS §2.13, D-25 e D-56. A D-58 diz que o estoque é da empresa, sem dizer quem o lê: é a Q-40. Sem efeito hoje, com uma loja só.
- **Tarefa:** F15-T05.e para o movimento e a tela; a leitura depende da resposta à Q-40. **Movimento e tela corrigidos (R-0266).**

**AF-72 · As conferências deixam passar erros que deveriam acusar.**
- **Onde:**
  - `audit:invariantes`: não confere as referências dos itens 1 e 9 do §5.3 (movimento, promoção e custo com ids que não existem);
  - `audit:schema`: aceita um valor desconhecido numa lista de valores e uma coleção não declarada dentro da empresa;
  - `test:rules`: os 100% de cobertura não são exigidos no CI nem no `audit:tudo`.
- **Contraria:** DoD-02, DoD-03 e DoD-06.
- **Tarefa:** F15-T05.e. **Corrigido (R-0266).**

**AF-73 · O rollback, a versão mínima e a `main` não seguem o plano.**
- **Onde:**
  - `docs/runbooks/deploy-e-rollback.md`: a volta das regras, como está escrita, é recusada pelo `deploy:prod`, e nada avisa que voltar para antes da versão mínima bloqueia os aparelhos;
  - nenhum comando do repositório muda o `versaoMinimaApp`: a R9 e a R10 usaram um script de rascunho;
  - `scripts/deploy/publicar.mjs`: repetir o deploy do mesmo commit no mesmo dia falha, porque a pasta do backup já existe;
  - a `main` local está na v2.0.0, e as releases R9 a R11 não têm a tag `prod-AAAAMMDD-n`.
- **Contraria:** plano §9 e §12; D-04, D-76 e D-86; DoD-23.
- **Tarefa:** F15-T05.f. **Corrigido (R-0267).**

**AF-74 · Na exportação em CSV, as datas saem com aspas e os números negativos viram texto.**
- **Onde:** `src/modulos/empresa/dominio/exportacao.ts` (`escaparCelulaCsv`). O JSON está certo.
- **Contraria:** F8-T10.
- **Tarefa:** F15-T05.f. **Corrigido (R-0267).**

**AF-75 · As regras de empresa e de admin continuam na `infra`** (resto do AF-33).
- **Onde:** criar e encerrar loja (`empresa/infra/repositoriosV2.ts`), criar empresa (`criadorDeEmpresaV2.ts`) e as operações do admin (`admin/infra/repositoriosV2.ts`). A recusa pelo limite do plano ao criar loja e ao ativar membro não tem teste no app.
- **Contraria:** a ficha da F14-T07, que pede a mudança para a `aplicacao`; plano §4.3 e DoD-15.
- **Tarefa:** F15-T05.h. **Corrigido (R-0269).**

**AF-76 · Encaixes de extensão que não têm efeito.**
- **Onde:**
  - um tipo de promoção novo, vindo do banco, é calculado como "lote" (`promocaoDoDocumento.ts` e `promocoes.ts`);
  - os registros de tipos de movimento, de canais de venda e de relatórios não são lidos por nenhum caso de uso;
  - o evento `EstoqueAjustado` nunca é publicado, e só as vendas publicam eventos;
  - o slot `vendas.pdv.*`, citado no §4.8, não existe.
- **Contraria:** D-63, D-64, D-69 e D-73; plano §4.8; DoD-27.
- **Tarefa:** F15-T05.g. **Corrigido (R-0268):** a promoção de tipo desconhecido não é aplicada nem trocada, e o `EstoqueAjustado` é publicado. Os registros sem leitor e o slot do PDV ficam para a expansão que os usar (D-107), e os eventos das outras operações, como na D-108.

**AF-77 · Sobras no código.**
- **Onde:** funções e componentes usados só por testes, que o `knip` não acusa; estilos sem uso; o texto do histórico v1 em `src/modulos/estoque/dominio/eventos.ts`, que a F13-T07 devia ter tirado; e uma comparação com o id da loja `principal` em `src/modulos/estoque/modulo.dados.ts`.
- **Contraria:** DoD-14 e AGENTS §2.15.
- **Tarefa:** F15-T05.g. **Corrigido (R-0268).**

**AF-78 · Promessas do plano sem código e sem decisão.**
- **Onde:**
  - o documento com `schemaVersao` maior que a conhecida deveria abrir só para leitura (§5.1) e continua editável;
  - a troca da foto para o Storage deveria ter um adaptador (D-21);
  - passar do limite de vendas do mês deveria avisar (Q-30), e a tela só mostra "N / M";
  - `Sistema/app.manutencao` é gravado, e nada o lê;
  - o teste com leitor de tela (F9-T07) não foi feito nem dispensado;
  - os Termos de Uso e a Política de Privacidade são textos provisórios (F8-T13): é a Q-41.
- **Tarefa:** F15-T05.g, que corrige ou registra a decisão; o leitor de tela entra no roteiro de UAT (F15-T06). **Corrigido (R-0268)** no documento de versão mais nova e no aviso de vendas do mês; a foto e a manutenção foram decididas (D-107 e D-109). Continuam abertos o leitor de tela (F15-T06) e os textos da Q-41.

**AF-79 · Documentos que ainda não batem com o código.**
- **Onde:** comandos, rótulos e releases nos runbooks e no README; sete linhas do MAPA que citam funções que saíram; dois títulos de teste na matriz; o `DepositosModal` no diagnóstico; testes que não provam o item inteiro (SHELL-29, SHELL-32, SHELL-35, DADOS-01, DADOS-03, DADOS-06, DADOS-08 e COMUM-02); e pontos do plano (§4.1, §4.2, §4.8, §5.2, §5.4, §5.5, §8 e as decisões revistas sem aviso).
- **Tarefa:** F15-T05.i, com a restauração completa de um backup v2 no emulador (DoD-05), que nunca foi ensaiada. **Corrigido (R-0270).**

### 3.8 Achado da conferência final (2026-12-31, F15-T05.i, R-0270)

**AF-80 · Nenhum teste das regras prova que apagar é negado, nem que o autor e a hora não podem ser forjados.**
- **Onde:** `tests/rules/v2/`. O `delete` só era testado na raiz v1, e nenhum caso gravava com o UID de outra conta ou com a hora do aparelho. As regras já negavam os dois; faltava a prova.
- **Contraria:** DoD-06 e DoD-10; plano §5.5.
- **Efeito:** nenhum hoje. Uma mudança nas regras poderia liberar os dois sem que nenhum teste acusasse.
- **Tarefa:** F15-T05.i. **Corrigido (R-0270):** `tests/rules/v2/autoria.test.ts` e os casos "ninguém apaga" de `isolamento.test.ts`. Com cada uma de oito regras enfraquecida de propósito, os testes falham.

## 4. Interpretações registradas

São fatos confirmados cuja leitura varia. Ficam registrados para a tarefa indicada decidir, sem virar achado por si.

- **Adaptador em memória × Firestore.** O adaptador em memória não aplica as regras, o que é natural. A falta real é a suíte de contrato e os testes de integração dos fluxos recusados (AF-35). O limite de 500 operações por lote é conferido nos dois (`conferirTamanhoDoLote`).
- **Regras que não exigem o lote completo.** A venda não exige `Estoques` nem `Resumos` no mesmo lote, `resumoDaOperacao` confere só a contagem, e os mapas aninhados não são verificados. O §5.5 só exige `Uso/{mês}` e a auditoria e deixa a coerência para o `audit:invariantes`, por causa do limite de acessos. O caso mais forte, `Versoes`, entrou no AF-15.
- **O convite cria a conta antes de validar o convite.** É consequência das regras: só o e-mail convidado consegue ler o convite. A F12-T05 revê isso junto com a D-90 (Q-34).
- **Fuso horário.** O resumo usa o fuso da loja, e o filtro usa o do aparelho. Está correto e não tem efeito com uma única localidade.

## 5. Pontos analisados e descartados

Não reabra estes pontos sem um fato novo:

- **`ListaVirtualizada` chamando `getComputedStyle` a cada rolagem:** falso. Roda só ao montar (`encontrarAncestralRolavel`, no efeito).
- **Relógio adiantado estragando a marca de sincronização:** só no caso de borda de coleção vazia na primeira carga.
- **Custo no `ProdutoFormModal` sem `custo.ver`:** com os papéis atuais, quem tem `catalogo.gerir` também tem `custo.ver`, e a edição só grava custo com `veCusto`.
- **Margem com `toFixed` no `CartaoDoProduto`:** é formatação de porcentagem na tela, não cálculo de dinheiro.
- **`usePodeOpcional` criando uma store por render:** só acontece fora do provider e não tem efeito prático.
- **Gestão de depósitos aberta ao gerente:** é só interface; as regras negam a gravação.
- **`regraDeDocumentoV2` lendo `origemNome`:** o `regraNome` não é gravado na venda v2.
- **Versão `f8bf8f0…` do Hosting no `06-revisao-seguranca.md`:** é a versão em que o App Check foi publicado (R-0175 e R-0176), não um erro.
- **Convite sem conferir o limite de membros:** as regras conferem no aceite (`membroGravado`); o convite não é um cadastro contado.
- **Falta de aviso de conexão na edição e no cancelamento:** a exigência de conexão (D-20) é cumprida pela transação de `operarNaVenda`. Falta só o aviso prévio, que a F12-T04 pode dar junto com o só leitura.
- **`ErrosApp` gravável por qualquer conta logada:** com o cadastro público desligado, só contas reais existem.
- **`soAdmin` contra a D-47:** `admin` é a marcação da plataforma (D-57), não um papel de empresa.
- **Junção dos repositórios por spread em `composicao.ts`:** não há colisão de nomes.
- **`salvarMembro` somando 1 ao uso numa falha de leitura:** as regras recalculam a diferença pelo documento real; o efeito é um lote recusado, não um contador errado.
- **Ficaram fora por impacto baixo ou por não terem sido confirmados:**
  - recursos fixos no `PlanoFormModal`;
  - `testeAte` sem `situacao` em `alterarPlanoEmpresa`;
  - troca de situação sem confirmação no painel do admin (reversível pelo mesmo campo);
  - toasts fora da rota de convite;
  - recarga dupla no histórico.

## 6. Rastreabilidade

| Tarefa | Achados |
|---|---|
| F11-T01 | AF-01 |
| F11-T02 | AF-02 |
| F11-T03 | AF-03 |
| F11-T04 | AF-04, AF-05 |
| F11-T05 | AF-06 |
| F11-T06 | AF-07, AF-38 |
| F11-T07 | AF-08, AF-09, AF-10 |
| F11-T08 | AF-11 |
| F11-T09 | AF-13 |
| F12-T01 | AF-14 |
| F12-T02 | AF-15 |
| F12-T03 | AF-16 |
| F12-T04 | AF-17, AF-18 |
| F12-T05 | AF-19 |
| F12-T06 | AF-12, AF-20, AF-21 |
| F12-T07 | AF-22, AF-23, AF-24 |
| F13-T01 a T07 | AF-25, AF-27, AF-34; partes do AF-32 e do AF-33 |
| F14-T01 | AF-26 |
| F14-T02 | AF-29, AF-48 |
| F14-T03 | AF-28, AF-49 |
| F14-T04 | AF-30, AF-50 |
| F14-T05 | AF-31, AF-51 |
| F14-T06 | AF-32, AF-52 |
| F14-T07 | AF-33, AF-53 |
| F15-T01 | AF-35 |
| F15-T02 | AF-36, AF-55, AF-56 |
| F15-T03 | AF-37, AF-54, AF-57, AF-58 |
| F15-T04 | AF-39, AF-40, AF-42 a AF-47, AF-59 |
| F15-T05.b | AF-60, AF-61, AF-68 |
| F15-T05.c | AF-62, AF-63 |
| F15-T05.d | AF-64 a AF-67, AF-69, AF-70 |
| F15-T05.e | AF-71, AF-72 |
| F15-T05.f | AF-73, AF-74 |
| F15-T05.g | AF-76 a AF-78 |
| F15-T05.h | AF-75 |
| F15-T05.i | AF-41, AF-79, AF-80 e a conferência de todos (DoD-29) |

## 7. Fechamento (2026-12-31, F15-T05.i, R-0270)

Um achado por linha: a tarefa e a entrada que o fecharam, e o teste ou a decisão que o prova (DoD-29). Um script conferiu que cada teste e cada entrada citados existem. **Todos estão fechados, menos dois restos:**
- **AF-71:** a leitura do estoque de outra loja da mesma empresa espera a resposta da Q-40;
- **AF-78:** faltam o teste com leitor de tela, que vai na UAT (F15-T06), e os textos dos Termos e da Política (Q-41).

| Achado | Tarefa | Entrada | Fechado por |
|---|---|---|---|
| AF-01 | F11-T01 | R-0185 | `tests/rules/v2/restauracao.test.ts`; `tests/integracao/correcoesF11.test.ts`; D-87 |
| AF-02 | F11-T02 | R-0198 | `tests/integracao/correcoesF11Estoque.test.ts`; D-88 |
| AF-03 | F11-T03 | R-0186 | `src/modulos/vendas/ui/vendasPendentes.test.ts` |
| AF-04 | F11-T04 | R-0187, R-0189 | `src/modulos/vendas/dominio/edicao/edicaoV2Legado.test.ts` |
| AF-05 | F11-T04 | R-0189 | `src/modulos/vendas/ui/historico/editar/EditarVendaModal.correcoes.test.tsx` |
| AF-06 | F11-T05 | R-0195 | `src/plataforma/infra/sync/sincronizacaoIncremental.test.ts` |
| AF-07 | F11-T06 | R-0190 | `src/modulos/vendas/dominio/semRegra.test.ts`; `tests/unidade/diferencial/semRegra.test.ts` |
| AF-08 | F11-T07 | R-0199 | `src/modulos/estoque/infra/exclusaoDoDepositoV2.test.ts`; D-95 e D-96 |
| AF-09 | F11-T07 | R-0197 | `tests/unidade/empresaV2.test.ts`; `scripts/admin/empresa.test.ts` |
| AF-10 | F11-T07 | R-0196 | `tests/unidade/catalogoV2.test.ts` |
| AF-11 | F11-T08 | R-0192, R-0193 | `src/app/recarga.test.ts`; `tests/e2e/shell.spec.ts` |
| AF-12 | F12-T06 | R-0207 | `tests/integracao/usuario.test.ts` |
| AF-13 | F11-T09 | R-0194 | `scripts/build/versao.test.ts`; `src/app/gates/VersionGate.test.tsx`; D-86 |
| AF-14 | F12-T01 | R-0203 | `tests/rules/v2/lojas.test.ts`; D-89 |
| AF-15 | F12-T02 | R-0202 | `tests/rules/v2/conferencia.test.ts` |
| AF-16 | F12-T03 | R-0204 | `src/modulos/equipe/aplicacao/salvarMembro.test.ts`; `tests/rules/v2/equipe.test.ts`; D-93 |
| AF-17 | F12-T04 | R-0206 | `tests/e2e/somenteLeitura.spec.ts`; O resto foi o AF-66 |
| AF-18 | F12-T04 | R-0206 | `src/app/acompanharMembro.test.ts` |
| AF-19 | F12-T05 | R-0208 | `tests/e2e/convite.spec.ts`; `tests/rules/v2/conviteAceite.test.ts`; D-90 |
| AF-20 | F12-T06 | R-0207 | `tests/e2e/acessoDaPlataforma.spec.ts` |
| AF-21 | F12-T06 | R-0207 | `src/app/gates/EmpresaLojaGate.test.tsx` |
| AF-22 | F12-T07 | R-0205 | `src/plataforma/infra/errosApp/repositorio.test.ts` |
| AF-23 | F12-T07 | R-0205 | `scripts/rules/regras.test.ts` |
| AF-24 | F12-T07 | R-0205 | `tests/rules/v2/equipeDaLoja.test.ts`; `tests/e2e/equipeDaLoja.spec.ts`; D-94 |
| AF-25 | F13-T01 a T07 | R-0213 a R-0219 | `tests/unidade/vendasV2.test.ts`; `src/modulos/vendas/infra/vendaDoHistorico.test.ts`; D-97 |
| AF-26 | F14-T01 | R-0224 | `src/plataforma/infra/leituraConferida.test.ts`; `src/plataforma/infra/esquemas/formato.test.ts`; D-100 |
| AF-27 | F13-T05 | R-0217 | `src/modulos/vendas/ui/carrinho.test.ts`; `tests/integracao/casosDeUso.test.ts` |
| AF-28 | F14-T03 | R-0231 a R-0234 | `tests/integracao/limites.test.ts`; `tests/e2e/limites.spec.ts`; D-102 |
| AF-29 | F14-T02 | R-0226 a R-0230 | `tests/extensao/extensao.test.tsx`; `src/app/composicao.test.ts` |
| AF-30 | F14-T04 | R-0235 a R-0239 | `tests/e2e/custoDeLeituras.spec.ts`; D-91 e D-105 |
| AF-31 | F14-T05 | R-0240 a R-0242 | `tests/integracao/falhasDeLeitura.test.ts`; O resto foi o AF-62 |
| AF-32 | F13-T04, F14-T06 | R-0216, R-0243 a R-0246 | `src/modulos/catalogo/dominio/disponibilidade.test.ts`; `tests/extensao/importacaoDePlanilha.test.ts`; D-101 e D-103 |
| AF-33 | F13-T07, F14-T07 | R-0219, R-0247 a R-0250 | `tests/unidade/vendasPorPortas.test.ts`; `src/modulos/catalogo/aplicacao/produtos.test.ts`; D-104; O resto foi o AF-75 |
| AF-34 | F13-T07 | R-0219 | `npm run knip`, sem a máscara, no CI |
| AF-35 | F15-T01 | R-0252, R-0253 | `tests/integracao/contrato.test.ts`; `tests/integracao/fluxosRecusados.test.ts`; D-106 |
| AF-36 | F15-T02 | R-0254 a R-0256 | `scripts/audit/tudo.test.ts`; `tests/integracao/exportacao.test.ts`; D-106 |
| AF-37 | F15-T03 | R-0257 a R-0260 | `tests/e2e/acessibilidadeDasJanelas.spec.ts`; `tests/e2e/teclado.spec.ts`; D-106 |
| AF-38 | F11-T06 | R-0190 | `src/modulos/relatorios/dominio/resumoDoDia.test.ts` |
| AF-39 | F15-T04 | R-0261 | D-92; Documento: texto devolvido |
| AF-40 | F15-T04 | R-0261 | Documento: entrada de correção |
| AF-41 | F15-T05.i | R-0270 | Documento: `05-relatorio-final.md` refeito |
| AF-42 | F15-T04 | R-0261 | Documento: plano |
| AF-43 | F15-T04, F15-T05.i | R-0261, R-0270 | Documento: revisão de segurança |
| AF-44 | F15-T04 | R-0261 | Documento: modelo de dados |
| AF-45 | F15-T04 | R-0261 | Documento: matriz, com cada teste citado conferido por busca |
| AF-46 | F15-T04 | R-0261 | Documento: MAPA, com cada destino conferido por busca |
| AF-47 | F15-T04 | R-0261 | Documento: diagnóstico e AGENTS |
| AF-48 | F14-T02 | R-0225 | `src/plataforma/tenancy/caminhos.test.ts`; `tests/unidade/adminV2.test.ts` |
| AF-49 | F14-T03 | R-0231 | `tests/rules/v2/usoDoPlano.test.ts`; D-102 |
| AF-50 | F14-T04 | R-0235, R-0237, R-0238 | `src/modulos/vendas/infra/consultaVendasV2.test.ts`; `tests/e2e/custoDeLeituras.spec.ts`; D-105 |
| AF-51 | F14-T05 | R-0240 a R-0242 | `tests/integracao/falhasDeLeitura.test.ts`; `tests/unidade/adminV2.test.ts`; O resto foi o AF-62 |
| AF-52 | F14-T06 | R-0243 | `src/modulos/vendas/dominio/registrosDeVendas.test.ts`; `tests/extensao/edicaoV2.test.ts` |
| AF-53 | F14-T07 | R-0247, R-0250 | `src/plataforma/infra/empresaGravada.test.ts`; `tests/unidade/vendasPorPortas.test.ts`; D-104 |
| AF-54 | F15-T03 | R-0257 | `tests/e2e/produtos.spec.ts` |
| AF-55 | F15-T02 | R-0256 | `tests/integracao/empresaPorScript.test.ts` |
| AF-56 | F15-T02 | R-0255 | `tests/integracao/exportacao.test.ts` |
| AF-57 | F15-T03 | R-0258 | `tests/e2e/produtos.spec.ts` |
| AF-58 | F15-T03 | R-0260 | `tests/e2e/acessibilidadeDasJanelas.spec.ts`; O degradê dos três botões principais espera a Q-39 |
| AF-59 | F15-T04 | R-0261 | Documento: checklist e modelo de dados |
| AF-60 | F15-T05.b | R-0263 | `src/modulos/vendas/dominio/edicao/edicaoV2Legado.test.ts` |
| AF-61 | F15-T05.b | R-0263 | `src/modulos/estoque/ui/slots/SlotDefinirEstoque.test.tsx`; `src/modulos/vendas/ui/historico/editar/EditarVendaModal.correcoes.test.tsx` |
| AF-62 | F15-T05.c | R-0264 | `tests/integracao/falhasDeLeitura.test.ts`; `src/plataforma/infra/leituraFirestore.test.ts` |
| AF-63 | F15-T05.c | R-0264 | `src/modulos/vendas/infra/consultaVendasV2.test.ts`; `tests/e2e/custoDeLeituras.spec.ts` |
| AF-64 | F15-T05.d | R-0265 | `tests/e2e/appInstalado.spec.ts` |
| AF-65 | F15-T05.d | R-0265 | `tests/e2e/appInstalado.spec.ts` |
| AF-66 | F15-T05.d | R-0265 | `tests/e2e/somenteLeitura.spec.ts`; `src/app/acompanharSituacao.test.ts` |
| AF-67 | F15-T05.d | R-0265 | `tests/e2e/falhasDeTela.spec.ts` |
| AF-68 | F15-T05.b | R-0263 | `tests/e2e/pdv.spec.ts`; `src/modulos/vendas/ui/vendasPendentes.test.ts` |
| AF-69 | F15-T05.d | R-0265 | `tests/e2e/fase8.spec.ts`; `src/modulos/vendas/ui/historico/editar/EditarVendaModal.test.tsx` |
| AF-70 | F15-T05.d | R-0265 | `tests/e2e/trocaDeLoja.spec.ts` |
| AF-71 | F15-T05.e | R-0266 | `tests/rules/v2/conferencia.test.ts`; `src/modulos/estoque/infra/repositoriosV2.test.ts`; **Aberto** só na leitura do estoque de outra loja, que espera a Q-40 e não tem efeito com uma loja só |
| AF-72 | F15-T05.e | R-0266 | `scripts/audit/lib/auditoria.test.ts`; `tests/unidade/coberturaDasRegras.test.ts` |
| AF-73 | F15-T05.f | R-0267 | `scripts/ops/versao-minima.test.ts`; `scripts/ops/lib/pastas.test.ts` |
| AF-74 | F15-T05.f | R-0267 | `src/modulos/empresa/dominio/exportacao.test.ts` |
| AF-75 | F15-T05.h | R-0269 | `src/modulos/empresa/aplicacao/lojas.test.ts`; `tests/integracao/limites.test.ts` |
| AF-76 | F15-T05.g | R-0268 | `src/modulos/estoque/infra/eventosDoEstoqueV2.test.ts`; `src/modulos/vendas/dominio/checkout/checkoutV2.test.ts`; D-107 e D-108 |
| AF-77 | F15-T05.g | R-0268 | Código removido; `npm run knip` e uma busca |
| AF-78 | F15-T05.g | R-0268 | `src/plataforma/infra/repositorioBaseV2.test.ts`; `src/modulos/empresa/ui/TelaDaEmpresa.test.tsx`; D-107 e D-109; **Aberto** no teste com leitor de tela, que vai na UAT (F15-T06), e nos textos dos termos (Q-41) |
| AF-79 | F15-T05.i | R-0270 | `src/plataforma/ui/componentes/ConfirmDialog.test.tsx`; Documentos, e a restauração completa ensaiada |
| AF-80 | F15-T05.i | R-0270 | `tests/rules/v2/autoria.test.ts`; `tests/rules/v2/isolamento.test.ts` |
