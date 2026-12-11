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
| `state/sessao` | `plataforma/aplicacao` (contexto da sessão), montado pela raiz de composição da sessão em `app/composicao.ts` (D-72). A origem atual vai para a store de `modulos/origens/ui` (F4-T01). R-0074: porta `Participacoes` (`plataforma/aplicacao/participacoes.ts`), adaptador v1 (`plataforma/infra/participacoes/v1.ts`) e store da sessão (`plataforma/ui/sessao/`: conta, contexto e ator; `useSessao` e `usePode`) |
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
| 1-22 | Configuração escrita no código, `getFirestore` sem cache, `getStorage` sem uso, `getAuth` | `src/plataforma/infra/firebase/cliente.ts` + `.env.*` + `src/plataforma/config/ambiente.js` | F0-T04, F0-T09, F3-T01 | migrado (R-0058). R-0015: a configuração foi para `.env.production`, `.env.emulator` e `.env.hml`, lida por `src/plataforma/config/ambiente.js` e `ambienteAtual.js`, com as travas de ambiente e a conexão ao emulador; R-0018: testes de unidade e tipos em JSDoc; R-0028: `getStorage`, sem uso, removido; R-0058: o cliente foi para `plataforma/infra/firebase/cliente.ts` (cache persistente com várias abas, Auth só com e-mail e senha, App Check preparado e desligado) e o arquivo saiu. R-0098: o Firestore passou a ser criado por `criarFirestore()`, pela raiz de composição (`src/app/composicao.firebase.ts`), que o descarta e cria outro quando entra uma conta diferente da última do aparelho (`src/plataforma/infra/firebase/cacheDoAparelho.ts`) |
| (não existe) | Caminhos do Firestore por empresa e loja. Hoje os nomes das coleções estão escritos em cada chamada de `firestoreService.js` | `src/plataforma/tenancy/caminhos.ts` (`criarCaminhos`, layouts `raiz` e `empresas`), `src/plataforma/registros/colecoes.ts` (declarações), `src/modulos/*/modulo.dados.ts` (as coleções de cada módulo) e `src/app/modulos.ts` (`COLECOES_DECLARADAS`) | F3-T08, F3-T03, F6-T02 | em andamento (R-0059: construtor e declarações prontos. R-0062: as declarações e as chaves de cada módulo foram para `src/modulos/<m>/colecoes.ts`; os repositórios usam as chaves, e a fachada, nos cadastros, deixou de escrever os nomes: linhas de base 48 → 10 chamadas do SDK e 46 → 13 nomes, que vão a zero na F3-T04 e na F5-T08) |
| (não existe) | Gravações espalhadas: cada função da fachada monta o próprio `writeBatch`, `runTransaction` ou `updateDoc`, com leitura de rede antes de gravar (A6) | Porta `UnidadeDeTrabalho` (`src/plataforma/aplicacao/unidadeDeTrabalho.ts`), adaptadores Firestore e memória (`src/plataforma/infra/unidadeDeTrabalho/`), portas comuns (`src/plataforma/aplicacao/{portas,armazenamentoLocal}.ts`), `src/plataforma/infra/{adaptadores,fonteDeDados}.ts` e raiz de composição (`src/app/composicao.ts`, `src/app/composicao.firebase.ts`) | F3-T09, F3-T04 | em andamento (R-0060: portas, adaptadores e composição prontos; a fachada passa a usá-los na F3-T04) |
| (não existe) | Leitura e cadastros repetidos em cada função da fachada (`onSnapshot`, `addDoc`, `updateDoc` e os metadados `criadoEm`, `atualizadoPor`, `excluido`…) | Porta `Leitor` (`src/plataforma/infra/leitura.ts`, Firestore e memória), repositório base `src/plataforma/infra/repositorioBaseV1.ts`, `src/modulos/<m>/colecoes.ts` (declarações e chaves), `src/modulos/<m>/infra/repositorios.ts` e `criarRepositorios` em `src/app/composicao.ts` | F3-T03 | migrado (R-0062) |
| (não existe) | Eventos de domínio e pontos de extensão do lote: hoje cada gravação escreve o próprio `historicoLogs` e nada reage a uma venda | `src/plataforma/dominio/eventos.ts`, `src/plataforma/eventos/registros.ts`, `src/modulos/{vendas,estoque}/dominio/eventos.ts`, `src/modulos/vendas/aplicacao/contribuidores.ts` e os registros em `src/app/composicao.ts` | F3-T10, F3-T04, F6-T10 | em andamento (R-0064: catálogo v1 e registros prontos; os casos de uso da F3-T04 os gravam; a `Auditoria` e o resumo diário na F6) |
| (não existe) | Erros do Firebase mostrados crus nas telas (`"Erro ao …: " + err.message`, 32 pontos e o login) | `src/plataforma/dominio/erros.ts` (`Result`, `ErroApp`), `src/plataforma/infra/firebase/erros.ts` (`erroDoFirebase`), `src/plataforma/i18n/erros.ts` (textos; vão para o `t()` na F4-T07) e, para as telas antigas, `src/services/erros.ts` (`mensagemParaTela`, reexportada pela fachada) | F3-T01, F3-T05, F4-T07, F5-T08 | em andamento (R-0058: as 32 telas usam `mensagemParaTela`; o login muda na F3-T05; o `src/services/erros.ts` sai na F5-T08) |

### `src/services/firestoreService.js` (1376 linhas)

