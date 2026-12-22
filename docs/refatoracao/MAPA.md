# Mapa de rastreabilidade (código antigo → nova estrutura)

**Para que serve:** saber, para cada trecho do código antigo, para onde ele foi, em que tarefa e em qual registro. Com isso dá para responder:
- "Onde foi parar aquela função?"
- "Este bug existia antes?"
- "Qual commit mexeu nisso?"

**Como ler**
- **Origem:** `arquivo:linhas` no commit **`e08771e`**, o baseline em produção. Para ver o código original, use `git show e08771e:<arquivo>`.
  - As faixas vão do início de uma função até a linha anterior à próxima. Podem incluir o comentário de cabeçalho da função seguinte.
- **Destino:** caminho planejado na arquitetura-alvo ([02-plano.md](02-plano.md) §4.2). Ele pode ser ajustado durante a execução; o ajuste fica registrado.
  - **Multiempresa (D-25, D-56):** todo destino em `infra/` recebe os caminhos de `plataforma/tenancy/caminhos.ts`, já separados por empresa e loja (F3-T08). Nenhum destino monta caminho próprio.
  - **Estrutura modular (D-62, R-0009):** as linhas abaixo foram escritas com as pastas do plano anterior. Vale a tabela de equivalência a seguir, e cada tarefa grava o destino real quando mover o trecho.
  - **API pública (D-72, R-0011):** um destino dentro de `modulos/<x>/` é interno ao módulo. Os outros módulos o usam só pelo `modulos/<x>/publico/`.
- **Status:**
  - `planejado`
  - `em andamento`
  - `migrado (R-nnnn)`: o código novo está em uso
  - `removido (R-nnnn)`: o trecho antigo foi apagado
  - `descartado (R-nnnn)`: código morto ou comportamento substituído por decisão

**Como manter:** a tarefa que move um trecho atualiza a linha correspondente (destino real, status e registro) **no mesmo commit**. Um trecho dividido em vários destinos ganha uma linha por destino.

**Equivalência das pastas (R-0009, D-62)**

Os destinos abaixo começam por `src/`. "Dono" é o módulo que cuida daquele assunto (plano §4.2).

| Destino escrito nas linhas abaixo | Destino na estrutura modular |
|---|---|
| `app/*` | `app/*`, sem mudança. O `app/` ganha `modulos.ts` e `composicao.ts` |
| `app/layout/LojaSelector` | `app/layout/SeletorEmpresaLoja` |
| `shared/lib/` (`money`, `dates`, `text`, `sort`, `ids`, `result`) | `plataforma/dominio/` (`dinheiro`, `datas`, `texto`, `ordenacao`, `ids`, `result`) |
| `shared/lib/imagem/` | `modulos/catalogo/infra/imagem/` |
| `shared/config/*` | `plataforma/config/*`. As chaves locais (`storageKeys`) vão para `plataforma/infra`; a lista de formas de pagamento vira o registro de `modulos/pagamentos` |
| `shared/ui/*`, `shared/hooks/*`, `shared/styles/*` | `plataforma/ui/` |
| `domain/common` | `plataforma/dominio` |
| `domain/acesso` | `plataforma/acesso` |
| `domain/catalogo`, `domain/estoque`, `domain/precificacao`, `domain/promocoes`, `domain/pagamentos` | `modulos/<mesmo nome>/dominio` |
| `domain/checkout`, `domain/vendas` | `modulos/vendas/dominio` (o checkout em `dominio/checkout`) |
| `data/firebase/client.ts`, `data/firebase/errors.ts` | `plataforma/infra/firebase/` |
| `data/firebase/caminhos.ts` | `plataforma/tenancy/caminhos.ts` |
| `data/auth` | `plataforma/infra/auth` |
| `data/schemas`, `data/mappers` | `modulos/<dono da coleção>/infra/` |
| `data/repositories` (a base) | `plataforma/infra/RepositorioBase` |
| `data/repositories/<agregado>` | `modulos/<dono>/infra/` |
| `data/use-cases/<caso>` | `modulos/<dono>/aplicacao/`: vendas (registrar, editar, cancelar); estoque (ajustar, definir, repor, transferir, depósito padrão, excluir depósito); catalogo (salvar produto); precificacao (salvar regra); promocoes (salvar promoção); pagamentos (salvar formas de pagamento) |
| `data/audit` | `plataforma/eventos` e `plataforma/infra/RepositorioBase` |
| `data/imagens` | `modulos/catalogo/infra/` |
| `data/sync`, `state/sync` | `plataforma/infra/sync` |
| `state/sessao` | `plataforma/aplicacao` (contexto da sessão), montado pela raiz de composição da sessão em `app/composicao.ts` (D-72). A origem atual vai para a store de `modulos/origens/ui` (F4-T01). R-0074: porta `Participacoes` (`plataforma/aplicacao/participacoes.ts`), adaptador v1 (`plataforma/infra/participacoes/v1.ts`) e store da sessão (`plataforma/ui/sessao/`: conta, contexto e ator; `useSessao` e `usePode`); R-0125/R-0137: adaptador v2 (`plataforma/infra/participacoes/v2.ts`) e saída de `participacoes/v1.ts` |
| `state/<assunto>` (catálogo, preços, estoque, vendas e carrinho) | `modulos/<dono>/ui/`; o carrinho fica em `modulos/vendas/ui` |
| `features/auth`, `features/equipe` | `modulos/equipe/ui` |
| `features/pdv`, `features/vendas` | `modulos/vendas/ui` |
| `features/catalogo` | `modulos/catalogo/ui` (produtos, categorias e coleções) e `modulos/estoque/ui` (estoque e depósitos) |
| `features/precos` | `modulos/precificacao/ui`, `modulos/promocoes/ui` e `modulos/pagamentos/ui` |
| `features/origens` | `modulos/origens/ui` |
| `features/lojas` | `app/layout/SeletorEmpresaLoja` |
| `features/gestao` | `modulos/empresa/ui` |
| `features/plataforma` | `modulos/admin/ui` |

---

## Serviços

### `src/services/firebase.js` (22 linhas)

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 1-22 | Configuração escrita no código, `getFirestore` sem cache, `getStorage` sem uso, `getAuth` | `src/plataforma/infra/firebase/cliente.ts` + `.env.*` + `src/plataforma/config/{ambiente.ts,ambienteAtual.ts}` | F0-T04, F0-T09, F3-T01, F10-T02 | concluído (R-0015, R-0028, R-0058, R-0098, R-0178: convertido para TS strict `allowJs: false`) |
| (não existe) | Caminhos do Firestore por empresa e loja. Hoje os nomes das coleções estão escritos em cada chamada de `firestoreService.js` | `src/plataforma/tenancy/caminhos.ts` (`criarCaminhos`, layouts `raiz` e `empresas`), `src/plataforma/registros/colecoes.ts` (declarações), `src/modulos/*/modulo.dados.ts` (as coleções de cada módulo) e `src/app/modulos.ts` (`COLECOES_DECLARADAS`) | F3-T08, F3-T03, F6-T02 | concluído (R-0059: construtor e declarações prontos. R-0062: as declarações e as chaves de cada módulo foram para `src/modulos/<m>/colecoes.ts`; R-0116: a fachada saiu e nenhum nome de coleção fica fora das declarações; R-0137: layout `empresas` como único layout do app) |
| (não existe) | Gravações espalhadas: cada função da fachada monta o próprio `writeBatch`, `runTransaction` ou `updateDoc`, com leitura de rede antes de gravar (A6) | Porta `UnidadeDeTrabalho` (`src/plataforma/aplicacao/unidadeDeTrabalho.ts`), adaptadores Firestore e memória (`src/plataforma/infra/unidadeDeTrabalho/`), portas comuns (`src/plataforma/aplicacao/{portas,armazenamentoLocal}.ts`), `src/plataforma/infra/{adaptadores,fonteDeDados}.ts` e raiz de composição (`src/app/composicao.ts`, `src/app/composicao.firebase.ts`) | F3-T09, F3-T04, F6-T02 | concluído (R-0060, R-0065–R-0069, R-0123, R-0137: toda gravação passa pela Unidade de Trabalho v2) |
| (não existe) | Leitura e cadastros repetidos em cada função da fachada (`onSnapshot`, `addDoc`, `updateDoc` e os metadados `criadoEm`, `atualizadoPor`, `excluido`…) | Porta `Leitor` (`src/plataforma/infra/leitura.ts`, Firestore e memória), repositório base `src/plataforma/infra/repositorioBaseV2.ts` (antes `repositorioBaseV1.ts`), `src/modulos/<m>/colecoes.ts`, `src/modulos/<m>/infra/repositoriosV2.ts` (antes `repositorios.ts`) e `criarSessao` em `src/app/composicao.ts` | F3-T03, F6-T02 | concluído (R-0062 v1; R-0137: troca pelos repositórios v2 e saída de `repositorioBaseV1.ts` e dos `repositorios.ts` v1) |
| (não existe) | Eventos de domínio e pontos de extensão do lote: hoje cada gravação escreve o próprio `historicoLogs` e nada reage a uma venda | `src/plataforma/dominio/eventos.ts`, `src/plataforma/eventos/registros.ts`, `src/modulos/{vendas,estoque}/dominio/eventos.ts`, `src/modulos/vendas/aplicacao/contribuidores.ts`, `src/modulos/relatorios/` e os registros em `src/app/composicao.ts` | F3-T10, F3-T04, F6-T10 | concluído (R-0064, R-0123, R-0128, R-0137: eventos em `Auditoria` e contribuidor de `Resumos` ativos no lote v2) |
| (não existe) | Erros do Firebase mostrados crus nas telas (`"Erro ao …: " + err.message`, 32 pontos e o login) | `src/plataforma/dominio/erros.ts` (`Result`, `ErroApp`), `src/plataforma/infra/firebase/erros.ts` (`erroDoFirebase`) e `src/plataforma/i18n/erros.ts` (textos via `t()`) | F3-T01, F3-T05, F4-T07, F5-T08 | concluído (R-0058, R-0070, R-0090, R-0116: `src/services/erros.ts` removido; telas usam `Result` e `t()`) |
| (não existe) | Controle dos erros já enviados ao `ErrosApp` numa chave do aparelho sem conta, empresa e loja (`crodiloja_erros_enviados`, AF-22) | `chaveDosEnviados` em `src/plataforma/infra/errosApp/repositorio.ts`: `erros:{uid}:{empresa}:{loja}:enviados`, ou `erros:{uid}:enviados` sem loja; a chave antiga é apagada | F8-T08, F12-T07 | concluído (R-0205; AGENTS §2.13) |

### `src/services/firestoreService.js` (1376 linhas)