**Fachada (F3, R-0011):** até a F5-T08, este arquivo continua existindo com as mesmas assinaturas, para as telas antigas, e passa a chamar os casos de uso novos. As linhas abaixo dizem para onde vai a lógica de cada trecho. O arquivo sai na F5-T08.

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 19-27 | `getAuditActor` | `src/plataforma/infra/v1.ts` (`autorV1`), com a conta vinda da porta `Autenticacao` (`AdaptadoresDoApp.autenticacao`, `src/app/composicao.firebase.ts`) | F3-T02, F3-T03, F3-T05 | migrado (R-0062: os repositórios usam `autorV1`; a cópia na fachada serve só a estoque e vendas até a F3-T04. R-0068: saiu da fachada. R-0070: a conta vem da porta do Auth) |
| 28-42 | `buildLogEntry` (`historicoLogs` com relógio do cliente) | `src/plataforma/infra/v1.ts` (`entradaDeLogV1`) e `src/plataforma/infra/repositorioBaseV1.ts` (histórico de cada gravação, relógio pela porta `Relogio`); depois, `Auditoria` com `request.time` | F3-T03, F3-T10, M013 | migrado (R-0062: os cadastros gravam pelo repositório base; a cópia na fachada serve só a estoque e vendas até a F3-T04. R-0068: saiu da fachada; todo histórico sai do repositório base ou de um evento. R-0071: cada entrada leva `appVersao`) |
| 43-51 | `attachDeletedMetadata` | `src/plataforma/infra/v1.ts` (`listaComExcluidosV1`, igual no teste diferencial) e, para o código novo, a exclusão lógica do `RepositorioBase` | F3-T02, F3-T03 | migrado (R-0062: os `ouvirParaTelaV1` dos repositórios a usam; a função saiu da fachada) |
| 68-1272 (os 9 `subscribe*`) | Erro de listener: `callback([])` ou `callback({})` em silêncio (**M8**) | `onError` do assinante (F1-T08); porta `Leitor` (`src/plataforma/infra/leitura.ts`) e `ouvirComEstado` (carregando, pronto e erro) nos `ouvir` dos repositórios | F1-T08, F3-T03, F4-T01 | migrado (R-0033: o erro chama `onError` e não troca os dados já entregues por lista vazia. R-0062: os 9 `subscribe*` delegam ao `ouvirParaTelaV1` dos repositórios, com o erro traduzido no `onError`; as stores da F4-T01 usam o `ouvir`. R-0075: os 9 `subscribe*` saíram da fachada; um listener por coleção liga as stores da sessão em `src/app/colecoesDaSessao.ts` (`ligarColecoes`), com o mesmo aviso no console e o erro original para o shell; o teste foi para `src/app/colecoesDaSessao.test.ts`) |
| 52-67 | `restoreDeletedDocument` (sem uso na interface) | `src/plataforma/infra/repositorioBaseV1.ts` (`restaurar`; só para admin a partir da F6) | F3-T03 | migrado (R-0062: a fachada acha o repositório pelo caminho da coleção) |
| 68-134 | Categorias: subscribe, add, update, delete | `src/modulos/catalogo/infra/repositorios.ts` (`categorias`) + `mapperV1.ts` | F3-T02, F3-T03, M003 | migrado (R-0062; o nome antigo no log vem do cache do aparelho quando a tela não o passa) |
| 135-204 | Coleções: CRUD e 3 aliases (`addColecao`…) | `src/modulos/catalogo/infra/repositorios.ts` (`colecoes`, o mesmo repositório das categorias) | F3-T03, F0-T13 | migrado (R-0028: aliases removidos; R-0062) |
| 207-295 | Eventos/Origens: CRUD, `setEventDeposit` e 5 aliases | `src/modulos/origens/infra/repositorios.ts` (`origens`, gravando em `Eventos` pelo `nomeNaRaiz`) | F3-T03, M004 | migrado (R-0028: os 5 aliases, sem uso, removidos; R-0062) |
| 298-389 | Depósitos: subscribe (padrão primeiro), add, update, delete | `src/modulos/estoque/infra/repositorios.ts` (`depositos`) + casos de uso `definirDepositoPadrao` e `excluirDeposito` | F3-T03, F3-T04, F7-T07 | em andamento (R-0062: repositório em uso; o `definirDepositoPadrao` atômico vem na F3-T04. R-0069: `definirDepositoPadraoV1` em `src/modulos/estoque/aplicacao/depositoPadrao.ts`, um lote só; o `excluirDeposito` e o padrão num campo só vêm na F7-T07) |
| 390-424 | `subscribeProducts` (normalização de `Nome`, `colecao` e fallbacks de foto) | `src/modulos/catalogo/infra/mapperV1.ts` (`produtoParaTelaV1` para as telas antigas, `produtoDeV1` para o código novo) + repositório de produtos | F3-T02, F3-T03 | migrado (R-0061: mapper pronto, igual ao de hoje no teste diferencial `tests/unidade/normalizacoesV1.test.ts`; R-0062: `subscribeProducts` delega a `produtos.ouvirParaTelaV1`) |
| (não existe) | Mappers v1 das outras coleções: hoje a normalização está espalhada nos `subscribe*` e nas telas | `src/modulos/{catalogo,estoque,origens,precificacao,promocoes,pagamentos,vendas}/infra/mapperV1.ts` (esquemas `zod/mini` e leitura para as entidades do domínio), `src/plataforma/infra/v1.ts` (leitura tolerante, datas, referências, autor e `historicoLogs` no formato de hoje) | F3-T02, F3-T03, F6 | em andamento (R-0061: prontos; R-0062: em uso pelos repositórios; a F6 troca pelos mappers v2) |
| 425-467 | `addProduct` | `src/modulos/catalogo/infra/repositorios.ts` (`produtos.criar`, com a coleção como referência e o log em vírgula); o caso de uso `salvarProduto` vem com o v2 | F3-T03, F7-T08 | migrado (R-0062) |
| 468-544 | `updateProduct` (grava estoque absoluto, **A4**; diff para o log) | `src/modulos/catalogo/infra/repositorios.ts` (`produtos.atualizar`, ainda com o A4) e depois `salvarProduto.ts` (sem estoque) + `Produtos/{id}/Versoes` | F3-T03, F7-T03, F7-T08 | em andamento (R-0062: no repositório, com o log em vírgula e `MUDANCA_PRECO_PRODUTO` só quando o preço mudou; o A4 sai na F7-T08) |
| 545-560 | `toggleProductActive` | `src/modulos/catalogo/infra/repositorios.ts` (`produtos.alternarAtivo`) | F3-T03 | migrado (R-0062) |
| 561-590 | `updateProductStock` (`increment(n − atual)` com valor obsoleto, **M3**) | `src/modulos/estoque/aplicacao/ajustesDeEstoque.ts` (`definirEstoqueV1`, evento `EstoqueAjustado` DEFINICAO) + `src/modulos/estoque/dominio/movimentosV1.ts` (`planejarDefinicaoV1`, para as telas novas); a transação vem na F7-T07 | F2-T07, F3-T04, F7-T07 | em andamento (R-0045: as escritas de hoje, com o M3, planejadas no domínio. R-0068: caso de uso com a base que a tela manda, como hoje; o M3 continua até a F7-T07) |
| 591-645 | `adjustProductStock` (fallback com base legada, **A1**) | `src/modulos/estoque/aplicacao/ajustesDeEstoque.ts` (`ajustarEstoqueV1`, evento `EstoqueAjustado` AJUSTE) + `src/modulos/estoque/dominio/movimentosV1.ts` (`planejarAjusteV1`, para as telas novas) | F2-T07, F3-T04, M008 | migrado (R-0045: as escritas de hoje planejadas no domínio, com a base que a tela mostra. R-0068: caso de uso; sem a informação da entrada, lê o produto no cache do aparelho, não no servidor; A1 até a M008) |
| 646-677 | `replenishStockBatch` (estoura acima de 500) | `src/modulos/estoque/aplicacao/ajustesDeEstoque.ts` (`reporEstoqueV1`: lotes ≤ 400, evento `EstoqueAjustado` REPOSICAO) + `src/modulos/estoque/dominio/movimentosV1.ts` (`planejarReposicaoV1`, para as telas novas) | F2-T07, F3-T04 | migrado (R-0045: as escritas de hoje planejadas no domínio. R-0068: caso de uso em lotes de até 400 itens; corrige o estouro acima de 500) |
| 678-694 | `deleteProduct` | `src/modulos/catalogo/infra/repositorios.ts` (`produtos.excluir`, lógica) | F3-T03 | migrado (R-0062) |
| 695-715 | `subscribeSales` (todas as vendas; fallback vaza listener, **M8**) | `data/repositories/vendasRepository.ts` (por período, paginado e incremental) | F1-T08, F3-T03, F9-T02 | em andamento (R-0033: a leitura de reserva, sem ordenação, é cancelada junto com a principal e avisa o erro pelo `onError`. R-0062: em `src/modulos/vendas/infra/repositorios.ts` (`vendas.ouvirParaTelaV1` e `ouvir`), com a mesma reserva; o período e a paginação vêm na F9-T02) |
| 716-789 | `createSale` (`getDoc` por item, base legada **A1**, sem offline **A6**) | `src/modulos/vendas/aplicacao/registrarVenda.ts` (`registrarVendaV1`: id no aparelho, um lote só com a venda, a baixa, os contribuidores e o evento `VendaRegistrada`; base do depósito do produto em cache) + `src/modulos/estoque/dominio/movimentosV1.ts` (`planejarBaixaDaVendaV1`, A1) + `src/modulos/estoque/aplicacao/escritasV1.ts` | F2-T07, F3-T04, F7-T02 | migrado (R-0045: a baixa de hoje planejada no domínio. R-0065: A6 corrigido; a fachada chama o caso de uso e volta depois da gravação no aparelho. R-0071: a venda grava `appVersao`); R-0109: o `createSale` saiu da fachada; o PDV chama o caso de uso por `registrarVenda`, e a recusa do servidor vai para o console pelo `useFinalizarVenda`; R-0110: o `registrarVenda` também saiu da fachada; a tela do PDV recebe o caso de uso `vendas.registrar` pelo `ProvedorDoPdv` |
| 790-889 | `updateSale` (sem recálculo **A9**; aceita venda cancelada **M2**) | `src/modulos/vendas/aplicacao/editarVenda.ts` (`editarVendaV1`: transação, evento `VendaEditada`, contribuidores) + `src/modulos/vendas/dominio/eventos.ts` (`vendaEditadaDeV1`, `itensEmTextoV1`) + `src/modulos/estoque/dominio/movimentosV1.ts` (`diferencaDaEdicaoV1`, `planejarEdicaoV1`) | F2-T07, F3-T04, F7-T04 | em andamento (R-0045: a diferença de estoque e as escritas de hoje no domínio. R-0067: M2 corrigido, em transação, relendo a venda gravada; o recálculo, A9, vem na F7-T04); R-0111: o `updateSale` saiu da fachada; o `editarVenda` dela entrega o caso de uso `vendas.editar` ao modal do módulo, até a F5-T04.a |
| 890-962 | `deleteSale` (estorno não idempotente, **M1**) | `src/modulos/vendas/aplicacao/cancelarVenda.ts` (`cancelarVendaV1`: transação, eventos `VendaCancelada` e `EstoqueAjustado`, contribuidores) + `src/modulos/estoque/dominio/movimentosV1.ts` (`planejarEstornoV1`) | F1-T06, F2-T07, F3-T04, F7-T05 | migrado (R-0045: o estorno de hoje planejado no domínio. R-0036: `runTransaction` relê a venda e os produtos e recusa a venda já cancelada; o estorno por depósito, inclusive a base legada do A1, não mudou. Assinatura `deleteSale(saleOrId)`: os itens e o depósito vêm do documento. R-0066: no caso de uso, com o mesmo comportamento; a fachada só o chama) |
| 963-995 | `getProductStock` (ignora o estoque implícito do padrão, **A2**) | `src/modulos/estoque/dominio/estoqueV1.ts` (`consultarEstoqueV1`, com o A2; depois o v2) | F2-T07, F2-T10, M008 | em andamento (R-0045: domínio pronto, igual ao de hoje no teste diferencial; hoje nas linhas 944-975); R-0056: removido do service (as telas usam `consultarEstoqueV1`; a cópia literal fica em `tests/referencia/v1/estoque.js`) |
| 996-1083 | Regras de preço: subscribe, add, update, toggle, delete | `src/modulos/precificacao/infra/repositorios.ts` (`regras`); depois id = `origemId` e `Versoes` | F3-T03, M009, F7-T03 | em andamento (R-0062: repositório em uso; o id por origem vem na M009 e as versões na F7-T03) |
| 1084-1162 | `getEffectiveProductPriceDetails` e `getEffectiveProductPrice` | `src/modulos/precificacao/dominio/cadeiaDePreco.ts` (`resolverPrecoUnitario`, elos no registro `precificacao.elos`) + `legado.ts` (`regraDeLegado`, `itemPrecificavelDeProdutoV1`, `origemPrecoV1`) | F2-T03, F2-T10 | em andamento (R-0041: domínio pronto e igual ao de hoje no teste diferencial `tests/unidade/diferencial/precificacao.test.ts`; hoje nas linhas 1066-1137; as telas trocam na F2-T10); R-0052: removido do service (o PDV era o único usuário; a cópia literal fica em `tests/referencia/v1/precos.js`) |
| 1163-1258 | Promoções: subscribe (ativas primeiro), add, update, toggle, delete | `src/modulos/promocoes/infra/repositorios.ts` (`promocoes`); as `Versoes` vêm na F7-T03 | F3-T03, M010, F7-T03 | em andamento (R-0062: repositório em uso) |
| 1259-1292 | Formas de pagamento: subscribe e save (`merge:true` mistura o formato antigo e o novo) | `data/repositories/configuracoesRepository.ts` + `domain/pagamentos/normalizarConfig.ts` | F2-T05, F2-T14, F3-T03, M011 | em andamento (R-0050: o padrão de quando a configuração não existe, linhas 1241-1258, vira o inicializador da loja, `src/modulos/pagamentos/dominio/inicializacao.ts`. R-0043: normalização em `src/modulos/pagamentos/dominio/configuracao.ts`, `normalizarFormasV1` e `configDePagamentosDeLegado`; o repositório vem na F3-T03. R-0062: `src/modulos/pagamentos/infra/repositorios.ts` (`formas`), com o mesmo `merge`) |
| 1293-1375 | `calculateCartPromotions` | `src/modulos/promocoes/dominio/promocao.ts` (`calcularPromocoesV1`, estratégias `lote` e `atingiu` no registro `promocoes.estrategias`) + `legado.ts` (`promocaoDeLegado`, `linhaDeItemV1`) e `domain/checkout/` | F2-T04, F2-T10, F7-T01 | em andamento (R-0042: domínio pronto; hoje nas linhas 1275-1355; igual ao de hoje no teste diferencial, salvo o meio centavo explicado; as telas trocam na F2-T10); R-0052: removido do service (o PDV era o único usuário; a cópia literal fica em `tests/referencia/v1/promocoes.js`) |
| 1376 | Re-export de `storageService` | Removido (importar de `shared/lib/imagem`) | F3-T03 | em andamento (R-0028: sobra só `convertImageToWebP`) |

### `src/services/storageService.js` (88 linhas)

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 6-75 | `convertImageToWebP` | `shared/lib/imagem/converterParaWebP.ts` (+ geração de miniatura) | F2-T02, M007 | planejado |
| 76-88 | `uploadProductImage` (devolve o dataURL) e `deleteProductImage` (vazia) | `data/imagens/ImageStore.ts` (adapter Firestore; Storage no futuro, D-21) | F3-T03 | removido (R-0028: sem uso; o `ImageStore` da F3-T03 nasce do zero) |

---

## Shell

### `src/main.jsx` (10 linhas; desde o R-0081, `src/app/main.tsx`)

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 1-10 | `createRoot` + `StrictMode` + `index.css` | `src/app/main.tsx` | F4-T02 | em andamento. R-0015: no modo emulador, só renderiza depois de confirmar que o emulador responde (F0-T04). R-0078: renderiza `Rotas` (`src/app/router.tsx`, `BrowserRouter`) no lugar do `App`; a mudança para `app/main.tsx` fica com a F4-T02.d. R-0081: movido com `git mv` para `src/app/main.tsx`, em TypeScript; o `index.html` e o `knip.json` apontam para ele. Concluído |

### `src/App.jsx` (281 linhas; desde o R-0081, `src/app/App.tsx` e `src/app/layout/AppShell.tsx`)

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 25-54 | 16 `useState` globais (dados das 9 coleções, sessão, tema, header) | Stores Zustand: sessão em `src/plataforma/ui/sessao/`; coleções e origem nos `ui/` dos módulos donos | F4-T01 | em andamento (R-0074: a sessão da conta é aberta depois do login, por `abrirSessaoDaConta` em `src/app/composicao.firebase.ts`, com o ator das participações v1, e chega às telas pelo `ProvedorDaSessao`; os listeners só abrem com a sessão aberta. R-0075: os 9 `useState` das coleções viraram as stores da sessão, lidas por `useValores` (`src/plataforma/ui/dados/`). Origem atual na F4-T01.b; tema e header na T03 e na T02) R-0097: a sessão passou a ser aberta e descartada pelo `EmpresaLojaGate` (`src/app/gates/EmpresaLojaGate.tsx`), que decide a loja (`src/app/gates/entrada.ts`); saíram `abrirSessaoDaConta`, `sessaoDaContaAtual` e `src/app/useSessaoDaConta.ts`, e a fachada recebe a sessão por `src/app/sessaoAtiva.ts` |
| 55-82 | Tema: aplica `data-theme`, salva em `localStorage` e alterna | `app/providers/ThemeProvider.tsx` | F4-T03 | planejado (R-0081: o código foi, sem mudança, para `src/app/App.tsx`; o provider continua com a F4-T03). R-0083: `src/app/providers/TemaProvider.tsx` (no `router.tsx`, em volta do `App`) e `src/app/providers/tema.ts` (`useTema`, `lerTemaSalvo`, `CHAVE_DO_TEMA`). Concluído |
| 83-91 | `onAuthStateChanged` direto | porta `Autenticacao` (`src/plataforma/aplicacao/autenticacao.ts`, adaptador `src/plataforma/infra/auth/firebase.ts`) + `app/providers/AuthProvider.tsx` | F3-T05, F4-T03 | em andamento (R-0070: `autenticacao().observarConta`, pela raiz de composição; o `user` virou `{ uid, email }`. O provider vem na F4-T03) |
| 92-123 | 9 listeners sem filtro; **A5** em 97-102 (closure de `currentEventId`) | `state/sync` (inicialização única) + `state/sessao` (origem validada) | F1-T03, F1-T08, F4-T01 | em andamento (R-0033: `avisarFalha` liga cada listener a um aviso fixo, um por código de erro na sessão, M8; R-0034: o listener de origens usa `setCurrentEventId((atual) => atual || list[0].id)`, sem a closure obsoleta, A5. Validar a origem salva, M15, fica para a F4-T01. R-0075: os 9 listeners viraram stores da sessão (uma por coleção, no `ui/` do módulo dono, `src/modulos/*/ui/stores.ts`), ligadas por `sessao.ligarColecoes` no `App.jsx`; o aviso fixo do M8 continua no shell; a regra do A5 assina a store das origens até a F4-T01.b). R-0076: a origem atual saiu do `App.jsx` para `src/modulos/origens/ui/origemAtual.ts` (seleção validada da sessão, `src/plataforma/ui/dados/selecao.ts`), que cobre o A5 e o M15 R-0097: o efeito que liga as stores e mostra o aviso do M8 foi do `App.tsx` para `src/app/useColecoesLigadas.ts`, usado pelo `EmpresaLojaGate` |
| 124-172 | Detecção de celular deitado e header oculto | `shared/hooks/useMediaQuery.ts` + CSS do layout | F4-T05, F5-T03 | planejado (R-0081: o código foi, sem mudança, para `src/app/layout/AppShell.tsx`). R-0105: o hook existe (`src/plataforma/ui/hooks/useMediaQuery.ts`, com `useCelularDeitado` e `useTablet` pelas consultas de `MEDIAS` em `config/breakpoints.ts`); o shell passa a usá-lo na F5-T02.d. R-0106: o `AppShell` usa o `useCelularDeitado` (sem os ouvintes de `resize` e `orientationchange`) e o `AppShell.module.css`. Concluído |
| 173-179 | `handleTabChange` | `app/router.tsx` (rotas) | F4-T02 | em andamento (R-0078: a aba ativa vem da URL, `lerRota` em `src/app/rotas.ts`; trocar de aba navega para `/e/{empresa}/l/{loja}/{secao}`, e o shell redireciona por `destinoDaRota`). R-0081: em `src/app/layout/AppShell.tsx`. Concluído |
| 180-281 | Render com abas `&&`, que desmontam a view (**M7**) | `app/router.tsx` + `app/layout/AppShell.tsx` | F4-T02 | em andamento (R-0078: a seção vem da URL; as telas ainda desmontam ao trocar até a F4-T02.b, com o `<Activity>`). R-0079: cada seção monta na 1ª visita e depois fica num `<Activity>` escondido (M7); a mudança para `app/` fica com a F4-T02.d. R-0081: em `src/app/layout/AppShell.tsx` (as telas antigas passam por `src/app/layout/telasAntigas.ts`, sem conferência de tipos das props até a F5); o carregamento, o login e o destino da rota em `src/app/App.tsx`. Concluído. R-0099: as telas das seções vêm sob demanda, cada uma num bloco (`src/app/layout/telasAntigas.ts`, `React.lazy` com `Suspense` no `AppShell`), precarregadas depois do login; tudo o que vem depois do login foi para `src/app/AppDaConta.tsx`, carregado sob demanda pelo `App.tsx` |