**Fachada (F3, R-0011):** até a F5-T08, este arquivo continua existindo com as mesmas assinaturas, para as telas antigas, e passa a chamar os casos de uso novos. As linhas abaixo dizem para onde vai a lógica de cada trecho. O arquivo sai na F5-T08. **R-0116: removido** (sobravam só o `restoreDeletedDocument`, sem uso, e o reexport do `mensagemParaTela`).

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 19-27 | `getAuditActor` | `src/plataforma/infra/v1.ts` (`autorV1`), com a conta vinda da porta `Autenticacao` (`AdaptadoresDoApp.autenticacao`, `src/app/composicao.firebase.ts`) | F3-T02, F3-T03, F3-T05 | migrado (R-0062: os repositórios usam `autorV1`; a cópia na fachada serve só a estoque e vendas até a F3-T04. R-0068: saiu da fachada. R-0070: a conta vem da porta do Auth) |
| 28-42 | `buildLogEntry` (`historicoLogs` com relógio do cliente) | `src/plataforma/infra/v1.ts` (`entradaDeLogV1`) e `src/plataforma/infra/repositorioBaseV1.ts` (histórico de cada gravação, relógio pela porta `Relogio`); depois, `Auditoria` com `request.time` | F3-T03, F3-T10, M013 | migrado (R-0062: os cadastros gravam pelo repositório base; a cópia na fachada serve só a estoque e vendas até a F3-T04. R-0068: saiu da fachada; todo histórico sai do repositório base ou de um evento. R-0071: cada entrada leva `appVersao`) |
| 43-51 | `attachDeletedMetadata` | `src/plataforma/infra/v1.ts` (`listaComExcluidosV1`, igual no teste diferencial) e, para o código novo, a exclusão lógica do `RepositorioBase` | F3-T02, F3-T03 | migrado (R-0062: os `ouvirParaTelaV1` dos repositórios a usam; a função saiu da fachada) |
| 68-1272 (os 9 `subscribe*`) | Erro de listener: `callback([])` ou `callback({})` em silêncio (**M8**) | `onError` do assinante (F1-T08); porta `Leitor` (`src/plataforma/infra/leitura.ts`) e `ouvirComEstado` (carregando, pronto e erro) nos `ouvir` dos repositórios | F1-T08, F3-T03, F4-T01 | migrado (R-0033: o erro chama `onError` e não troca os dados já entregues por lista vazia. R-0062: os 9 `subscribe*` delegam ao `ouvirParaTelaV1` dos repositórios, com o erro traduzido no `onError`; as stores da F4-T01 usam o `ouvir`. R-0075: os 9 `subscribe*` saíram da fachada; um listener por coleção liga as stores da sessão em `src/app/colecoesDaSessao.ts` (`ligarColecoes`), com o mesmo aviso no console e o erro original para o shell; o teste foi para `src/app/colecoesDaSessao.test.ts`) |
| 52-67 | `restoreDeletedDocument` (sem uso na interface) | `src/plataforma/infra/repositorioBaseV1.ts` (`restaurar`; só para admin a partir da F6) | F3-T03 | migrado (R-0062: a fachada acha o repositório pelo caminho da coleção); R-0116: saiu com a fachada; o `restaurar` do repositório base continua, para o admin da F6 |
| 68-134 | Categorias: subscribe, add, update, delete | `src/modulos/catalogo/infra/repositorios.ts` (`categorias`) + `mapperV1.ts` | F3-T02, F3-T03, M003 | migrado (R-0062; o nome antigo no log vem do cache do aparelho quando a tela não o passa); R-0114: saiu da fachada; as telas recebem os repositórios pelo `ProvedorDoCatalogo` e o `ProvedorDoEstoque` |
| 135-204 | Coleções: CRUD e 3 aliases (`addColecao`…) | `src/modulos/catalogo/infra/repositorios.ts` (`colecoes`, o mesmo repositório das categorias) | F3-T03, F0-T13 | migrado (R-0028: aliases removidos; R-0062); R-0114: saiu da fachada; as telas recebem os repositórios pelo `ProvedorDoCatalogo` e o `ProvedorDoEstoque` |
| 207-295 | Eventos/Origens: CRUD, `setEventDeposit` e 5 aliases | `src/modulos/origens/infra/repositoriosV2.ts` (antes `repositorios.ts`) | F3-T03, M004, F6-T02 | concluído (R-0028: aliases removidos; R-0062 v1; R-0114: pelo `ProvedorDoEstoque`; R-0126/R-0137: em `Empresas/{e}/Lojas/{l}/Origens` via `repositoriosV2.ts`) |
| 298-389 | Depósitos: subscribe (padrão primeiro), add, update, delete | `src/modulos/estoque/infra/repositoriosV2.ts` (`depositos`, `depositos.excluir`) + `casosDeUso.estoque.{definirDepositoPadrao,transferir}` (`A3`) | F3-T03, F3-T04, F6-T02, F7-T07 | concluído (R-0062 v1; R-0069; R-0130/R-0137: `repositoriosV2.ts` em `Configuracoes/estoque.depositoPadraoId`; R-0148: exclusão com saldo exige zerar ou transferir e atualiza padrão no lote) |
| 390-424 | `subscribeProducts` (normalização de `Nome`, `colecao` e fallbacks de foto) | `src/modulos/catalogo/infra/mapperV1.ts` (`produtoParaTelaV1` para as telas antigas, `produtoDeV1` para o código novo) + repositório de produtos | F3-T02, F3-T03 | migrado (R-0061: mapper pronto, igual ao de hoje no teste diferencial `tests/unidade/normalizacoesV1.test.ts`; R-0062: `subscribeProducts` delega a `produtos.ouvirParaTelaV1`) |
| (não existe) | Mappers v1 das outras coleções: hoje a normalização está espalhada nos `subscribe*` e nas telas | Removidos de `src/` na F10-T02 (`mapperV1.ts` e `plataforma/infra/v1.ts`); o app opera apenas sobre os esquemas/mappers v2, e a conversão v1 fica restrita a `scripts/migrations/` (DoD-04) | F3-T02, F3-T03, F6-T02, F10-T02 | removido (R-0061, R-0137, R-0178: mappers v1 e `plataforma/infra/v1.ts` removidos de `src/`) |
| 425-467 | `addProduct` | `src/modulos/catalogo/infra/repositoriosV2.ts` (`produtos.criar`) | F3-T03, F6-T02, F7-T08 | concluído (R-0062 v1; R-0114: `ProvedorDoCatalogo`; R-0130/R-0137: layout v2 com `Versoes/1` e `ProdutosCustos`; R-0149/R-0152: formulário novo sem estoque absoluto `A4` via slots) |
| 468-544 | `updateProduct` (gravava estoque absoluto, **A4**; diff para o log) | `src/modulos/catalogo/infra/repositoriosV2.ts` (`produtos.atualizar`, sem estoque, + `Produtos/{id}/Versoes`) | F3-T03, F6-T02, F7-T08, F11-T07 | concluído (R-0062 v1; R-0114: `ProvedorDoCatalogo`; R-0130/R-0137: v2 versionado; R-0149: removido delta/alteração de estoque em `produtos.atualizar`, `A4`; R-0196 (AF-10): a foto muda só pelo que o formulário mudou, e a versão que ele abriu recusa a gravação desatualizada) |
| 545-560 | `toggleProductActive` | `src/modulos/catalogo/infra/repositorios.ts` (`produtos.alternarAtivo`) | F3-T03 | migrado (R-0062); R-0114: saiu da fachada; as telas recebem o repositório ou o caso de uso pelos provedores do catálogo e do estoque |
| 561-590 | `updateProductStock` (`increment(n − atual)` com valor obsoleto, **M3**) | `src/modulos/estoque/aplicacao/estoqueV2.ts` (`definirEstoqueV2`, em transação no servidor) + `SlotDefinirEstoque.tsx` | F2-T07, F3-T04, F6-T02, F7-T07, F7-T08 | concluído (R-0045/R-0068 v1; R-0114; R-0130/R-0137: `definirEstoqueV2` transacional em `Estoques/{depositoId}`, sem M3; R-0148: telas v2; R-0149: atalho no slot `catalogo.produto.formulario`) |
| 591-645 | `adjustProductStock` (fallback com base legada, **A1**) | `src/modulos/estoque/aplicacao/ajustesDeEstoque.ts` (`ajustarEstoqueV1`, evento `EstoqueAjustado` AJUSTE) + `src/modulos/estoque/dominio/movimentosV1.ts` (`planejarAjusteV1`, para as telas novas) | F2-T07, F3-T04, M008 | migrado (R-0045: as escritas de hoje planejadas no domínio, com a base que a tela mostra. R-0068: caso de uso; sem a informação da entrada, lê o produto no cache do aparelho, não no servidor; A1 até a M008); R-0114: saiu da fachada; as telas recebem o repositório ou o caso de uso pelos provedores do catálogo e do estoque |
| 646-677 | `replenishStockBatch` (estoura acima de 500) | `src/modulos/estoque/aplicacao/ajustesDeEstoque.ts` (`reporEstoqueV1`: lotes ≤ 400, evento `EstoqueAjustado` REPOSICAO) + `src/modulos/estoque/dominio/movimentosV1.ts` (`planejarReposicaoV1`, para as telas novas) | F2-T07, F3-T04 | migrado (R-0045: as escritas de hoje planejadas no domínio. R-0068: caso de uso em lotes de até 400 itens; corrige o estouro acima de 500); R-0114: saiu da fachada; as telas recebem o repositório ou o caso de uso pelos provedores do catálogo e do estoque; R-0202 (F12-T02, AF-15): em `escreverOperacaoDeEstoque` (`src/modulos/estoque/aplicacao/estoqueV2.ts`), o primeiro movimento da operação leva o id dela, e os outros `{id}-{n}`, para a auditoria conferir o movimento no lote |
| 678-694 | `deleteProduct` | `src/modulos/catalogo/infra/repositorios.ts` (`produtos.excluir`, lógica) | F3-T03 | migrado (R-0062) |
| 695-715 | `subscribeSales` (todas as vendas; fallback vaza listener, **M8**) | `src/modulos/vendas/infra/consultaVendasV2.ts` (paginado por cursor) + `src/modulos/relatorios/` (`Resumos`) | F1-T08, F3-T03, F9-T02 | concluído (R-0033, R-0062, R-0167: listener irrestrito de `Vendas` removido; histórico paginado por cursor e KPIs via `Resumos`) |
| 716-789 | `createSale` (`getDoc` por item, base legada **A1**, sem offline **A6**) | `src/modulos/vendas/aplicacao/vendasV2.ts` (`registrarVendaV2`) + `checkoutV2.ts` + `src/modulos/estoque/aplicacao/estoqueV2.ts` | F2-T07, F3-T04, F6-T02, F7-T01, F7-T02 | concluído (R-0045/R-0065/R-0110/R-0136/R-0137; R-0143/R-0144: PDV grava `versaoMotor: checkout@2` em cascata D-31 sem sobrescrever desconto manual) |
| 790-889 | `updateSale` (sem recálculo **A9**; aceita venda cancelada **M2**) | `src/modulos/vendas/aplicacao/vendasV2.ts` (`editarVendaV2`) + `src/modulos/vendas/dominio/edicao/edicaoV2.ts` | F2-T07, F3-T04, F6-T02, F7-T04 | concluído (R-0045/R-0067/R-0112/R-0136/R-0137; R-0147: `edicaoV2` com leitura de `Versoes`, recálculo de taxa/forma `A9`, comissão na troca de origem e `S-03`/`S-04`) |
| 890-962 | `deleteSale` (estorno não idempotente, **M1**) | `src/modulos/vendas/aplicacao/vendasV2.ts` (`cancelarVendaV2`) + `src/modulos/vendas/dominio/registrosDeVendas.ts` | F1-T06, F2-T07, F3-T04, F6-T02, F7-T05 | concluído (R-0036/R-0066/R-0112/R-0136/R-0137; R-0145: ligado ao registro `status` da venda e estorno no depósito atual com testes DoD-26) |
| 963-995 | `getProductStock` (ignora o estoque implícito do padrão, **A2**) | `src/modulos/estoque/dominio/estoqueV1.ts` (`consultarEstoqueV1`) + `Estoques/{depositoId}` v2 (total real = soma dos depósitos, A2 corrigido) | F2-T07, F2-T10, M008, F7-T07 | concluído (R-0045, R-0056, R-0137, R-0148: total real somado dos depósitos v2) |
| 996-1083 | Regras de preço: subscribe, add, update, toggle, delete | `src/modulos/precificacao/infra/repositoriosV2.ts` (`id = origemId`, M4, + `Versoes/{n}`) | F3-T03, M009, F6-T02, F11-T01 | concluído (R-0062, R-0115, R-0127, R-0137: `RegrasPreco/{origemId}` versionada em v2; R-0185: criar sobre a regra excluída da origem restaura com o conteúdo novo, D-87) |
| 1084-1162 | `getEffectiveProductPriceDetails` e `getEffectiveProductPrice` | `src/modulos/precificacao/dominio/cadeiaDePreco.ts` (`resolverPrecoUnitario`, elos no registro `precificacao.elos`) | F2-T03, F2-T10 | concluído (R-0041, R-0052: removido do service; cópia literal em `tests/referencia/v1/precos.js`) |
| 1163-1258 | Promoções: subscribe (ativas primeiro), add, update, toggle, delete | `src/modulos/promocoes/infra/repositoriosV2.ts` (`Promocoes` + `Versoes/{n}`) | F3-T03, M010, F6-T02 | concluído (R-0062, R-0115, R-0127, R-0137: `Promocoes` versionadas em v2) |
| 1259-1292 | Formas de pagamento: subscribe e save (`merge:true` mistura o formato antigo e o novo) | `src/modulos/pagamentos/infra/repositoriosV2.ts` + `src/modulos/pagamentos/dominio/{configuracao,inicializacao}.ts` | F2-T05, F2-T14, F3-T03, M011, F6-T02 | concluído (R-0043, R-0050, R-0062, R-0115, R-0127, R-0137: `Configuracoes/formasPagamento` v2 versionada) |
| 1293-1375 | `calculateCartPromotions` | `src/modulos/promocoes/dominio/promocao.ts` (`promocoes.estrategias`) + `src/modulos/vendas/dominio/checkout/checkoutV2.ts` | F2-T04, F2-T10, F7-T01 | concluído (R-0042, R-0052, R-0143: motor `checkout@2` em cascata D-31; `checkout@1` preservado para histórico legado) |
| 1376 | Re-export de `storageService` | Removido (importar de `shared/lib/imagem`) | F3-T03 | removido (R-0114: o `convertImageToWebP` saiu da fachada) |