### `src/components/Navbar.jsx` (295 linhas; removido no R-0088, hoje `src/app/layout/Navbar.tsx` e `SeletorOrigem.tsx`)

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 17-34 | Props e `sortedEvents` | `app/layout/Navbar.tsx` + `app/layout/OrigemSelector.tsx` | F4-T05 | concluído (R-0088: `src/app/layout/Navbar.tsx` e `src/app/layout/SeletorOrigem.tsx`, em TypeScript; o tema vem do `useTema`) |
| 35-47 | `handleLogout` (`signOut` direto) | `AuthProvider.sair()` + `ConfirmProvider` | F3-T05, F4-T05 | em andamento (R-0070: `autenticacao().sair()`, pela porta do Auth; o provider vem na F4. R-0088: em `src/app/layout/Navbar.tsx`, com o `confirmDialog` da fila, R-0082. R-0098: pela `sairComAviso` de `src/app/sair.ts`, que só sai sem envios pendentes) |
| 48-295 | Render (estilos inline, abas, botão de origem) | `Navbar.tsx` + `Navbar.module.css` | F5-T01, F5-T02 | em andamento (R-0088: o render foi, sem mudança visível, para `src/app/layout/Navbar.tsx` (as 4 abas por uma lista) e `SeletorOrigem.tsx`; os estilos continuam inline até a F5. R-0095: as abas vêm das seções que os módulos declaram no `modulo.ui.ts`, por `src/app/modulos.ui.ts`). R-0106: `Navbar.module.css` e `SeletorOrigem.module.css`, sem estilo na linha nem cor literal (a regra da barra compacta saiu do `base.css` para o módulo; a camada da barra é o token novo `--camada-cabecalho`); a aba atual tem `aria-current="page"`. Concluído |
| (não existe) | Versão do app ao lado do nome (SHELL-27), só com largura ≥ 900 px | `plataforma/config/versao.ts` (`VERSAO_DO_APP`), lida pelo `Navbar.tsx`; o estilo vai para o `Navbar.module.css` | F0-T14, F5-T01 | em andamento (R-0020: `<span className="versao-do-app">` e classes em `src/index.css`). R-0106: as classes `versao-do-app` continuam globais no `base.css` (os testes E2E e o `test:visual` as usam como seletor); o resto da barra está no `Navbar.module.css`. Concluído |

### `src/components/Auth/LoginScreen.jsx` (230 linhas; removido no R-0089, hoje `src/modulos/equipe/ui/TelaDeLogin.tsx`)

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 6-43 | Estado e `handleLogin` (mapa de erros SHELL-24) | `features/auth/LoginPage.tsx` + `src/plataforma/i18n/erros.ts` (`mensagemDoLogin`) + porta `Autenticacao` | F3-T05, F4-T05 | em andamento (R-0070: `autenticacao().entrar` e `mensagemDoLogin`, com os textos de hoje; a tela nova vem na F4-T05). R-0089: em `src/modulos/equipe/ui/TelaDeLogin.tsx`, que recebe `entrar` por props (o `App.tsx` passa `autenticacao().entrar`) |
| 44-230 | Render | `LoginPage.tsx` + `LoginPage.module.css` | F5-T02 | em andamento (R-0089: o render foi, sem mudança visível, para `TelaDeLogin.tsx`; os rótulos de e-mail e senha ganharam `htmlFor` ligado aos campos; os estilos continuam inline até a F5). R-0106: `src/modulos/equipe/ui/TelaDeLogin.module.css`, sem estilo na linha nem cor literal (o degradê do botão pelos canais `--rgb-ceu` e `--rgb-ceu-escuro`); o botão de mostrar a senha ganhou nome e estado, e o erro é anunciado (`role="alert"`). Concluído |
| (não existe) | Versão do app no rodapé do login (SHELL-27) | `LoginPage.tsx`, com `VERSAO_DO_APP` | F0-T14, F5-T02 | em andamento (R-0020). R-0089: a `TelaDeLogin` recebe a versão pela prop `versao` |

---

## Componentes comuns

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| `Common/ConfirmModal.jsx` 4-24 | Singleton `confirmDialog` (segunda chamada deixa a primeira pendente, **M20**) | `app/providers/ConfirmProvider.tsx` (fila) + hook `useConfirm` | F4-T03 | em andamento (R-0082: a fila está em `src/plataforma/ui/confirmacao/fila.ts`, e o `confirmDialog` e o `ConfirmModal` a usam, M20; o provider e o hook ficam para a F5-T02, com o diálogo novo). Removido (R-0103): a fila e a fachada `confirmDialog` em `src/plataforma/ui/confirmacao/confirmar.ts`, sem provider nem hook (a fila é única para o app, como antes); as telas antigas e a `Navbar` importam dali |
| `Common/ConfirmModal.jsx` 25-180 | UI do diálogo | `shared/ui/ConfirmDialog.tsx` sobre `shared/ui/Modal.tsx` | F5-T02 | removido (R-0103): `src/plataforma/ui/componentes/ConfirmDialog.tsx` (+ `.module.css`) sobre `Modal.tsx` (portal, `<dialog open>` com `aria-modal`, foco preso, ESC empilhado por `plataforma/ui/hooks/useEscapeKey.ts` e foco devolvido); o foco inicial no confirmar substitui o `autoFocus`; o X ganhou nome (`aria-label`) |
| `Common/ToastContainer.jsx` 5-24 | Singleton com Set de listeners | `app/providers/ToastProvider.tsx` + hook `useToast` | F4-T03 | em andamento (R-0083: a lista está numa store sem React, `src/plataforma/ui/avisos/toasts.ts`, atrás da mesma fachada `toast`; o `ToastContainer` a lê com `useSyncExternalStore`. O hook vem com o toast novo, na F5-T02). Removido (R-0103): a fachada `toast` em `src/plataforma/ui/avisos/toast.ts`, sem provider nem hook, com as mesmas durações |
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
| 228-244 | `categoryMap` (sem uso) e `productCategoryMap` | Seletores da store (`categoryMap` descartado) | F0-T13, F4-T01 | em andamento (R-0028: `categoryMap` removido); R-0108: o mapa produto → categoria do ranking está em `categoriasDoPdv` (`src/modulos/vendas/ui/pdv/catalogoDoPdv.ts`): concluído |
| 245-257 | `promoCalculation` | `src/modulos/vendas/dominio/checkout/checkoutV1.ts` (`calcularDescontoAutomaticoV1`) via `features/pdv/hooks/useCheckout.ts` | F2-T06, F2-T10 | concluído (R-0044: domínio pronto; hoje nas linhas 233-244; o PDV troca na F2-T10); R-0051: conferido pelo diferencial contra a cópia literal em `tests/referencia/v1/checkout.js` e pelo golden master; R-0052: o PDV usa o domínio (F2-T10a); R-0110: `useVendaDoPdv.ts` calcula pelo `calcularCheckoutV1` |
| 258-273 | Desconto da forma de pagamento (3 normalizações) | `domain/pagamentos` | F1-T07, F2-T05, F2-T06 | concluído (R-0043: `descontoDaForma` e `taxaDaForma` em `src/modulos/pagamentos/dominio/configuracao.ts`; o PDV troca na F2-T10. R-0032: `paymentDiscountConfig` normaliza uma vez, e o rótulo do resumo, em `renderCartContent`, lê a mesma configuração do cálculo, M5); R-0052: o PDV usa o domínio (F2-T10a); R-0110: `useVendaDoPdv.ts` lê a configuração com `configDePagamentosDeLegado` |
| 274-309 | Desconto automático + 2 efeitos de sincronização (**M6**) | `src/modulos/vendas/dominio/checkout/campoDeDesconto.ts` (`sincronizarComAutomatico` e os botões) + `useCheckout` (`checkout@2` na F7) | F2-T06, F2-T10, F7-T01, F7-T02 | concluído (R-0044: a máquina de hoje, com o M6, num reducer puro; hoje nas linhas 263-296 e 861-937); R-0052: o PDV usa o domínio (F2-T10a); R-0110: o efeito de sincronização está em `useVendaDoPdv.ts`, com o M6 como hoje; o `checkout@2` (D-09) é da F7-T01 e da F7-T02 |
| 310-320 | `handleToggleCategory` | `src/modulos/vendas/ui/pdv/PainelDoCatalogo.tsx` (`alternar`) e `FiltroDeCategorias.tsx` | F5-T03 | concluído (R-0108) |
| 321-414 | Produtos ativos, vendas por categoria (6 meses), ordenação e agrupamento | `src/modulos/catalogo/dominio/catalogoV1.ts` (`produtosAtivosV1`, `contarVendasPorCategoriaV1` com "agora" injetado, `ordenarCategoriasPorVendasV1`, `agruparCatalogoDoPdvV1`) + `features/pdv/hooks/useCatalogoPdv.ts`; ranking por agregação na F9-T03 | F2-T08, F2-T10, F5-T03, F9-T03 | em andamento (R-0046: domínio pronto; hoje nas linhas 309-397); R-0052: o PDV usa o domínio (F2-T10a); R-0108: a tela lê as listas por `src/modulos/vendas/ui/pdv/catalogoDoPdv.ts` (`produtosDoPdvV1`, `categoriasDoPdv`, `gruposDoPdv`), com o "agora" injetável; sobra o ranking por agregação (F9-T03) |
| 415-508 | `addToCart`, recálculo, `updateQuantity`, `removeFromCart` (sem uso), `clearCart` | `src/modulos/vendas/dominio/checkout/carrinho.ts` (`adicionarAoCarrinho`, `alterarQuantidade`, `reprecificarCarrinho`) + `state/carrinho.ts` (reducer persistido, D-24) | F2-T06, F2-T10, F4-T01, F5-T03 | concluído (R-0044: as operações de hoje no domínio; hoje nas linhas 403-491); R-0052: o PDV usa o domínio (F2-T10a. R-0077: o estado do carrinho (itens, forma, observação e campo) saiu dos `useState` para o rascunho da sessão, `src/modulos/vendas/ui/carrinho.ts` com `useParteDoCarrinho`, guardado por conta, empresa e loja; o reducer da F5-T03 parte dele); R-0109: as linhas do carrinho (− e +, limpar) são o `CarrinhoDaVenda` (`src/modulos/vendas/ui/pdv/carrinho/`), e o `PDVView` ignora toda mudança enquanto a venda é gravada (M10); R-0110: as ações (`adicionar`, `alterarQuantidade`, `limpar`, `mudarCampo` e `escolherForma`) e o recálculo de preços (com `useEffectEvent`) estão em `useVendaDoPdv.ts`, travadas durante a gravação (M10) |
| 509-524 | `subtotal` e `discountValue` | `src/modulos/vendas/dominio/checkout/checkoutV1.ts` (`descontoDoCampo`) e `carrinho.ts` (`subtotalDoCarrinho`) | F2-T06, F2-T10 | concluído (R-0044: domínio pronto; hoje nas linhas 493-507); R-0051: conferido pelo diferencial contra a cópia literal em `tests/referencia/v1/checkout.js` e pelo golden master; R-0052: o PDV usa o domínio (F2-T10a); R-0110: `useVendaDoPdv.ts` |
| 525-652 | `handleFinalizeSale` (comissão, taxa, natureza, payload, `clearCart` depois do `await` **M10**) | `useCheckout` + `data/use-cases/vendas/registrarVenda.ts` | F2-T06, F2-T10, F3-T04, F5-T03 | concluído (R-0044: comissão, taxa, líquido, natureza e depósito em `src/modulos/vendas/dominio/checkout/checkoutV1.ts` (`calcularCheckoutV1`, `naturezaDoDescontoV1`, `depositoDaVendaV1`); o payload e o M10 ficam para a F2-T10 e a F3-T04); R-0051: conferido pelo diferencial contra a cópia literal em `tests/referencia/v1/checkout.js` e pelo golden master; R-0052: o PDV usa o domínio (F2-T10a); R-0109: a gravação, os avisos e o que sai do carrinho estão em `src/modulos/vendas/ui/pdv/useFinalizarVenda.ts`, sobre o caso de uso `vendas.registrar` (pela fachada, `registrarVenda`, até a T03.b2): o carrinho fica travado durante a gravação e sai só o que foi vendido (`descartarVendaEnviada`, em `src/modulos/vendas/dominio/checkout/carrinho.ts`; **M10 corrigido**); o `PDVView` ainda monta o documento da venda e abre a venda registrada (T03.b2); R-0110: o documento da venda (`vendaDoPdvV1`) e o resumo da venda registrada estão em `useVendaDoPdv.ts` (`finalizar`), sobre o `useFinalizarVenda`; o caso de uso chega pelo `ProvedorDoPdv`, sem a fachada |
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

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 19-43 | `formatDateToISO`, `getDefaultDates`, `getSaleDateObj` (duplicado) | `src/plataforma/dominio/datas.ts` (`dataIsoLocal`, `periodoAteHoje`, `dataDoInstante`) | F2-T02, F2-T10 | em andamento (R-0040: domínio pronto, com o "agora" por parâmetro; a tela troca na F2-T10); R-0053: a lista de vendas usa o domínio (F2-T10b) |
| 61-91 | Listas ordenadas, opções dos filtros e `productsMap` | Seletores da store | F4-T01 | planejado |
| 92-137 | `filteredSales` (usa a categoria **atual** do produto, **M11**) | `src/modulos/vendas/dominio/filtroDeVendasV1.ts` (`filtrarVendasV1`, com o M11; só snapshot na F7-T06, D-13) | F2-T08, F2-T10, F7-T06 | em andamento (R-0046: o filtro de hoje no domínio; hoje nas linhas 92-135); R-0053: a lista de vendas usa o domínio (F2-T10b) |
| 138-154 | `totalRevenue` e `priceRulesByEventId` (a última regra, **M4**) | `domain/vendas/kpis.ts`; a regra pela última em `src/modulos/precificacao/dominio/regra.ts` (`resolverRegraAtivaPelaUltima`, M4) | F2-T03, F7-T06 | em andamento (R-0041: a escolha da regra pela última está no domínio, até a M009) |
| 155-243 | Diferença de preço pela regra (item e venda) | `domain/vendas/diferencaRegra.ts` (preço de tabela gravado) | F7-T06 | planejado |
| 244-273 | KPIs: faturamento original, ticket, itens e lucro (3 fórmulas) | `domain/vendas/kpis.ts` + `domain/checkout/lucro.ts` (Q-02) | F7-T06 | planejado |
| 274-293 | `handleDelete` (sem trava, **M1**) | Caso de uso `cancelarVenda` + `useAsyncAction` | F1-T06, F7-T05 | em andamento (R-0036: `cancelandoId` trava o botão "Cancelar" da venda durante o cancelamento). R-0105: o hook existe (`src/plataforma/ui/hooks/useAsyncAction.ts`, trava por referência); a tela de Vendas passa a usá-lo na F5-T04.a |
| 294-309 | `formatDateTime` | `src/plataforma/dominio/datas.ts` (`formatarMomentoDaVenda`) | F2-T02, F2-T10 | em andamento (R-0040: domínio pronto; hora no idioma do aparelho e data em pt-BR, como hoje; a tela troca na F2-T10); R-0053: a lista de vendas usa o domínio (F2-T10b) |
| 310-816 | Render: filtros, KPIs, lista e card | `features/vendas/`: `VendasPage`, `VendasFiltros`, `VendasKpis`, `VendaCard` | F5-T04 | planejado |

### `src/components/Vendas/EditSaleModal.jsx` (970 linhas)

O arquivo saiu na F5-T04.b (R-0111): a edição é `src/modulos/vendas/ui/historico/editar/EditarVendaModal.tsx`, que o `VendasList.jsx` abre até a F5-T04.a.

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 18-57 | Carga e normalização da venda (props copiadas em efeito; primeiro frame vazio) | `src/modulos/vendas/dominio/edicao/edicaoV1.ts` (`itemDaEdicaoDeLegado`) + `features/vendas/editar/useEditarVenda.ts` (reducer iniciado uma vez) | F2-T06, F2-T10, F5-T04 | em andamento (R-0044: a normalização dos itens no domínio); R-0054: a edição usa o domínio (F2-T10c); R-0111: concluído em `src/modulos/vendas/ui/historico/editar/useEditarVenda.ts` (o estado nasce da venda uma vez só, ao montar; o modal monta com a chave da venda, M12) |
| 58-73 | Origens ordenadas e produtos disponíveis (inclui inativos, **M19**) | Seletores + busca sem acento + inativo sinalizado | F5-T04, F7-T04 | planejado; R-0111: a ordem A-Z vem de quem abre o modal (o `VendasList`) e a busca de hoje (até 15 pelo nome, inclui inativos) está em `src/modulos/vendas/ui/historico/editar/AdicionarProduto.tsx`; a busca sem acento e o inativo sinalizado (M19) seguem na F7-T04 |
| 74-139 | Subtotal, total, custo, lucro e prévia de estoque | `src/modulos/vendas/dominio/edicao/edicaoV1.ts` (`totaisDaEdicaoV1`) + `src/modulos/estoque/dominio/movimentosV1.ts` (`diferencaDaEdicaoV1`, R-0045) | F2-T06, F2-T07, F2-T10, F7-T04 | em andamento (R-0044: subtotal, total, custo, lucro sem taxa e líquido no domínio; a prévia de estoque é da F2-T07); R-0054: a edição usa o domínio (F2-T10c); R-0111: a tela calcula em `src/modulos/vendas/ui/historico/editar/useEditarVenda.ts` (`totais` e `previa`) |
| 140-206 | Handlers de itens (quantidade, preço, remover, adicionar com preço de tabela) | `src/modulos/vendas/dominio/edicao/edicaoV1.ts` (`editarQuantidadeV1`, `editarPrecoV1`, `itemNovoDaEdicaoV1`, com o M19) + reducer de `useEditarVenda` (item novo com preço da época, D-14) | F2-T06, F2-T10, F5-T04, F7-T04 | em andamento (R-0044: as regras de hoje no domínio); R-0054: a edição usa o domínio (F2-T10c); R-0111: as ações estão em `src/modulos/vendas/ui/historico/editar/useEditarVenda.ts` (`useState`, sem reducer; o preço da época, D-14, é da F7-T04) |
| 207-284 | `handleSubmit` (copia a taxa antiga, **A9**) | Caso de uso `editarVenda` | F7-T04 | planejado; R-0054: totais, natureza do desconto e itens gravados pelo domínio (`totaisDaEdicaoV1`, `naturezaDaEdicaoV1`, `itemGravadoDaEdicaoV1`); a cópia da taxa (A9) continua; R-0111: o mesmo documento é montado em `src/modulos/vendas/ui/historico/editar/useEditarVenda.ts` (`salvar`, com `useAsyncAction`) e vai para o caso de uso `vendas.editar`, que devolve um `Result` |
| 285-970 | Render (`<form onSubmit>`: Enter salva, **A8**) | `features/vendas/editar/EditarVendaModal.tsx` + subcomponentes | F1-T04, F5-T04 | em andamento (R-0035: o `<form>` só impede o envio, e o botão "Salvar Alterações" é `type="button"` com `onClick={handleSubmit}`, A8); R-0111: concluído em `src/modulos/vendas/ui/historico/editar/EditarVendaModal.tsx` sobre o `Modal` da plataforma (sem fechar no ESC nem no fundo, VENEDI-14), com `DadosDaEdicao`, `ItensDaEdicao`, `AdicionarProduto`, `TotaisDaEdicao` e `PreviaDoEstoque`, cada um com o seu módulo de CSS |