### `src/services/storageService.js` (88 linhas)

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 6-75 | `convertImageToWebP` | `src/plataforma/ui/imagem/converterParaWebp.ts` (`converterParaWebp`, `tamanhoLegivel`) | F2-T02, M007 | migrado (R-0114: o arquivo saiu; a miniatura fica para a M007) |
| 76-88 | `uploadProductImage` (devolve o dataURL) e `deleteProductImage` (vazia) | `data/imagens/ImageStore.ts` (adapter Firestore; Storage no futuro, D-21) | F3-T03 | removido (R-0028: sem uso; o `ImageStore` da F3-T03 nasce do zero) |

---

## Shell

### `src/main.jsx` (10 linhas; desde o R-0081, `src/app/main.tsx`)

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 1-10 | `createRoot` + `StrictMode` + `index.css` | `src/app/main.tsx` | F4-T02, F9-T04 | concluído (R-0015, R-0078, R-0081, R-0169: em TypeScript, com verificação do emulador e registro PWA) |

### `src/App.jsx` (281 linhas; desde o R-0081, `src/app/App.tsx` e `src/app/layout/AppShell.tsx`)

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 25-54 | 16 `useState` globais (dados das 9 coleções, sessão, tema, header) | Stores Zustand: sessão em `src/plataforma/ui/sessao/`; coleções e origem nos `ui/` dos módulos donos | F4-T01, F5-T08 | concluído (R-0074, R-0075, R-0097, R-0116: stores da sessão gerenciadas pelo `EmpresaLojaGate` e provedores dos módulos) |
| 55-82 | Tema: aplica `data-theme`, salva em `localStorage` e alterna | `src/app/providers/TemaProvider.tsx` e `tema.ts` | F4-T03, F9-T04 | concluído (R-0083, R-0169: `TemaProvider` + `<meta name="theme-color">` dinâmico) |
| 83-91 | `onAuthStateChanged` direto | porta `Autenticacao` (`src/plataforma/aplicacao/autenticacao.ts`, adaptador `src/plataforma/infra/auth/firebase.ts`) | F3-T05, F4-T02 | concluído (R-0070, R-0081: `autenticacao().observarConta` na raiz de composição) |
| 92-123 | 9 listeners sem filtro; **A5** em 97-102 (closure de `currentEventId`) | `src/app/useColecoesLigadas.ts` + `src/plataforma/infra/sync/sincronizacaoIncremental.ts` + `src/modulos/origens/ui/origemAtual.ts` | F1-T03, F1-T08, F4-T01, F9-T01, F9-T02, F11-T05 | concluído (R-0033, R-0034, R-0075, R-0076, R-0097, R-0117, R-0166, R-0167: sync incremental sem listener irrestrito de `Vendas`, A5/M8/M15 corrigidos; R-0195 (AF-06): na carga quente, a lista vem do cache do aparelho (`Leitor.ouvirColecaoNoCache`), a contagem é conferida com o delta em dia com o servidor (`Leitor.ouvirFiltrosComSincronia`) e os erros vão para o `ErrosApp`) |
| 124-172 | Detecção de celular deitado e header oculto | `shared/hooks/useMediaQuery.ts` + CSS do layout | F4-T05, F5-T03 | migrado (R-0081: o código foi, sem mudança, para `src/app/layout/AppShell.tsx`). R-0105: o hook existe (`src/plataforma/ui/hooks/useMediaQuery.ts`, com `useCelularDeitado` e `useTablet` pelas consultas de `MEDIAS` em `config/breakpoints.ts`); o shell passa a usá-lo na F5-T02.d. R-0106: o `AppShell` usa o `useCelularDeitado` (sem os ouvintes de `resize` e `orientationchange`) e o `AppShell.module.css`. Concluído |
| 173-179 | `handleTabChange` | `src/app/router.tsx` + `src/app/layout/AppShell.tsx` (`irParaSecao`) | F4-T02, F5-T08 | concluído (R-0078, R-0081, R-0116) |
| 180-281 | Render com abas `&&`, que desmontam a view (**M7**) | `src/app/router.tsx` + `src/app/layout/{AppShell.tsx,telasDasSecoes.ts}` + `src/app/AppDaConta.tsx` | F4-T02, F4-T04, F5-T08, F11-T08 | concluído (R-0078, R-0079, R-0081, R-0099, R-0116: seções lazy com `<Activity>`, M7 corrigido; R-0192 (AF-11): cada tela vem de `cargaSobDemanda` em `src/app/recarga.ts`, e o `precarregarTelas` de `telasDasSecoes.ts` baixa em segundo plano sem recarregar; só a tela aberta recarrega; R-0193: o caso E2E do SHELL-32 invertido) |

### `src/components/Navbar.jsx` (295 linhas; removido no R-0088, hoje `src/app/layout/Navbar.tsx` e `SeletorOrigem.tsx`)

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 17-34 | Props e `sortedEvents` | `app/layout/Navbar.tsx` + `app/layout/OrigemSelector.tsx` | F4-T05 | concluído (R-0088: `src/app/layout/Navbar.tsx` e `src/app/layout/SeletorOrigem.tsx`, em TypeScript; o tema vem do `useTema`) |
| 35-47 | `handleLogout` (`signOut` direto) | `src/app/sair.ts` (`sairComAviso`) + `confirmDialog` | F3-T05, F4-T05, F4-T06 | concluído (R-0070, R-0082, R-0088, R-0098: saída só sem envios pendentes, SHELL-31) |
| 48-295 | Render (estilos inline, abas, botão de origem) | `src/app/layout/{Navbar.tsx,Navbar.module.css,SeletorOrigem.tsx,SeletorOrigem.module.css}` | F5-T01, F5-T02, F8-T03, F9-T07 | concluído (R-0088, R-0095, R-0106, R-0161, R-0172: abas por registro e permissão, CSS Modules, WCAG 2.2 AA) |
| (não existe) | Versão do app ao lado do nome (SHELL-27), só com largura ≥ 900 px | `src/plataforma/config/versao.ts` (`VERSAO_DO_APP`) em `Navbar.tsx` | F0-T14, F5-T02 | concluído (R-0020, R-0106) |

### `src/components/Auth/LoginScreen.jsx` (230 linhas; removido no R-0089, hoje `src/modulos/equipe/ui/TelaDeLogin.tsx`)

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 6-43 | Estado e `handleLogin` (mapa de erros SHELL-24) | `src/modulos/equipe/ui/TelaDeLogin.tsx` + `src/plataforma/i18n/erros.ts` (`mensagemDoLogin`) + porta `Autenticacao` | F3-T05, F4-T05, F8-T11 | concluído (R-0070, R-0089, R-0160: login + "Esqueci minha senha") |
| 44-230 | Render | `src/modulos/equipe/ui/{TelaDeLogin.tsx,TelaDeLogin.module.css}` | F5-T02, F9-T07 | concluído (R-0089, R-0106, R-0172: CSS Modules, contraste e acessibilidade AA) |
| (não existe) | Versão do app no rodapé do login (SHELL-27) | `src/modulos/equipe/ui/TelaDeLogin.tsx`, com `VERSAO_DO_APP` | F0-T14, F4-T05 | concluído (R-0020, R-0089) |
| (não existe) | Invariantes da equipe (um titular ativo, loja com quem a administre), até a F12 conferidas só na `TelaDeEquipe.tsx` (AF-16) | Caso de uso `salvarMembroDaEquipe` (`src/modulos/equipe/aplicacao/salvarMembro.ts`) e `validarMudancaDoMembro`/`validarInvariantesDaEquipe` (`membros.ts`), na transação do `salvarMembro` do repositório v2; a tela só mostra o motivo | F8-T01, F12-T03 | concluído (R-0204: exatamente um titular, D-93, com as regras de `Membros` e `Convites` e o SHELL-33) |
| (não existe) | Modo somente leitura só em parte das telas (AF-17): PDV, edição e cancelamento de venda, Preços, Promoções e Formas ofereciam gravar com a empresa suspensa ou a loja encerrada | `usePodeOpcional(acao, true)` (ação e `soLeitura`) em `TelaDoPdv.tsx` e `FechamentoDaVenda.tsx` (`podeFinalizar`), `TelaDoHistorico.tsx` e `CartaoDaVenda.tsx` (botões opcionais), `AbaDeOrigens.tsx`/`CartaoDaRegra.tsx`, `AbaDePromocoes.tsx`/`CartaoDaPromocao.tsx` e `AbaDeFormas.tsx` (`fieldset` desligado) | F6-T02.b2, F8-T12, F12-T04 | concluído (R-0206; SHELL-35) |
| (não existe) | Sessão que não acompanhava o membro (AF-18): `atualizarAtor` sem chamador; papel e desativação só valiam ao recarregar | `acompanharMembro` (`src/app/acompanharMembro.ts`), ligado no `EmpresaLojaGate.tsx`, e `atorDoMembro` (`src/plataforma/infra/participacoes/v2.ts`) | F6-T02, F12-T04 | concluído (R-0206; SHELL-36) |
| (não existe) | Acesso da plataforma gravado só pelo "Acessar" do painel (AF-20): o admin entrava numa empresa de cliente pela URL ou pela última loja lembrada sem `AcessoDaPlataforma` | `criarAcessosDaPlataforma` (`src/app/acessosDaPlataforma.ts`, ligado em `composicaoF8.ts` e usado pelo painel), `entrarNaLoja` com `acesso.motivoNecessario` e `TelaDoMotivo` (`src/app/gates/TelasDoGate.tsx`) no `EmpresaLojaGate.tsx` | F8-T12, F12-T06 | concluído (R-0207; SHELL-37) |
| (não existe) | `entrarNaLoja` em `src/app/composicao.ts` (lojas da conta, ator, situação e fuso), que seguia em frente quando a leitura da empresa falhava, e o gate com uma tela genérica para qualquer falha (AF-21) | `criarEntradaNaLoja` (`src/app/entradaNaLoja.ts`, separado de `composicao.ts`), que devolve a falha da leitura, e o `EmpresaLojaGate.tsx` com o motivo da negação, "Escolher outra loja" e "Não foi possível abrir a loja" com o motivo | F4-T06.a, F6-T02.f, F12-T06 | concluído (R-0207; SHELL-37) |
| (não existe) | `Usuarios/{uid}` gravado em dois lugares (AF-12): `salvarUltimoContexto` em `src/plataforma/infra/fonteDeDados.ts`, sem a `UnidadeDeTrabalho`, disputando o primeiro acesso com `salvarAceites`; `ultimoContexto` nunca lido | Repositório único (`src/plataforma/infra/usuario/repositorio.ts`): `salvarAceites` e `salvarUltimoContexto` numa fila, por transação com a `versao`; `lerPerfil` devolve o `ultimoContexto`, que o `EmpresaLojaGate.tsx` usa antes da chave do aparelho | F8-T13, F12-T06 | concluído (R-0207; SHELL-38) |
| (não existe) | Tela de convite da F8-T11 com "Criar senha" (cadastro pelo convite, que falha com o cadastro público desligado) e "Sair" direto no Auth, sem esperar os envios nem preparar o aparelho (AF-19) | `src/modulos/equipe/ui/TelaDeConvite.tsx` só com a conta existente e o texto da D-90, `prepararConta` antes de ler ou gravar e `sair` pelo `sairDaConta`; `src/app/TelaDeConviteRota.tsx` com o aceite resolvido a cada chamada; `prepararConta` sem preparo duplo para a mesma conta (`src/app/composicao.firebase.ts`) | F8-T11, F4-T06, F12-T05 | concluído (R-0208; SHELL-39) |