---

## Produtos

### `src/components/Produtos/ProdutosManager.jsx` (3875 linhas)

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 48-77 | Helpers de moeda (duplicados em RegraPrecoModal) | `src/plataforma/dominio/dinheiro.ts` e `dinheiroLegado.ts` (`lerCampoDeReaisV1`, `formatarReaisV1`, `mascararCentavosV1`) + `plataforma/ui/CurrencyInput.tsx` | F2-T01, F2-T10, F5-T02 | em andamento (R-0040: domínio pronto; a tela troca na F2-T10); R-0056: a tela usa o domínio (F2-T10e) |
| 78-191 | `groupProducts` (grupos "Sem Categoria" com ids órfãos) | `src/modulos/catalogo/dominio/catalogoV1.ts` (`agruparProdutosV1`, uma implementação para os dois sentidos) | F2-T08, F2-T10, F7-T09 | em andamento (R-0046: domínio pronto, com as semânticas de "sem" de hoje; hoje nas linhas 77-189); R-0056: a tela usa o domínio (F2-T10e) |
| 192-277 | 46 `useState` + efeitos (depósito salvo inválido **M15**, edição inline **M16**) | Stores + hooks por aba | F4-T01, F5-T05 | em andamento (R-0076: o depósito escolhido saiu do `useState` e do `localStorage` e vem da sessão por props, de `src/modulos/estoque/ui/depositoSelecionado.ts`, validado contra os depósitos (M15); o resto na F5-T05) |
| 278-309 | Depósito padrão, depósito selecionado e valor em estoque | `src/modulos/estoque/dominio/estoqueV1.ts` (`depositoPadraoV1`, `valorEmEstoqueV1`) + seletores | F2-T07, F2-T10, F4-T01 | em andamento (R-0045: domínio pronto; hoje nas linhas 276-294); R-0056: a tela usa o domínio (F2-T10e) |
| 310-369 | Listas ordenadas, opções, filtro de produtos (**M13**) e agrupamento | `src/modulos/catalogo/dominio/catalogoV1.ts` (`filtrarProdutosV1`, `casaComFiltroV1`, `opcoesDoFiltroV1`) + `features/catalogo/hooks/useFiltrosProdutos.ts` | F2-T08, F2-T10, F5-T05 | em andamento (R-0046: o filtro de hoje no domínio; hoje nas linhas 308-362); R-0056: a tela usa o domínio (F2-T10e) |
| 370-476 | Modal de produto: abrir, editar, foto, salvar (estoque absoluto **A4**; 1ª categoria **M13**) | `features/catalogo/produtos/ProdutoFormModal.tsx` + caso de uso `salvarProduto` | F5-T05, F7-T08, F7-T09 | planejado |
| 477-506 | Excluir e ativar/desativar produto | Ações do `ProdutoCard.tsx` | F5-T05 | planejado |
| 507-536 | Definir estoque e ±1 (sem trava, **M3**) | `features/catalogo/estoque/` + casos de uso de estoque | F5-T05, F7-T07 | planejado |
| 537-627 | Reposição em lote (abrir, quantidades, ±, confirmar) | `features/catalogo/estoque/ReposicaoLoteModal.tsx` + `reporEstoque` | F5-T05 | planejado |
| 628-724 | Categorias e coleções (handlers espelhados) | `features/catalogo/taxonomia/` (componente genérico) | F5-T05 | planejado |
| 725-800 | 3 pipelines de filtro e agrupamento (estoque e reposição) | `src/modulos/catalogo/dominio/catalogoV1.ts` (`filtrarEstoqueV1`, `filtrarProdutosV1`) + `useFiltrosProdutos` (pipeline único) | F2-T08, F2-T10, F5-T05 | em andamento (R-0046: os filtros de hoje no domínio; hoje nas linhas 724-797); R-0056: a tela usa o domínio (F2-T10e) |
| 801-940 | Início do render: contêiner, título, as 4 abas com contagens e os botões "Novo Produto" e "Reposição de Estoque" (PROD-01 a PROD-03) | `features/catalogo/CatalogoLayout.tsx` (título e abas), com uma rota por aba | F4-T02, F5-T05 | em andamento (R-0080: a aba interna vem da URL pelas props `abaInterna` e `trocarAbaInterna`, sub-rotas em `src/app/rotas.ts`; o layout novo é da F5-T05. R-0095: as sub-rotas são declaradas em `src/modulos/catalogo/modulo.ui.ts`) |
| 941-1521 | Seção: lista de produtos | `features/catalogo/produtos/ProdutosPage.tsx` + `ProdutoCard.tsx` | F5-T05 | planejado |
| 1522-2438 | Seção: estoque (**M9** em 2322-2323) | `features/catalogo/estoque/EstoquePage.tsx` + `EstoqueKpis`, `EstoqueFiltros`, `EstoqueLinha` | F1-T05, F5-T05 | em andamento (R-0037: "Limpar filtros" do estado vazio chama `setStockCategoryFilters([])` e `setStockCollectionFilters([])`, M9) |
| 2439-2655 | Seção: categorias | `features/catalogo/taxonomia/TaxonomiaPage.tsx` (tipo `categoria`) | F5-T05 | planejado |
| 2656-2887 | Seção: coleções | `TaxonomiaPage.tsx` (tipo `colecao`) | F5-T05 | planejado |
| 2888-3247 | Modal de criação e edição de produto | `ProdutoFormModal.tsx` | F5-T05 | planejado |
| 3248-3760 | Modal de reposição em lote | `ReposicaoLoteModal.tsx` | F5-T05 | planejado |
| 3761-3769 | Montagem do DepositosModal | Modal sob demanda a partir de `EstoquePage` | F5-T05 | planejado |
| 3770-3875 | Lightbox (2ª cópia) | `shared/ui/Lightbox.tsx` | F5-T02 | removido (R-0105): o mesmo `Lightbox` do PDV; o ESC próprio da tela também saiu |

### `src/components/Produtos/DepositosModal.jsx` (787 linhas)

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 27-62 | Props, depósitos ordenados e padrão (pode haver 2 padrões, **M14**) | `src/modulos/estoque/dominio/estoqueV1.ts` (`depositoPadraoV1`, `ordenarDepositosV1`, `resumoDoDepositoV1`) + seletores + `Configuracoes/estoque.depositoPadraoId` (D-73) | F2-T07, F2-T10, F4-T01, M001 | em andamento (R-0045: padrão, ordem e resumo do card no domínio); R-0056: ordem, padrão e resumo do card pelo domínio (F2-T10e) |
| 63-108 | Criar depósito e criar o principal automático | Caso de uso `criarDeposito` + `features/catalogo/depositos/DepositoForm.tsx`; o principal automático vira o inicializador da empresa (`src/modulos/estoque/dominio/registrosDoEstoque.ts`, `INICIALIZADOR_DO_ESTOQUE`) | F2-T14, F5-T05, F7-T07 | em andamento (R-0050: o depósito principal, com o mesmo nome e descrição, está no inicializador da empresa) |
| 109-136 | Renomear nome e descrição | `DepositoLinha.tsx` | F5-T05 | planejado |
| 137-151 | `handleSetDefault` (N updates não atômicos, **A3**) | Caso de uso `definirDepositoPadrao` (um campo) | F3-T04, F7-T07 | em andamento (R-0069: chama a fachada `setDefaultDeposit`, que grava todos os depósitos num lote só; o padrão num campo só e o A3 vêm na F7-T07) |
| 152-182 | `handleDeleteDeposit` (desvincula origens; não trata o estoque, **A3**) | Caso de uso `excluirDeposito` (exige saldo zero ou transferência) | F7-T07 | planejado |
| 183-196 | Vínculo origem → depósito | `features/catalogo/depositos/VinculoOrigens.tsx` | F5-T05 | planejado |
| 197-787 | Render | `features/catalogo/depositos/DepositosModal.tsx` (dividido) | F5-T05 | planejado |

---

## Regras de preço

### `src/components/RegrasPreco/RegrasPrecoView.jsx` (1301 linhas)

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 54-109 | Mapas, regras ordenadas, origens configuradas e KPIs | Seletores + `domain/precificacao` | F4-T01, F5-T06 | planejado |
| 110-169 | Handlers das regras de origem (criar, editar, pausar, excluir, usar no PDV) | `features/precos/origens/RegrasOrigemTab.tsx` | F5-T06 | planejado |
| 170-211 | Handlers das promoções | `features/precos/promocoes/PromocoesTab.tsx` | F5-T06 | planejado |
| 212-298 | `handleSeedDefaultPromotions` (heurísticas de categoria) | `scripts/seed/` (só por script, fora da produção; o botão sai do app, D-32) | F1-T02 | descartado (R-0031: a função e os 2 botões saíram do app; a semente anonimizada já traz as promoções reais, então as heurísticas não foram levadas para script) |
| 299-305 | Auto-seed em `useEffect` (**A7**) | **Descartado** | F1-T02 | removido (R-0031) |
| 306-486 | Cabeçalho e abas | `features/precos/PrecosPage.tsx` (sub-rotas) | F4-T02, F5-T06 | em andamento (R-0080: a aba interna vem da URL pelas props `abaInterna` e `trocarAbaInterna`, sub-rotas em `src/app/rotas.ts`; a página nova é da F5-T06. R-0095: as sub-rotas são declaradas em `src/modulos/precificacao/modulo.ui.ts`) |
| 487-923 | Aba de origens: KPIs e cards | `RegrasOrigemTab.tsx` + `RegraCard.tsx` | F5-T06 | planejado |
| 924-1266 | Aba de promoções: KPIs e cards (texto em 1212-1225 desalinhado do motor) | `PromocoesTab.tsx` + `PromocaoCard.tsx`; texto via `src/modulos/promocoes/dominio/descricao.ts` (`descreverPromocao`) | F2-T04, F2-T10, F5-T06 | em andamento (R-0042: o texto vem da estratégia; hoje nas linhas 1075-1088; a tela troca na F2-T10); R-0055: alvo, condição e desconto do card por `descreverPromocao` (F2-T10d) |
| 1267-1301 | Aba de pagamentos e montagem dos modais | `features/precos/pagamentos/PagamentosTab.tsx` | F5-T06 | planejado |

### `src/components/RegrasPreco/RegraPrecoModal.jsx` (1273 linhas)

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 23-50 | Helpers de moeda (duplicados) | `src/plataforma/dominio/dinheiro.ts` e `dinheiroLegado.ts` | F2-T01, F2-T10 | em andamento (R-0040: domínio pronto; hoje nas linhas 18-45; a tela troca na F2-T10); R-0055: os helpers usam `lerCampoDeReaisV1`, `formatarReaisV1` e `mascararCentavosV1` (F2-T10d) |
| 52-181 | Estado + efeito de inicialização (reinicia a cada snapshot, **M12**) | `features/precos/origens/useRegraForm.ts` (iniciado por id) | F5-T06 | planejado |
| 182-239 | Origens disponíveis, listas ordenadas, contagens e produtos filtrados | Seletores + `domain/catalogo` | F5-T06 | planejado |
| 240-329 | `handleSave` (validações REGRA-16 e REGRA-17) | Caso de uso `salvarRegra` + schema Zod | F5-T06, F7-T03 | planejado |
| 330-512 | Layout e abas | `RegraFormModal.tsx` | F5-T06 | planejado |
| 513-801 | Aba geral: comissão e desconto padrão | `RegraGeralTab.tsx` + `shared/ui/AdjustmentField.tsx` | F5-T06 | planejado |
| 802-983 | Abas de categoria e de coleção (quase idênticas) | `PriceOverrideGrid.tsx` (genérico) | F5-T06 | planejado |
| 984-1273 | Aba de produtos específicos | `RegraProdutosTab.tsx` | F5-T06 | planejado |

### `src/components/RegrasPreco/PromocaoModal.jsx` (620 linhas)

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 17-70 | Estado + efeito de inicialização (**M12**) | `features/precos/promocoes/usePromocaoForm.ts` | F5-T06 | planejado |
| 71-104 | Seletor de alvos e de origens (reimplementa o MultiSelect) | `shared/ui/MultiSelect.tsx` | F5-T06 | planejado |
| 105-171 | `handleSubmit` (validações REGRA-28 e REGRA-29) | Caso de uso `salvarPromocao` + schema Zod | F5-T06, F7-T03 | planejado |
| 172-620 | Render | `PromocaoFormModal.tsx` | F5-T06 | planejado |

### `src/components/RegrasPreco/FormasPagamentoConfig.jsx` (422 linhas)

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| 13-19 | `DEFAULT_METHODS` (a lista de formas aparece 4× no código) | `src/modulos/pagamentos/dominio/formas.ts` (registro `pagamentos.formas`, `FORMAS_V1`) | F2-T05, F2-T10 | em andamento (R-0043: registro pronto; as telas trocam na F2-T10); R-0052: os botões de forma do PDV vêm do registro; R-0054: a edição de venda também; R-0055: a tela de configuração também, com o `rotuloCompleto`; sobra a cópia do padrão no service |
| 20-76 | Estado + normalização em efeito (sobrescreve edições, **M12**) | `features/precos/pagamentos/usePagamentosForm.ts` + `domain/pagamentos/normalizarConfig.ts` | F2-T05, F5-T06 | em andamento (R-0043: a normalização está em `src/modulos/pagamentos/dominio/configuracao.ts`, `normalizarFormasV1`; o formulário e a M12 ficam para a F5-T06); R-0055: o estado inicial e o efeito usam `normalizarFormasV1`; a M12 (o efeito sobrescreve edições) continua |
| 77-157 | 6 handlers quase iguais | `shared/ui/AdjustmentField.tsx` ×8 | F5-T06 | planejado |
| 158-170 | `handleSave` (documento inteiro com `merge`) | Caso de uso `salvarFormasPagamento` (`Versoes`) | F5-T06, F7-T03, M011 | planejado |
| 171-422 | Render | `PagamentosTab.tsx` | F5-T06 | planejado |

---

## Estilos, assets e configuração