---

## Componentes comuns

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| `Common/ConfirmModal.jsx` 4-24 | Singleton `confirmDialog` (segunda chamada deixa a primeira pendente, **M20**) | `src/plataforma/ui/confirmacao/{fila.ts,confirmar.ts}` | F4-T03, F5-T02 | removido (R-0082, R-0103: fila `confirmDialog` em `plataforma/ui/confirmacao/`, M20 corrigido) |
| `Common/ConfirmModal.jsx` 25-180 | UI do diálogo | `shared/ui/ConfirmDialog.tsx` sobre `shared/ui/Modal.tsx` | F5-T02 | removido (R-0103): `src/plataforma/ui/componentes/ConfirmDialog.tsx` (+ `.module.css`) sobre `Modal.tsx` (portal, `<dialog open>` com `aria-modal`, foco preso, ESC empilhado por `plataforma/ui/hooks/useEscapeKey.ts` e foco devolvido); o foco inicial no confirmar substitui o `autoFocus`; o X ganhou nome (`aria-label`) |
| `Common/ToastContainer.jsx` 5-24 | Singleton com Set de listeners | `src/plataforma/ui/avisos/{toasts.ts,toast.ts}` | F4-T03, F5-T02 | removido (R-0083, R-0103: store de avisos sem React atrás de `toast`) |
| `Common/ToastContainer.jsx` 25-140 | UI do toast | `shared/ui/Toast.tsx` | F5-T02 | removido (R-0103): `src/plataforma/ui/componentes/Toasts.tsx` (+ `.module.css`), montado no `App.tsx`; cada aviso com `role` (`alert` no erro, `status` nos outros) |
| Estilos na linha repetidos nas telas (botões, buscas, chaves, "% \| R$", abas, etiquetas, KPIs e estados vazios) | Campos e controles base | `shared/ui/*` | F5-T02 | criado (R-0104): `src/plataforma/ui/componentes/{Button,Field,SearchInput,CurrencyInput,PercentInput,ToggleSwitch,SegmentedControl,Tabs,AdjustmentField,Badge,KpiCard,EmptyState,Spinner}.tsx`, com CSS Modules; as telas passam a usá-los nas suas tarefas (T02.d a T06), e as linhas de cada tela no MAPA mudam então |
| `Common/MultiSelectDropdown.jsx` 4-325 | Multisseleção com busca | `shared/ui/MultiSelect.tsx` (combobox/listbox acessível) | F5-T02 | removido (R-0105): `src/plataforma/ui/componentes/MultiSelect.tsx` (+ `.module.css`), com caixas de marcar de verdade num grupo com nome (no lugar do combobox: o teclado e o leitor de tela funcionam sem roteiro próprio), o X como botão e o ESC; as 8 chamadas (Produtos e Vendas) passaram a usá-lo |

## Origens (`src/components/Eventos/EventosModal.jsx`, 351 linhas)

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 7-28 | Props e `sortedEvents` | `src/modulos/origens/ui/OrigensModal.tsx` (props tipadas) e `ui/listas.ts` (`origensDaTelaV1`, `depositosDaTelaV1`, `emOrdemDeNome`) | F5-T07 | concluído (R-0107) |
| 29-46 | `handleCreate` (seleciona a origem criada) | `OrigensModal` (`criar`, com `useAsyncAction`) pela porta `AcoesDasOrigens` (`aplicacao/acoes.ts`), cumprida por `repositorios.origens` | F5-T07 | concluído (R-0107) |
| 47-89 | Renomear e excluir | `OrigensModal` (`salvarNome`, `excluir`) pela porta `AcoesDasOrigens`; a linha em `OrigemLinha.tsx` | F5-T07 | concluído (R-0107) |
| 90-351 | Render (sempre montado; rascunho persiste, ORIG-06) | `OrigensModal.tsx` sobre o `Modal`, montado só aberto, e `OrigemLinha.tsx`, com `OrigensModal.module.css`; o rascunho na store `ui/rascunho.ts`, criada com a sessão (`rascunhos.origens` em `src/app/composicao.ts`). Arquivo removido | F5-T07 | concluído (R-0107) |

---

## PDV (`src/components/PDV/PDVView.jsx`, 2107 linhas)