| Origem | Conteúdo | Destino | Tarefas | Status |
|---|---|---|---|---|
| `src/index.css` (256) | 49 tokens, temas claro e escuro, utilitários | `shared/styles/tokens.css` + `base.css` | F5-T01 | removido (R-0102): os temas, sem mudança, mais a paleta em canais RGB, as cores semânticas e as escalas em `src/plataforma/ui/estilos/tokens.css`; o resto, sem mudança, em `src/plataforma/ui/estilos/base.css` (os utilitários saem na F5-T08); os pontos de quebra em `src/plataforma/config/breakpoints.ts`; as cores por loja em `src/plataforma/ui/estilos/temas.ts` |
| `src/App.css` (184) | Sobra do template do Vite (não importado) | **Descartar** | F0-T13 | removido (R-0028) |
| `src/assets/react.svg`, `vite.svg`, `hero.png` | Sem uso | **Descartar** | F0-T13 | removido (R-0028) |
| `public/icons.svg` | Sem uso | **Descartar** | F0-T13 | removido (R-0028) |
| Imports e variáveis sem uso: ícones do `lucide-react` em `FormasPagamentoConfig`, `PromocaoModal`, `DepositosModal` e `RegraPrecoModal`; `uploadProductImage` em `ProdutosManager`; `currentEvent` na `Navbar`; `removeFromCart` no `PDVView`; `export` de `getAuditActor` e `buildLogEntry` | Sem uso | **Descartar** | F0-T13 | removido (R-0028) |
| `index.html` | Zoom bloqueado, `theme-color` fixo, Google Fonts, script anti-flash do tema | `index.html` (zoom liberado, `theme-color` por tema, fonte local, anti-flash mantido) | F9-T04, F9-T07 | planejado |
| `firebase.json` | Só hosting | Hosting (cabeçalhos, predeploy), Firestore (regras e índices) e emuladores | F1-T01, F0-T05, F0-T07, F0-T11, F1-T09, F8-T05 | em andamento (R-0006: seção `firestore.rules`; R-0021: `firestore.indexes`; R-0016: seção `emulators`, com Auth, Firestore, interface, hub e logs; R-0026: `predeploy` do Firestore e do hosting, com a trava da produção e o build no modo do projeto; R-0038: `hosting.headers` com `no-cache` em tudo e cache de um ano, `immutable`, em `/assets/**`) |
| (não existe) | Regras do Firestore (só no console) | `firestore.rules` + `tests/rules/` | F1-T01, F6-T06 | em andamento (R-0006: regras provisórias de contenção) |
| (não existe) | Índices | `firestore.indexes.json`: vazio na F0-T07; os índices e as isenções v2 nascem na F6-T06 e são publicados antes da virada (plano §5.4) | F0-T07, F6-T06 | em andamento (R-0021: `firestore.indexes.json` vazio, igual à produção, ligado no `firebase.json`) |
| `package.json` | Scripts (`deploy` sem build) | Scripts `verify`, `test*`, `emu*`, `deploy:hml`, `deploy:prod`, `backup:prod` e `ops:*` | F0-T03, F0-T04, F0-T05, F0-T09, F0-T11 | em andamento (R-0014: `backup:prod`, `ops:contas` e `ops:comparar`; R-0015: `dev` no emulador e `build:hml`; R-0016: `emu` e `emu:parar`; R-0017: `ops:restaurar`; R-0018: `typecheck`, `test`, `test:rules`, `test:e2e`, `lint:base`, `format`, `format:check`, `check:*`, `knip` e `verify`; R-0019: `seed:gerar`, `emu:seed` e `emu:exportar`; R-0025: `hml:configurar` e `hml:contas`; R-0026: `deploy` substituído por `deploy:hml` e `deploy:prod`) |
| (não existe) | Scripts de leitura da produção, que só existiam na pasta de rascunho da sessão | `scripts/ops/`: `backup-prod` (com as subcoleções desde o R-0017), `contas`, `comparar-backups` e `restaurar`; em `lib/`, `credencial`, `leitura`, `escrita`, `destinos`, `backup-local`, `documentos`, `restauracao` e `pastas` | F0-T03, F0-T09 | migrado (R-0014; R-0017: restauração e subcoleções; R-0018: testes automatizados, com backups sintéticos e a rede bloqueada) |
| (não existe) | Emulador: não havia; o app local usava a produção | `scripts/emu/` (`iniciar`, `parar`, `portas` e `executar`): uma instância por projeto `demo-…` e deslocamento de portas, cada uma com pasta e PID próprios. O `executar` sobe uma instância livre só durante um comando, como os testes de regras e o E2E | F0-T05, F0-T06, F0-T09 | migrado (R-0016; R-0018: `executar` e testes; R-0019: `exportar`, que exporta sem encerrar, e `CRODILOJA_EMU_IMPORTAR` no `iniciar`) |
| (não existe) | Homologação: não havia | `scripts/ops/hml.mjs` (`hml:configurar` e `hml:contas`), `scripts/ops/lib/homologacao.mjs` (lista fechada do `crodiloja-hml`); destino `hml` e origem `--semente` no `restaurar`; `abrirSessaoDeEscrita` (produção ou homologação) em `escrita.mjs`; `referenciasNoProjeto` em `documentos.mjs` | F0-T08 | migrado (R-0025; R-0030: Auth configurado e contas criadas) |
| (não existe) | Deploy com trava: não havia (`firebase deploy` sem build) | `scripts/deploy/publicar.mjs` (`deploy:hml`, `deploy:prod`), `scripts/deploy/predeploy.mjs` (trava e build por projeto), `scripts/deploy/lib/deploy.mjs` e `git.mjs`; testes em `scripts/deploy/deploy.test.ts` | F0-T11 | migrado (R-0026) |
| (não existe) | CI: não havia | `.github/workflows/verify.yml` (`verify` + `check:registro`, e `test:rules`) e `scripts/qualidade/registro.mjs` com `conferirRegistro.mjs` | F0-T10, F8-T06 | migrado (R-0022) |
| (não existe) | Versão do build: não havia | `scripts/build/versao.mjs` (`montarVersao` e `versaoDoBuild`) | F0-T14 | migrado (R-0020) |
| (não existe) | Semente: não havia; os dados de teste eram criados pelo seed automático do app (A7) | `scripts/seed/`: `gerar` (backup → semente anonimizada, com manifesto) e `carregar` (`emu:seed`); em `lib/`, `semente` (anonimização, funções puras), `arquivos` (pastas e integridade) e `carga` (emulador). A semente fica em `C:\Users\erick\crodiloja-dados\seed\`, fora do repositório e do OneDrive | F0-T06, F0-T08 | migrado (R-0019) |
| `.oxlintrc.json` | Só `rules-of-hooks` como erro | Regras ampliadas: plugins `eslint`, `typescript`, `unicorn`, `import`, `vitest` e `jsx-a11y`, além de `react` e `oxc`, com a linha de base do `lint:base`. As regras de camada ficam no `.dependency-cruiser.cjs` | F0-T09 | migrado (R-0018) |
| (não existe) | TypeScript: não havia | `tsconfig.json`: `strict`, `allowJs` na transição e os atalhos `@app`, `@plataforma` e `@modulos` | F0-T09, F10-T02 | em andamento (R-0018) |
| (não existe) | Testes: não havia | Vitest com os testes ao lado do código e em `tests/unidade/`; regras em `vitest.rules.config.ts` e `tests/rules/`; Playwright em `playwright.config.ts` e `tests/e2e/`; apoio em `tests/suporte/` | F0-T09, F0-T12, F5-T01 | migrado (R-0101: capturas de tela em `playwright.visual.config.ts` e `tests/visual/`, comparadas com as "antes" de `crodiloja-dados/capturas/`; R-0018; R-0027: caracterização E2E em `tests/e2e/*.spec.ts`, com a base em `tests/e2e/suporte/` e o Playwright no build servido pelo `vite preview`) |
| (não existe) | Verificações de qualidade: não havia | `scripts/qualidade/` (linhas de base, `caminhos`, `tamanho` e `segredos`; o grafo de módulos em `grafo.cjs` desde a R-0059), `.dependency-cruiser.cjs`, `.prettierrc.json`, `.prettierignore`, `knip.json`, `.size-limit.json`, `.gitleaks.toml` e `lefthook.yml` | F0-T09, F3-T08, F8-T06, F10-T03 | em andamento (R-0018; R-0059: `check:caminhos` completo, com nomes de coleção e `collectionGroup`; R-0099: o `.size-limit.json` virou `.size-limit.mjs`, que lê o manifesto do build e mede a abertura, o que vem depois do login, cada seção e o total) |
| `vite.config.js` | Plugin React | `vite.config.ts` (chunks, PWA, versão do app) | F0-T04, F0-T09, F0-T14, F4-T04, F9-T04 | em andamento (R-0020: `VITE_APP_VERSION` com a versão do `package.json` e o SHA do commit, de `scripts/build/versao.mjs`; R-0015: valida as variáveis do modo e recusa a produção em `dev` e `preview`; R-0016: no modo emulador, o projeto e as portas vêm de `scripts/emu/portas.mjs`; R-0018: os atalhos `@app`, `@plataforma` e `@modulos` vêm do `tsconfig.json`; R-0099: blocos fixos `firebase` (núcleo e Auth), `firestore` e `react` por `build.rolldownOptions.output.codeSplitting.groups` e o manifesto do build; continua em JS) |
| (não existe) | Configuração de cada ambiente | `.env.production`, `.env.emulator` e `.env.hml` (a de homologação é preenchida na F0-T08) | F0-T04, F0-T05, F0-T08 | migrado (R-0015; R-0016: o `.env.emulator` deixou de fixar o projeto e as portas; R-0025: `.env.hml` com o app web do `crodiloja-hml`) |
| `README.md` | Desatualizado (cita regras que não existem) | README novo + runbooks | F10-T04 | planejado |
| (não existe) | Fins de linha: `core.autocrlf` da máquina deixava 18 arquivos com CRLF na cópia de trabalho | `.gitattributes` (`* text=auto eol=lf` e binários marcados) | F0-T01 | migrado (R-0013) |
| `.firebaserc` | Só o alias `default`, apontando para a produção | Aliases da produção e da homologação, usados por `deploy:hml` e `deploy:prod` | F0-T08, F0-T11 | migrado (R-0025: alias `hml`; R-0026: os scripts de deploy usam o id do projeto, e o alias fica para uso manual) |
| `.gitignore` | Ignorados do template do Vite | Ampliado com backups, sementes, relatórios de teste e arquivos locais do Firebase | F0-T02 | migrado (R-0005) |
| `package-lock.json` | Versões travadas das dependências | Atualizado a cada dependência instalada, só pelo coordenador (AGENTS.md §9) | F0-T09 | em andamento (R-0018: ferramentas de qualidade e de teste) |
| `public/favicon.svg` | Ícone da aba (SHELL-14) | Mantido (D-66); serve de base para os ícones do manifest | F9-T04 | planejado |
| `public/logoCrodiloja.svg` | Logo do shell, do login e da barra (`App.jsx`, `LoginScreen.jsx` e `Navbar.jsx`) | Referenciado por `plataforma/config/marca.ts` (D-66): `MARCA.logo`, usado em `app/App.tsx`, `app/layout/Navbar.tsx` e, por propriedade, em `modulos/equipe/ui/TelaDeLogin.tsx` | F4-T07 | concluído (R-0092) |