O arquivo saiu na F5-T03.b2 (R-0110): a tela do PDV é `src/modulos/vendas/ui/pdv/TelaDoPdv.tsx`.

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 34-40 | `getSaleDateObj` (duplicado em VendasList) | `src/plataforma/dominio/datas.ts` (`dataDoInstante`) | F2-T02, F2-T10 | concluído (R-0040: domínio pronto, com o caso `{ seconds: 0 }` → `null` preservado; hoje em PDVView 31-37; a tela troca na F2-T10); R-0052: o PDV usa o domínio (F2-T10a); R-0110: o `PDVView.jsx` saiu; o PDV não lê datas fora do domínio do catálogo |
| 65-87 | Depósito da origem, depósito padrão e regra ativa (a primeira, **M4**) | `src/modulos/precificacao/dominio/regra.ts` (`resolverRegraAtiva`, a primeira) + `src/modulos/estoque/dominio/estoqueV1.ts` (`depositoPadraoV1`) e `src/modulos/vendas/dominio/checkout/checkoutV1.ts` (`depositoDaVendaV1`) | F2-T03, F2-T06, F2-T07 | concluído (R-0044 e R-0045: depósito da venda e depósito padrão no domínio; R-0041: a regra ativa está no domínio; hoje nas linhas 62-75); R-0052: o PDV usa o domínio (F2-T10a); R-0110: em `src/modulos/vendas/ui/pdv/useVendaDoPdv.ts` (a origem do topo, o depósito dela, o padrão e a regra ativa, pelo domínio) |
| 88-100 | 3 refs da máquina de estado do desconto | `features/pdv/hooks/useAjustes.ts` (reducer) | F5-T03, F7-T02 | concluído; R-0052: as 3 refs e os 2 efeitos saíram; o estado é o `CampoDeDesconto` do domínio, num `useState`, com um efeito só (`sincronizarComAutomatico`); o reducer de `useAjustes` continua na F5-T03; R-0110: o campo de desconto é a parte `campo` do rascunho do carrinho, com o efeito `sincronizarComAutomatico` em `useVendaDoPdv.ts`; o reducer novo (`checkout@2`) é da F7-T02 |
| 101-112 | ESC do lightbox (listener na `window`) | `shared/ui/Lightbox.tsx` + `useEscapeKey` | F5-T02 | removido (R-0105): o ESC é o do `Modal` (pilha do `useEscapeKey`), dentro do `Lightbox` |
| 113-227 | Celular deitado e esconde/mostra header por scroll, toque e roda | `src/modulos/vendas/ui/pdv/useAutoOcultarCabecalho.ts` (decisões puras e o hook, com `useCelularDeitado`) | F5-T03 | concluído (R-0108). O efeito que mostrava o cabeçalho fora do celular deitado saiu: o `AppShell` já faz isso desde o R-0106 |
| 228-244 | `categoryMap` (sem uso) e `productCategoryMap` | `src/modulos/vendas/ui/pdv/catalogoDoPdv.ts` (`categoryMap` descartado) | F0-T13, F5-T03 | concluído (R-0028, R-0108) |
| 245-257 | `promoCalculation` | `src/modulos/vendas/dominio/checkout/checkoutV1.ts` (`calcularDescontoAutomaticoV1`) via `features/pdv/hooks/useCheckout.ts` | F2-T06, F2-T10 | concluído (R-0044: domínio pronto; hoje nas linhas 233-244; o PDV troca na F2-T10); R-0051: conferido pelo diferencial contra a cópia literal em `tests/referencia/v1/checkout.js` e pelo golden master; R-0052: o PDV usa o domínio (F2-T10a); R-0110: `useVendaDoPdv.ts` calcula pelo `calcularCheckoutV1` |
| 258-273 | Desconto da forma de pagamento (3 normalizações) | `domain/pagamentos` | F1-T07, F2-T05, F2-T06 | concluído (R-0043: `descontoDaForma` e `taxaDaForma` em `src/modulos/pagamentos/dominio/configuracao.ts`; o PDV troca na F2-T10. R-0032: `paymentDiscountConfig` normaliza uma vez, e o rótulo do resumo, em `renderCartContent`, lê a mesma configuração do cálculo, M5); R-0052: o PDV usa o domínio (F2-T10a); R-0110: `useVendaDoPdv.ts` lê a configuração com `configDePagamentosDeLegado` |
| 274-309 | Desconto automático + 2 efeitos de sincronização (**M6**) | `src/modulos/vendas/dominio/checkout/campoDeDesconto.ts` (`sincronizarComAutomatico` e os botões) + `useCheckout` (`checkout@2` na F7) | F2-T06, F2-T10, F7-T01, F7-T02 | concluído (R-0044: a máquina de hoje, com o M6, num reducer puro; hoje nas linhas 263-296 e 861-937); R-0052: o PDV usa o domínio (F2-T10a); R-0110: o efeito de sincronização está em `useVendaDoPdv.ts`, com o M6 como hoje; o `checkout@2` (D-09) é da F7-T01 e da F7-T02 |
| 310-320 | `handleToggleCategory` | `src/modulos/vendas/ui/pdv/PainelDoCatalogo.tsx` (`alternar`) e `FiltroDeCategorias.tsx` | F5-T03 | concluído (R-0108) |
| 321-414 | Produtos ativos, vendas por categoria (6 meses), ordenação e agrupamento | `src/modulos/catalogo/dominio/catalogoV1.ts` + `src/modulos/vendas/ui/pdv/catalogoDoPdv.ts` + `src/modulos/relatorios/` (ranking via `Resumos.porCategoria` com cache diário) | F2-T08, F2-T10, F5-T03, F9-T03 | concluído (R-0046, R-0052, R-0108, R-0168: ranking do PDV via `Resumos` com cache diário, sem listener de `Vendas`) |
| 415-508 | `addToCart`, recálculo, `updateQuantity`, `removeFromCart` (sem uso), `clearCart` | `src/modulos/vendas/dominio/checkout/carrinho.ts` (`adicionarAoCarrinho`, `alterarQuantidade`, `reprecificarCarrinho`) + `state/carrinho.ts` (reducer persistido, D-24) | F2-T06, F2-T10, F4-T01, F5-T03 | concluído (R-0044: as operações de hoje no domínio; hoje nas linhas 403-491); R-0052: o PDV usa o domínio (F2-T10a. R-0077: o estado do carrinho (itens, forma, observação e campo) saiu dos `useState` para o rascunho da sessão, `src/modulos/vendas/ui/carrinho.ts` com `useParteDoCarrinho`, guardado por conta, empresa e loja; o reducer da F5-T03 parte dele); R-0109: as linhas do carrinho (− e +, limpar) são o `CarrinhoDaVenda` (`src/modulos/vendas/ui/pdv/carrinho/`), e o `PDVView` ignora toda mudança enquanto a venda é gravada (M10); R-0110: as ações (`adicionar`, `alterarQuantidade`, `limpar`, `mudarCampo` e `escolherForma`) e o recálculo de preços (com `useEffectEvent`) estão em `useVendaDoPdv.ts`, travadas durante a gravação (M10) |
| 509-524 | `subtotal` e `discountValue` | `src/modulos/vendas/dominio/checkout/checkoutV1.ts` (`descontoDoCampo`) e `carrinho.ts` (`subtotalDoCarrinho`) | F2-T06, F2-T10 | concluído (R-0044: domínio pronto; hoje nas linhas 493-507); R-0051: conferido pelo diferencial contra a cópia literal em `tests/referencia/v1/checkout.js` e pelo golden master; R-0052: o PDV usa o domínio (F2-T10a); R-0110: `useVendaDoPdv.ts` |
| 525-652 | `handleFinalizeSale` (comissão, taxa, natureza, payload, `clearCart` depois do `await` **M10**) | `useCheckout` + `data/use-cases/vendas/registrarVenda.ts` | F2-T06, F2-T10, F3-T04, F5-T03, F11-T03 | concluído (R-0044: comissão, taxa, líquido, natureza e depósito em `src/modulos/vendas/dominio/checkout/checkoutV1.ts` (`calcularCheckoutV1`, `naturezaDoDescontoV1`, `depositoDaVendaV1`); o payload e o M10 ficam para a F2-T10 e a F3-T04); R-0051: conferido pelo diferencial contra a cópia literal em `tests/referencia/v1/checkout.js` e pelo golden master; R-0052: o PDV usa o domínio (F2-T10a); R-0109: a gravação, os avisos e o que sai do carrinho estão em `src/modulos/vendas/ui/pdv/useFinalizarVenda.ts`, sobre o caso de uso `vendas.registrar` (pela fachada, `registrarVenda`, até a T03.b2): o carrinho fica travado durante a gravação e sai só o que foi vendido (`descartarVendaEnviada`, em `src/modulos/vendas/dominio/checkout/carrinho.ts`; **M10 corrigido**); o `PDVView` ainda monta o documento da venda e abre a venda registrada (T03.b2); R-0110: o documento da venda (`vendaDoPdvV1`) e o resumo da venda registrada estão em `useVendaDoPdv.ts` (`finalizar`), sobre o `useFinalizarVenda`; o caso de uso chega pelo `ProvedorDoPdv`, sem a fachada; R-0186 (F11-T03, AF-03): a venda pendente guarda o `totalCentavos` da venda, e as pendentes herdadas do aparelho são conferidas ao abrir a sessão (`reconciliarVendasPendentes` em `src/modulos/vendas/ui/vendasPendentes.ts`, ligada pelo `AppShell` via `reconciliarPendentesDaSessao`) |
| 653-689 | `handleSeedDemoData` (**M21**) | `scripts/seed/` (só por script, fora da produção; o botão sai do app, D-32) | F1-T02 | descartado (R-0031: a função e o botão saíram do app; dados de exemplo entram só pela semente anonimizada do `scripts/seed/`, F0-T06, sem os 4 produtos fixos) |
| 690-1149 | `renderCartContent` (459 linhas, renderizado 2×) | `features/pdv/carrinho/`: `CarrinhoCabecalho`, `ListaItens`, `CampoDesconto`, `LinhasAjuste`, `SeletorPagamento`, `ResumoFinanceiro`, `BotaoFinalizar` | F5-T03, F7-T02 | concluído (R-0109): `src/modulos/vendas/ui/pdv/carrinho/`: `CarrinhoDaVenda.tsx` (cabeçalho, itens e vazio), `BlocoDeDescontos.tsx` (os descontos num bloco só, até a F7-T02) e `FechamentoDaVenda.tsx` (formas, resumo e finalizar), com `CarrinhoDaVenda.module.css` e `Fechamento.module.css`; a cor de cada forma chega pela propriedade `--cor-da-forma`. Ainda renderizado no painel e na folha até a T03.b2; R-0110: renderizado uma vez só, no painel lateral ou na folha (`TelaDoPdv.tsx`, pelo `usePainelLateral`) |
| 1150-1320 | Layout, busca e chips de categoria | `features/pdv/PdvPage.tsx`, `BarraBusca.tsx`, `FiltroCategorias.tsx` | F5-T03 | concluído (R-0108: a busca é o `SearchInput` e os chips, `FiltroDeCategorias.tsx`, dentro do `PainelDoCatalogo.tsx`, em `src/modulos/vendas/ui/pdv/`; a página do PDV fica para a T03.b); R-0110: a página é `src/modulos/vendas/ui/pdv/TelaDoPdv.tsx` (+ `TelaDoPdv.module.css`), a `Tela` da seção `pdv`, carregada sob demanda pela `carregarTela` |
| 1321-1673 | Grade e card do produto | `src/modulos/vendas/ui/pdv/GradeDoCatalogo.tsx`, `CardDoProduto.tsx` e `catalogoDoPdv.ts` (`produtoDoCard`, `fotoDoProdutoV1`), com módulos de CSS | F5-T03 | concluído (R-0108) |
| 1674-1789 | Painel direito, barra inferior e bottom sheet | `PainelCarrinho.tsx`, `BarraCheckoutMovel.tsx`, `shared/ui/BottomSheet.tsx` | F5-T03 | concluído. R-0105: a folha existe (`src/plataforma/ui/componentes/BottomSheet.tsx`, sobre o `Modal`); o PDV passa a usá-la na F5-T03.b; R-0110: o painel é o `<aside>` da `TelaDoPdv` (com o nome "Venda Atual"); a barra, `BarraDoCarrinho.tsx` (um botão); a folha, o `BottomSheet`; o painel ou a barra vêm do `usePainelLateral` (`MEDIAS.painelLateral` em `src/plataforma/config/breakpoints.ts`) |
| 1790-1875 | Modal de venda registrada | `features/pdv/checkout/VendaRegistradaModal.tsx` | F5-T03 | concluído; R-0110: `src/modulos/vendas/ui/pdv/VendaRegistradaModal.tsx` (+ `.module.css`), sobre o `Modal` (ESC fecha; o clique no fundo continua sem fechar) |
| 1876-1979 | Lightbox (1ª cópia) | `shared/ui/Lightbox.tsx` (única) | F5-T02 | removido (R-0105): `src/plataforma/ui/componentes/Lightbox.tsx` (+ `.module.css`), sobre o `Modal`, na camada `--camada-modal-sobre-modal`; R-0108: a foto ampliada do PDV fica no `PainelDoCatalogo` |
| 1980-2107 | `<style>` injetado com 52 `!important` | `PdvPage.module.css` + `shared/config/breakpoints.ts` | F5-T01, F5-T03 | concluído (R-0108: as regras do `.pdv-products-scroll` saíram para `GradeDoCatalogo.module.css`; o resto sai na T03.b); R-0109: a compactação do celular deitado (`max-height: 520px`) foi para `CarrinhoDaVenda.module.css` e `Fechamento.module.css`, sem `!important`; sobram as regras do painel lateral e da barra inferior (T03.b2); R-0110: as regras do painel lateral foram para `TelaDoPdv.module.css` e as da barra para `BarraDoCarrinho.module.css`, sem `!important`; o `<style>` injetado acabou |

## Vendas

### `src/components/Vendas/VendasList.jsx` (816 linhas)

O arquivo saiu na F5-T04.a (R-0112): o histórico é `src/modulos/vendas/ui/historico/TelaDoHistorico.tsx`, a tela da seção `vendas`.

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 19-43 | `formatDateToISO`, `getDefaultDates`, `getSaleDateObj` (duplicado) | `src/plataforma/dominio/datas.ts` (`dataIsoLocal`, `periodoAteHoje`, `dataDoInstante`) + `src/modulos/vendas/ui/historico/useHistorico.ts` | F2-T02, F2-T10, F5-T04, F5-T09 | concluído (R-0040, R-0053, R-0112, R-0117) |
| 61-91 | Listas ordenadas, opções dos filtros e `productsMap` | `src/modulos/vendas/ui/historico/{useHistorico.ts,FiltrosDoHistorico.tsx}` | F4-T01, F5-T04 | concluído (R-0112) |
| 92-137 | `filteredSales` (usava a categoria **atual** do produto, **M11**) | `src/modulos/vendas/dominio/historicoV2.ts` (`filtrarVendasGravadas`, exclusivamente sobre o retrato gravado `D-13` e com órfãos unificados `F7-T09`) | F2-T08, F2-T10, F7-T06, F7-T09 | concluído (R-0046/R-0053/R-0112 v1; R-0146: `filtrarVendasGravadas` em `historicoV2.ts`, `M11` corrigido; R-0150: ids órfãos nos filtros de categoria/coleção) |
| 138-154 | `totalRevenue` e `priceRulesByEventId` (**M4**) | `src/modulos/vendas/dominio/historicoV2.ts` (`calcularIndicadoresDoHistorico`) | F2-T03, F7-T06 | concluído (R-0041/R-0112 v1; R-0146: `diferencaDaRegraV1.ts` removido, cálculo exclusivamente sobre os preços gravados) |
| 155-243 | Diferença de preço pela regra (item e venda) | `src/modulos/vendas/dominio/historicoV2.ts` (`diferencaGravadaDoItem`, `diferencaGravadaDaVenda`) + `src/modulos/vendas/dominio/semRegra.ts` (`semRegraDaVenda`, `semRegraDaLinha`) | F7-T06, F11-T06 | concluído (R-0112 `diferencaDaRegraV1.ts`; R-0146: removido na F7-T06; só risca quando a regra reduziu o preço gravado; R-0190: a conta (`getSaleOriginRuleDifference` do v1, com a correção da F7-T06) mora em `semRegra.ts` e é a mesma dos resumos do dia, AF-07) |
| 244-273 | KPIs: faturamento original, ticket, itens e lucro | `src/modulos/vendas/dominio/historicoV2.ts` (`calcularIndicadoresDoHistorico`) + `lucro.ts` (`D-29`, `D-30`); pelos resumos (filtros simples, F9-T02): `src/modulos/relatorios/dominio/{resumoDoDia,agregacaoResumos}.ts` (`semRegraCentavos`) | F7-T06, F9-T02, F11-T06 | concluído (R-0112; R-0146: soma apenas os itens que casam quando há filtro, lucro opcional sem `custo.ver` e descontando comissão; R-0190: o "sem regra" dos resumos usa a conta de `semRegra.ts`, campo `semRegraCentavos` na `schemaVersao` 3 dos `Resumos`, AF-07 e AF-38) |
| 274-293 | `handleDelete` (sem trava, **M1**) | `src/modulos/vendas/ui/historico/TelaDoHistorico.tsx` + `cancelarVendaV2` | F1-T06, F5-T04, F7-T05 | concluído (R-0036, R-0105, R-0112, R-0145: cancelamento transacional idempotente e botão travado, M1 corrigido) |
| 294-309 | `formatDateTime` | `src/plataforma/dominio/datas.ts` (`formatarMomentoDaVenda`) em `CartaoDaVenda.tsx` | F2-T02, F2-T10, F5-T04 | concluído (R-0040, R-0053, R-0112) |
| 310-816 | Render: filtros, KPIs, lista e card | `features/vendas/`: `VendasPage`, `VendasFiltros`, `VendasKpis`, `VendaCard` | F5-T04 | migrado; R-0112: concluído em `src/modulos/vendas/ui/historico/`: `TelaDoHistorico`, `FiltrosDoHistorico`, `IndicadoresDoHistorico` e `CartaoDaVenda`, cada um com o seu módulo de CSS |

### `src/components/Vendas/EditSaleModal.jsx` (970 linhas)

O arquivo saiu na F5-T04.b (R-0111): a edição é `src/modulos/vendas/ui/historico/editar/EditarVendaModal.tsx`, aberta pela `TelaDoHistorico` desde a F5-T04.a (R-0112).

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 18-57 | Carga e normalização da venda (props copiadas em efeito; primeiro frame vazio) | `src/modulos/vendas/ui/historico/editar/useEditarVenda.ts` + `edicaoV2.ts` | F2-T06, F2-T10, F5-T04, F7-T04 | concluído (R-0044, R-0054, R-0111, R-0147: estado iniciado uma vez por chave, M12 corrigido; R-0189: ajustes gravados e desconto manual inicial em `edicaoDaTela.ts`, erro e espera do contexto travam o Salvar, AF-04/AF-05) |
| 58-73 | Origens ordenadas e produtos disponíveis (inativo, **M19**) | `src/modulos/vendas/ui/historico/editar/AdicionarProduto.tsx` (inativo sinalizado, preço vigente na data da venda) | F5-T04, F7-T04 | concluído (R-0111; R-0147: `M19` corrigido com destaque de inativo e leitura histórica `lerVigenteEm`) |
| 74-139 | Subtotal, total, custo, lucro e prévia de estoque | `src/modulos/vendas/dominio/edicao/edicaoV2.ts` (`calcularEdicaoV2`, `edicaoV2Legado.ts`) + prévia em `src/modulos/vendas/dominio/estoqueDaVendaV2.ts` (`previaDaEdicaoV2`) e `ui/historico/editar/edicaoDaTela.ts` (`previaDaTela`); antes `movimentosV1.ts` | F2-T06, F2-T07, F2-T10, F7-T04 | concluído (R-0044/R-0054/R-0111; R-0147: motor v2 em `edicaoV2.ts` com ocultação de lucro sem `custo.ver`; R-0151: limite de desconto ao subtotal; R-0187: no modo legado, desconto limitado ao subtotal e `ajustesOriginais` preservados, AF-04; R-0189: prévia com a conta da gravação v2, por variante e depósito, VENEDI-09) |
| 140-206 | Handlers de itens (quantidade, preço, remover, adicionar) | `src/modulos/vendas/dominio/edicao/edicaoV2.ts` + `useEditarVenda.ts` | F2-T06, F2-T10, F5-T04, F7-T04 | concluído (R-0044/R-0054/R-0111; R-0147: preço da época `D-14`, preservação na troca de origem até "Reaplicar preços" `S-03`; R-0189: item novo com os nomes de categoria e coleção, AF-05) |
| 207-284 | `handleSubmit` (copiava a taxa antiga, **A9**) | `useEditarVenda.ts` (`salvar`, recálculo v2 e `versaoEsperada`) + `edicaoDaTela.ts` (`vendaEditadaDaTela`) + `editarVendaV2` | F7-T04, F7-T10 | concluído (R-0054/R-0111; R-0147: `A9` corrigido, recálculo de taxa, comissão e depósito; R-0151: confirmação para venda de R$ 0,00; R-0189: documento montado em `vendaEditadaDaTela`, `contextoPreco` com a regra da origem nova e observação até 2.000 caracteres em `edicaoParaVendaV2.ts`, AF-05) |
| 285-970 | Render (`<form onSubmit>`: Enter salva, **A8**) | `src/modulos/vendas/ui/historico/editar/EditarVendaModal.tsx` + subcomponentes | F1-T04, F5-T04 | concluído (R-0035, R-0111: Enter não salva, A8 corrigido, modal dividido em subcomponentes com CSS Modules) |

---

## Produtos

### `src/components/Produtos/ProdutosManager.jsx` (3875 linhas)

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 48-77 | Helpers de moeda (duplicados em RegraPrecoModal) | `src/plataforma/dominio/{dinheiro.ts,dinheiroLegado.ts}` + `src/plataforma/ui/componentes/CurrencyInput.tsx` | F2-T01, F2-T10, F5-T02, F5-T05 | concluído (R-0040, R-0056, R-0104, R-0114) |
| 78-191 | `groupProducts` (grupos "Sem Categoria" com ids órfãos) | `src/modulos/catalogo/dominio/catalogoV1.ts` (`agruparProdutosV1`, unificado com filtros na F7-T09) | F2-T08, F2-T10, F7-T09 | concluído (R-0046/R-0056; R-0150: filtros e agrupamentos compartilham a mesma semântica de "Sem categoria"/"Sem coleção" para ids ausentes ou órfãos) |
| 192-277 | 46 `useState` + efeitos (depósito salvo inválido **M15**, edição inline **M16**) | `src/modulos/estoque/ui/estoque/useEstoque.ts`, `src/modulos/catalogo/ui/filtros/useFiltrosProdutos.ts` e o estado de cada aba | F4-T01, F5-T05 | migrado (R-0076: M15. R-0114: o estado foi para os hooks de cada aba; M16 corrigido: a edição inline fica presa ao depósito em que começou) |
| 278-309 | Depósito padrão, depósito selecionado e valor em estoque | `src/modulos/estoque/dominio/estoqueV1.ts` + `Configuracoes/estoque.depositoPadraoId` | F2-T07, F2-T10, F4-T01, F6-T02, F7-T07 | concluído (R-0045, R-0056, R-0117, R-0137, R-0148) |
| 310-369 | Listas ordenadas, opções, filtro de produtos (**M13**) e agrupamento | `src/modulos/catalogo/dominio/catalogoV1.ts` (`filtrarProdutosV1`, `casaComFiltroV1`, `opcoesDoFiltroV1`) + `useFiltrosProdutos.ts` | F2-T08, F2-T10, F5-T05, F7-T09 | concluído (R-0046/R-0056/R-0114; R-0150: `useFiltrosProdutos` passa ids válidos de categorias/coleções e órfãos casam com "Sem categoria"/"Sem coleção") |
| 370-476 | Modal de produto: abrir, editar, foto, salvar (estoque absoluto **A4**; 1ª categoria **M13**) | `src/modulos/catalogo/ui/produtos/{ProdutoFormModal.tsx,FotoDoProduto.tsx,useProdutoForm.ts}` + slot `SlotDefinirEstoque.tsx` | F5-T05, F7-T08, F7-T09, F7-T10 | concluído (R-0114; R-0149/R-0152: removido estoque absoluto ao editar, `A4`, via slot "Definir estoque"; R-0150: produto novo sem categoria/coleção `M13`; R-0151: aviso não bloqueante de nome duplicado) |
| 477-506 | Excluir e ativar/desativar produto | `src/modulos/catalogo/ui/produtos/CartaoDoProduto.tsx` e `AbaDeProdutos.tsx` | F5-T05 | migrado (R-0114) |
| 507-536 | Definir estoque e ±1 (sem trava, **M3**) | `src/modulos/estoque/ui/estoque/useEstoque.ts` + `LinhaDoEstoque.tsx` + `MovimentosProdutoModal.tsx` + `TransferenciaModal.tsx` | F5-T05, F7-T07 | concluído (R-0114; R-0148: estoque v2 nas telas com transferências e histórico de movimentos por produto; leitura e gravação v2 sem M3) |
| 537-627 | Reposição em lote (abrir, quantidades, ±, confirmar) | `src/modulos/estoque/ui/reposicao/` (`ReposicaoLoteModal.tsx`, `LinhaDaReposicao.tsx`, `useReposicao.ts`; caso de uso `estoque.repor`) | F5-T05 | migrado (R-0114) |
| 628-724 | Categorias e coleções (handlers espelhados) | `src/modulos/catalogo/ui/taxonomia/AbaDaTaxonomia.tsx` e `LinhaDaTaxonomia.tsx` (um componente para os dois tipos) | F5-T05 | migrado (R-0114) |
| 725-800 | 3 pipelines de filtro e agrupamento (estoque e reposição) | `src/modulos/catalogo/dominio/catalogoV1.ts` + `src/modulos/catalogo/ui/filtros/useFiltrosProdutos.ts` (pipeline único) | F2-T08, F2-T10, F5-T05 | concluído (R-0046, R-0056, R-0114) |
| 801-940 | Início do render: contêiner, título, as 4 abas com contagens e os botões "Novo Produto" e "Reposição de Estoque" (PROD-01 a PROD-03) | `src/modulos/catalogo/ui/TelaDeProdutos.tsx` (título e barra de abas pelo registro `AbaDef`; os botões das abas por `AcaoDaAba`) | F4-T02, F5-T05 | migrado (R-0080, R-0095, R-0113; R-0114: a seção carrega a tela pela `carregarTela`, e as abas vêm do catálogo e do estoque) |
| 941-1521 | Seção: lista de produtos | `src/modulos/catalogo/ui/produtos/AbaDeProdutos.tsx` + `CartaoDoProduto.tsx` + `src/modulos/catalogo/ui/filtros/` | F5-T05 | migrado (R-0114); R-0117: inativo com estoque negativo volta à opacidade 0,8 (PROD-11) |
| 1522-2438 | Seção: estoque (**M9** em 2322-2323) | `src/modulos/estoque/ui/estoque/AbaDeEstoque.tsx` + `PainelDoDeposito.tsx`, `FiltrosDoEstoque.tsx`, `LinhaDoEstoque.tsx` | F1-T05, F5-T05 | migrado (R-0037: M9. R-0114) |
| 2439-2655 | Seção: categorias | `src/modulos/catalogo/ui/taxonomia/AbaDeCategorias.tsx` (`AbaDaTaxonomia` tipo `categorias`) | F5-T05 | migrado (R-0114) |
| 2656-2887 | Seção: coleções | `src/modulos/catalogo/ui/taxonomia/AbaDeColecoes.tsx` (`AbaDaTaxonomia` tipo `colecoes`) | F5-T05 | migrado (R-0114) |
| 2888-3247 | Modal de criação e edição de produto | `src/modulos/catalogo/ui/produtos/ProdutoFormModal.tsx` + `FotoDoProduto.tsx` | F5-T05 | migrado (R-0114) |
| 3248-3760 | Modal de reposição em lote | `src/modulos/estoque/ui/reposicao/ReposicaoLoteModal.tsx` | F5-T05 | migrado (R-0114) |
| 3761-3769 | Montagem do DepositosModal | `src/modulos/estoque/ui/estoque/AbaDeEstoque.tsx` (monta o `DepositosModal` só aberto) | F5-T05 | migrado (R-0114) |
| 3770-3875 | Lightbox (2ª cópia) | `shared/ui/Lightbox.tsx` | F5-T02 | removido (R-0105): o mesmo `Lightbox` do PDV; o ESC próprio da tela também saiu |

### `src/components/Produtos/DepositosModal.jsx` (787 linhas)

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 27-62 | Props, depósitos ordenados e padrão (pode haver 2 padrões, **M14**) | `src/modulos/estoque/dominio/estoqueV1.ts` + `Configuracoes/estoque.depositoPadraoId` (D-73, M14 corrigido) | F2-T07, F2-T10, F4-T01, M001, F7-T07 | concluído (R-0045, R-0056, R-0137, R-0148) |
| 63-108 | Criar depósito e criar o principal automático | `src/modulos/estoque/ui/depositos/NovoDeposito.tsx` e `useDepositos.ts` (`criar` e `criarPrincipal`); o principal automático também é o inicializador da empresa | F2-T14, F5-T05, F7-T07 | migrado (R-0050; R-0114) |
| 109-136 | Renomear nome e descrição | `src/modulos/estoque/ui/depositos/CartaoDoDeposito.tsx` e `useDepositos.ts` | F5-T05 | migrado (R-0114) |
| 137-151 | `handleSetDefault` (N updates não atômicos, **A3**) | `casosDeUso.estoque.definirDepositoPadrao` em `Configuracoes/estoque.depositoPadraoId` | F3-T04, F7-T07 | concluído (R-0069 v1; R-0130/R-0137: padrão salvo só em `Configuracoes/estoque`; R-0148: trocar padrão não altera saldos, `A3`) |
| 152-182 | `handleDeleteDeposit` (desvincula origens; não tratava estoque, **A3**) | `repositorios.depositos.excluir` + `ExcluirDepositoModal.tsx` (confirmação entre transferir ou zerar saldo); a exclusão retomável em `src/modulos/estoque/aplicacao/exclusaoDoDeposito.ts`, e as origens desligadas pelo participante `paraOEstoque` de `src/modulos/origens/infra/repositoriosV2.ts`, que o `app/composicao.ts` registra | F7-T07, F11-T07 | concluído (R-0114; R-0148: quando o depósito tem estoque, exige transferir unidades ou zerar o saldo no mesmo lote e atualiza `depositoPadraoId` se padrão; R-0199: o estoque sai em lotes auditados dentro do teto, e o último lote leva a exclusão, o padrão novo (D-96), o uso e as origens desligadas, D-95; AF-08) |
| 183-196 | Vínculo origem → depósito | `src/modulos/estoque/ui/depositos/VinculoDasOrigens.tsx` (o vínculo vem do `app/`, do repositório de origens: D-73) | F5-T05 | migrado (R-0114) |
| 197-787 | Render | `src/modulos/estoque/ui/depositos/DepositosModal.tsx` (dividido: `NovoDeposito`, `VinculoDasOrigens`, `CartaoDoDeposito`) | F5-T05 | migrado (R-0114) |

---

## Regras de preço

### `src/components/RegrasPreco/RegrasPrecoView.jsx` (1301 linhas)

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 54-109 | Mapas, regras ordenadas, origens configuradas e KPIs | `src/modulos/precificacao/ui/precos/regrasDaTela.ts` (ordem, origens configuradas e indicadores) | F4-T01, F5-T06 | migrado (R-0115) |
| 110-169 | Handlers das regras de origem (criar, editar, pausar, excluir, usar no PDV) | `src/modulos/precificacao/ui/precos/AbaDeOrigens.tsx` (criar, editar, pausar, excluir e PDV pela origem da sessão) | F5-T06 | migrado (R-0115) |
| 170-211 | Handlers das promoções | `src/modulos/promocoes/ui/promocoes/AbaDePromocoes.tsx` | F5-T06 | migrado (R-0115) |
| 212-298 | `handleSeedDefaultPromotions` (heurísticas de categoria) | `scripts/seed/` (só por script, fora da produção; o botão sai do app, D-32) | F1-T02 | descartado (R-0031: a função e os 2 botões saíram do app; a semente anonimizada já traz as promoções reais, então as heurísticas não foram levadas para script) |
| 299-305 | Auto-seed em `useEffect` (**A7**) | **Descartado** | F1-T02 | removido (R-0031) |
| 306-486 | Cabeçalho e abas | `src/modulos/precificacao/ui/precos/TelaDePrecos.tsx` (abas declaradas por `AbaDef`) | F4-T02, F5-T06 | concluído (R-0080, R-0095, R-0115) |
| 487-923 | Aba de origens: KPIs e cards | `src/modulos/precificacao/ui/precos/AbaDeOrigens.tsx` + `CartaoDaRegra.tsx` (indicadores com o `KpiCard`) | F5-T06 | migrado (R-0115) |
| 924-1266 | Aba de promoções: KPIs e cards (texto em 1212-1225 desalinhado do motor) | `src/modulos/promocoes/ui/promocoes/{AbaDePromocoes.tsx,CartaoDaPromocao.tsx,promocoesDaTela.ts}` | F2-T04, F2-T10, F5-T06 | concluído (R-0042, R-0055, R-0115) |
| 1267-1301 | Aba de pagamentos e montagem dos modais | `src/modulos/pagamentos/ui/formas/AbaDeFormas.tsx`; os modais montados por cada aba, com `key` por entidade | F5-T06 | migrado (R-0115) |

### `src/components/RegrasPreco/RegraPrecoModal.jsx` (1273 linhas)

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 23-50 | Helpers de moeda (duplicados) | `src/plataforma/dominio/{dinheiro.ts,dinheiroLegado.ts}` | F2-T01, F2-T10, F5-T06 | concluído (R-0040, R-0055, R-0115) |
| 52-181 | Estado + efeito de inicialização (reinicia a cada snapshot, **M12**) | `src/modulos/precificacao/ui/precos/regra/useRegraForm.ts` + `formularioDaRegra.ts` (`formularioInicial`: o estado nasce da regra uma vez só; o modal monta com a chave da regra, **M12**) | F5-T06 | migrado (R-0115) |
| 182-239 | Origens disponíveis, listas ordenadas, contagens e produtos filtrados | `formularioDaRegra.ts` (`origensDisponiveis`, `precosValidos`) e `RegraFormModal.tsx` (listas em ordem, contagens) | F5-T06 | migrado (R-0115) |
| 240-329 | `handleSave` (validações REGRA-16 e REGRA-17) | `formularioDaRegra.ts` (`regraParaGravar`, as validações e o documento de hoje); o caso de uso com Zod continua na F7-T03 | F5-T06, F7-T03 | migrado (R-0115) |
| 330-512 | Layout e abas | `src/modulos/precificacao/ui/precos/regra/RegraFormModal.tsx` (`Modal` da plataforma, sem fechar no ESC nem no fundo, como hoje) + `ResumoDaRegra.tsx` | F5-T06 | migrado (R-0115) |
| 513-801 | Aba geral: comissão e desconto padrão | `GeralDaRegra.tsx` + `AdjustmentField` da plataforma (variante `bloco`) | F5-T06 | migrado (R-0115) |
| 802-983 | Abas de categoria e de coleção (quase idênticas) | `PriceOverrideGrid.tsx` (um componente para categoria e coleção) | F5-T06 | migrado (R-0115) |
| 984-1273 | Aba de produtos específicos | `ProdutosDaRegra.tsx` | F5-T06 | migrado (R-0115) |

### `src/components/RegrasPreco/PromocaoModal.jsx` (620 linhas)

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 17-70 | Estado + efeito de inicialização (**M12**) | `src/modulos/promocoes/ui/promocoes/formulario/formularioDaPromocao.ts` (`formularioInicial`) + `PromocaoFormModal.tsx` (estado iniciado uma vez; o modal monta com a chave da promoção, **M12**) | F5-T06 | migrado (R-0115) |
| 71-104 | Seletor de alvos e de origens (reimplementa o MultiSelect) | `formulario/AlvosDaPromocao.tsx` (o seletor de alvos de hoje: busca, "Marcar todos" e "Limpar"; o `MultiSelect` da plataforma não tem esses controles) | F5-T06 | migrado (R-0115) |
| 105-171 | `handleSubmit` (validações REGRA-28 e REGRA-29) | `formularioDaPromocao.ts` (`promocaoParaGravar`, as validações e o documento de hoje); o caso de uso com Zod continua na F7-T03 | F5-T06, F7-T03 | migrado (R-0115) |
| 172-620 | Render | `src/modulos/promocoes/ui/promocoes/formulario/PromocaoFormModal.tsx` + `AlvosDaPromocao.tsx` | F5-T06 | migrado (R-0115) |

### `src/components/RegrasPreco/FormasPagamentoConfig.jsx` (422 linhas)

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 13-19 | `DEFAULT_METHODS` (a lista de formas aparece 4× no código) | `src/modulos/pagamentos/dominio/formas.ts` (registro `pagamentos.formas`) | F2-T05, F2-T10, F5-T06 | concluído (R-0043, R-0052, R-0054, R-0055, R-0115: registro único com tokens `--cor-forma-*`) |
| 20-76 | Estado + normalização em efeito (sobrescreve edições, **M12**) | `src/modulos/pagamentos/ui/formas/useConfigDasFormas.ts` + `normalizarFormasV1` | F2-T05, F5-T06, F5-T09 | concluído (R-0043, R-0055, R-0115, R-0117: M12 corrigido e sincronia pós-save) |
| 77-157 | 6 handlers quase iguais | `CartaoDaForma.tsx` com o `AdjustmentField` da plataforma (variante `separada`, cor da forma por token) | F5-T06 | migrado (R-0115) |
| 158-170 | `handleSave` (documento inteiro com `merge`) | `AbaDeFormas.tsx` (`salvar` = `repositorios.formas.salvar`, pelo `ProvedorDePagamentos`); `Versoes` na F7-T03 | F5-T06, F7-T03, M011 | migrado (R-0115) |
| 171-422 | Render | `src/modulos/pagamentos/ui/formas/AbaDeFormas.tsx` + `CartaoDaForma.tsx` | F5-T06 | migrado (R-0115) |

---

## Estilos, assets e configuração

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| `src/index.css` (256) | 49 tokens, temas claro e escuro, utilitários | `shared/styles/tokens.css` + `base.css` | F5-T01 | removido (R-0102): os temas, sem mudança, mais a paleta em canais RGB, as cores semânticas e as escalas em `src/plataforma/ui/estilos/tokens.css`; o resto, sem mudança, em `src/plataforma/ui/estilos/base.css` (os utilitários saem na F5-T08); os pontos de quebra em `src/plataforma/config/breakpoints.ts`; as cores por loja em `src/plataforma/ui/estilos/temas.ts` |
| `src/App.css` (184) | Sobra do template do Vite (não importado) | **Descartar** | F0-T13 | removido (R-0028) |
| `src/assets/react.svg`, `vite.svg`, `hero.png` | Sem uso | **Descartar** | F0-T13 | removido (R-0028) |
| `public/icons.svg` | Sem uso | **Descartar** | F0-T13 | removido (R-0028) |
| Imports e variáveis sem uso: ícones do `lucide-react` em `FormasPagamentoConfig`, `PromocaoModal`, `DepositosModal` e `RegraPrecoModal`; `uploadProductImage` em `ProdutosManager`; `currentEvent` na `Navbar`; `removeFromCart` no `PDVView`; `export` de `getAuditActor` e `buildLogEntry` | Sem uso | **Descartar** | F0-T13 | removido (R-0028) |
| `index.html` | Zoom bloqueado, `theme-color` fixo, Google Fonts, script anti-flash do tema | `index.html` (zoom liberado, `theme-color` dinâmico, fonte Inter local via `@fontsource/inter`, `public/tema-inicial.js` sem inline script) | F8-T05, F9-T04, F9-T07 | concluído (R-0154, R-0169, R-0172) |
| `firebase.json` | Só hosting | Hosting (cabeçalhos, predeploy), Firestore (regras e índices) e emuladores | F1-T01, F0-T05, F0-T07, F0-T11, F1-T09, F8-T05 | concluído (R-0006: seção `firestore.rules`; R-0021: `firestore.indexes`; R-0016: seção `emulators`, com Auth, Firestore, interface, hub e logs; R-0026: `predeploy` do Firestore e do hosting, com a trava da produção e o build no modo do projeto; R-0038: `hosting.headers` com `no-cache` em tudo e cache de um ano, `immutable`, em `/assets/**`; R-0154: cabeçalhos de segurança CSP sem `'unsafe-inline'` em `script-src`, `frame-ancestors 'none'`, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` e HSTS, com script anti-flash movido para `public/tema-inicial.js`) |
| (não existe) | Regras do Firestore (só no console) | `firestore.rules` (gerada por `scripts/rules/gerar.mjs`, com M015 somente leitura na raiz) + `tests/rules/v2/` | F1-T01, F6-T06, F6-T07, F10-T01, F11-T01, F11-T02, F12-T01, F12-T02, F12-T07 | concluído (R-0006, R-0135, R-0137, R-0142, R-0165, R-0177: 100% de cobertura incluindo arquivo M015; R-0185: `edicao` aceita a restauração, D-87, e `tests/rules/v2/restauracao.test.ts`; R-0198: teto do `estoqueDelta` de 10 para 15, medido no emulador contra o limite de expressões, D-88; R-0202 (F12-T02, AF-15): a auditoria só nasce com a entidade gravada no lote, por registro de cada módulo (`docDaAuditoriaDe<Entidade>`), o saldo só muda com o movimento, as entidades versionadas exigem a `Versoes`, e o cabeçalho mostra o pior caso do lote da venda, `tests/rules/v2/conferencia.test.ts`; R-0203 (F12-T01, AF-14, D-89): a cópia `situacaoLojas` só muda com a loja da operação no mesmo lote, a loja confere a cópia e só o admin reativa a loja encerrada, com o lote da loja no cabeçalho, `tests/rules/v2/lojas.test.ts`; R-0205 (F12-T07, AF-23, AF-24, D-94): o gerador recusa num trecho a ação de um módulo de que o dono não depende (a `edicao.editar` passou de `vendas` para `origens`), e o gerente de uma loja lê só os membros e os convites das suas lojas (`podeNumaDasLojas`, `get` e `list` separados em `Membros`), `tests/rules/v2/equipeDaLoja.test.ts`) |
| (não existe) | Índices | `firestore.indexes.json`: 11 índices compostos + `Membros.uid` (`COLLECTION_GROUP`) + 22 isenções v2, publicados e `READY` em homologação e produção (plano §5.4) | F0-T07, F6-T06, F6-T07 | concluído (R-0021, R-0135, R-0142) |
| `package.json` | Scripts (`deploy` sem build) | Scripts `verify`, `test*`, `emu*`, `deploy:hml`, `deploy:prod`, `backup:prod`, `ops:*`, `audit:*` (`audit:tudo`), `migrate*`, `admin:*`, `knip` | F0-T03..F10-T03, F11-T06, F11-T09, F12-T08 | concluído (R-0014..R-0026, R-0131, R-0156, R-0173, R-0178, R-0179; R-0191: `audit:recalcular -- --env hml\|prod`; R-0194: `version` da release, `2.0.1` na R9, D-86; R-0209: `2.0.2` na R10) |
| (não existe) | Scripts de leitura da produção, que só existiam na pasta de rascunho da sessão | `scripts/ops/`: `backup-prod` (com as subcoleções desde o R-0017), `contas`, `comparar-backups` e `restaurar`; em `lib/`, `credencial`, `leitura`, `escrita`, `destinos`, `backup-local`, `documentos`, `restauracao` e `pastas` | F0-T03, F0-T09 | migrado (R-0014; R-0017: restauração e subcoleções; R-0018: testes automatizados, com backups sintéticos e a rede bloqueada) |
| (não existe) | Emulador: não havia; o app local usava a produção | `scripts/emu/` (`iniciar`, `parar`, `portas` e `executar`): uma instância por projeto `demo-…` e deslocamento de portas, cada uma com pasta e PID próprios. O `executar` sobe uma instância livre só durante um comando, como os testes de regras e o E2E | F0-T05, F0-T06, F0-T09 | migrado (R-0016; R-0018: `executar` e testes; R-0019: `exportar`, que exporta sem encerrar, e `CRODILOJA_EMU_IMPORTAR` no `iniciar`) |
| (não existe) | Homologação: não havia | `scripts/ops/hml.mjs` (`hml:configurar` e `hml:contas`), `scripts/ops/lib/homologacao.mjs` (lista fechada do `crodiloja-hml`); destino `hml` e origem `--semente` no `restaurar`; `abrirSessaoDeEscrita` (produção ou homologação) em `escrita.mjs`; `referenciasNoProjeto` em `documentos.mjs` | F0-T08 | migrado (R-0025; R-0030: Auth configurado e contas criadas) |
| (não existe) | Criar empresa e loja: não havia (uma empresa só, criada à mão) | `criarCriadorDeEmpresaV2` (`src/modulos/empresa/infra/criadorDeEmpresaV2.ts`) e `criarLoja` (`src/modulos/empresa/infra/repositoriosV2.ts`), usados pelo painel do admin, pela `TelaDaEmpresa` e pelo `scripts/admin/empresa.ts`, que roda o mesmo caso de uso num banco em memória e grava o resultado num commit só (E-17). No app, retomáveis: cada passo pula o documento que já existe, e a tela repete a loja que falhou com o mesmo id | F8-T09, F8-T10, F11-T07 | concluído (R-0162; R-0197, AF-09: uma implementação só, retomável sem duplicar) |
| (não existe) | Deploy com trava: não havia (`firebase deploy` sem build) | `scripts/deploy/publicar.mjs` (`deploy:hml`, `deploy:prod`), `scripts/deploy/predeploy.mjs` (trava e build por projeto), `scripts/deploy/lib/deploy.mjs` e `git.mjs`; testes em `scripts/deploy/deploy.test.ts` | F0-T11 | migrado (R-0026) |
| (não existe) | CI: não havia | `.github/workflows/verify.yml` (`verify` + `check:registro`, e `test:rules`) e `scripts/qualidade/registro.mjs` com `conferirRegistro.mjs` | F0-T10, F8-T06 | migrado (R-0022) |
| (não existe) | Versão do build: não havia | `scripts/build/versao.mjs` (`montarVersao` e `versaoDoBuild`) | F0-T14 | migrado (R-0020) |
| (não existe) | Semente: não havia; os dados de teste eram criados pelo seed automático do app (A7) | `scripts/seed/`: `gerar` (backup → semente anonimizada, com manifesto) e `carregar` (`emu:seed`); em `lib/`, `semente` (anonimização, funções puras), `arquivos` (pastas e integridade) e `carga` (emulador). A semente fica em `C:\Users\erick\crodiloja-dados\seed\`, fora do repositório e do OneDrive | F0-T06, F0-T08 | migrado (R-0019) |
| `.oxlintrc.json` | Só `rules-of-hooks` como erro | Regras ampliadas: plugins `eslint`, `typescript`, `unicorn`, `import`, `vitest` e `jsx-a11y`, além de `react` e `oxc`, com a linha de base do `lint:base`. As regras de camada ficam no `.dependency-cruiser.cjs` | F0-T09 | migrado (R-0018) |
| (não existe) | TypeScript: não havia | `tsconfig.json`: `strict`, `allowJs: false` (DoD-12) e os atalhos `@app`, `@plataforma` e `@modulos` | F0-T09, F10-T02 | concluído (R-0018, R-0178: 100% de `src/` em TS strict com `allowJs: false`) |
| (não existe) | Testes: não havia | Vitest com os testes ao lado do código e em `tests/unidade/`; regras em `vitest.rules.config.ts` e `tests/rules/`; Playwright em `playwright.config.ts` e `tests/e2e/`; apoio em `tests/suporte/` | F0-T09, F0-T12, F5-T01 | migrado (R-0101: capturas de tela em `playwright.visual.config.ts` e `tests/visual/`, comparadas com as "antes" de `crodiloja-dados/capturas/`; R-0018; R-0027: caracterização E2E em `tests/e2e/*.spec.ts`, com a base em `tests/e2e/suporte/` e o Playwright no build servido pelo `vite preview`) |
| (não existe) | Verificações de qualidade: não havia | `scripts/qualidade/`, `scripts/audit/tudo.mjs`, `.dependency-cruiser.cjs`, `.prettierrc.json`, `.prettierignore`, `knip.json` (0 código morto), `.size-limit.mjs`, `.gitleaks.toml` e `lefthook.yml` | F0-T09, F3-T08, F8-T06, F10-T02, F10-T03 | concluído (R-0018, R-0059, R-0099, R-0155, R-0178, R-0179) |
| `vite.config.js` | Plugin React | `vite.config.ts` (chunks, PWA Workbox, versão do app, travas de ambiente) | F0-T04, F0-T09, F0-T14, F4-T04, F9-T04, F10-T02 | concluído (R-0015, R-0016, R-0018, R-0020, R-0099, R-0169, R-0178: convertido para `vite.config.ts`) |
| (não existe) | Configuração de cada ambiente | `.env.production`, `.env.emulator` e `.env.hml` (a de homologação é preenchida na F0-T08) | F0-T04, F0-T05, F0-T08 | migrado (R-0015; R-0016: o `.env.emulator` deixou de fixar o projeto e as portas; R-0025: `.env.hml` com o app web do `crodiloja-hml`) |
| `README.md` | Desatualizado (cita regras que não existem) | `README.md` v2 + `docs/runbooks/*` (deploy/rollback, backup/restauração, migração, incidente, usuários/papéis/convites, empresas/lojas/planos/exportação/encerramento, App Check) | F10-T04 | concluído (R-0180) |
| (não existe) | Fins de linha: `core.autocrlf` da máquina deixava 18 arquivos com CRLF na cópia de trabalho | `.gitattributes` (`* text=auto eol=lf` e binários marcados) | F0-T01 | migrado (R-0013) |
| `.firebaserc` | Só o alias `default`, apontando para a produção | Aliases da produção e da homologação, usados por `deploy:hml` e `deploy:prod` | F0-T08, F0-T11 | migrado (R-0025: alias `hml`; R-0026: os scripts de deploy usam o id do projeto, e o alias fica para uso manual) |
| `.gitignore` | Ignorados do template do Vite | Ampliado com backups, sementes, relatórios de teste e arquivos locais do Firebase | F0-T02 | migrado (R-0005) |
| `package-lock.json` | Versões travadas das dependências | Atualizado e auditado (`npm audit --omit=dev` = 0 vulnerabilidades) | F0-T09, F10-T07 | concluído (R-0018, R-0181) |
| `public/favicon.svg` | Ícone da aba (SHELL-14) | Mantido (D-66); base para `public/pwa-192.png`, `public/pwa-512.png` e `public/manifest.webmanifest` | F9-T04 | concluído (R-0169) |
| `public/logoCrodiloja.svg` | Logo do shell, do login e da barra (`App.jsx`, `LoginScreen.jsx` e `Navbar.jsx`) | Referenciado por `plataforma/config/marca.ts` (D-66): `MARCA.logo`, usado em `app/App.tsx`, `app/layout/Navbar.tsx` e, por propriedade, em `modulos/equipe/ui/TelaDeLogin.tsx` | F4-T07 | concluído (R-0092) |
