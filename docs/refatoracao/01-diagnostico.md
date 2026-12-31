# Diagnóstico completo do Crodiloja (pré-refatoração)

**Data:** 2026-12-07
**Base analisada:** árvore de trabalho em `main` (HEAD `892c4fb`) mais as alterações ainda não commitadas: 9 arquivos modificados, com cerca de 2,3 mil linhas, e 2 arquivos novos (`PromocaoModal.jsx` e `FormasPagamentoConfig.jsx`).

**Como foi feito**
- Seis auditorias independentes, todas somente leitura:
  - camada de dados;
  - Produtos;
  - PDV e shell;
  - Regras de Preço;
  - Vendas, Origens, Common e CSS;
  - análise transversal, incluindo build, lint e duplicação.
- Cada arquivo foi lido linha a linha.
- Os bugs marcados com **✔** foram conferidos de novo, diretamente no código, depois das auditorias.

> **Banco:** o projeto usa **Cloud Firestore**, não Realtime Database. Também usa Firebase Auth (e-mail e senha) e Hosting. O Storage é inicializado, mas não é usado.

---

## 1. Resumo executivo

O sistema funciona, mas está **muito acoplado** e tem regras de negócio **espalhadas e divergentes**. Os problemas não são só estruturais: há **bugs que corrompem dados de estoque e de vendas sem aviso**. Por isso, a refatoração precisa tratar a integridade dos dados, e não apenas reorganizar arquivos.

Os sete problemas centrais:

1. **Três "god components" concentram 7,3 mil linhas.**
   - `ProdutosManager` tem 3875 linhas e 46 `useState`.
   - `PDVView` tem 2107 linhas.
   - `RegrasPrecoView` e `RegraPrecoModal` têm cerca de 1,3 mil linhas cada.
   - Esses arquivos misturam interface, regra de negócio, persistência e CSS. Usam IIFEs no JSX e funções `render*` internas no lugar de componentes.

2. **O `firestoreService.js` (1376 linhas, 57 exports) acumula funções demais.**
   - É ao mesmo tempo repositório, motor de preço, motor de promoções, regra de estoque, auditoria, compatibilidade com dados legados e re-export de imagem.
   - Por isso as funções puras de domínio importam o Firebase e não podem ser testadas isoladamente.

3. **O cálculo de checkout não tem dono.**
   - O preço unitário e as promoções ficam no service.
   - O desconto de pagamento, a comissão, a taxa, o desconto manual e a "natureza do desconto" ficam dentro do PDV.
   - A edição de venda e o histórico reimplementam partes disso com regras diferentes.
   - Lucro tem três fórmulas, e a "regra ativa da origem" tem três implementações.

4. **O estoque tem dois modelos convivendo**: o campo `estoque` legado e o mapa `estoquePorDeposito`, com um depósito padrão "implícito". Isso causa três problemas:
   - leituras e escritas usam bases diferentes, e o estoque se desloca ou infla;
   - não há transações;
   - há atualizações perdidas quando dois tablets mexem no mesmo dado ao mesmo tempo.

5. **Leitura de dados sem limite.**
   - Nove listeners baixam coleções inteiras, inclusive itens excluídos e o histórico completo de vendas.
   - As fotos ficam em base64 dentro do documento do produto, junto com os logs de auditoria, que só crescem.
   - Não há cache offline, embora o app rode em feiras.

6. **Segurança sem controle de versão.**
   - Não há `firestore.rules`, `storage.rules` nem `firestore.indexes.json` no repositório.
   - Não há papéis de usuário nem App Check.
   - A auditoria é gravada pelo próprio cliente e pode ser forjada.

7. **Faltam as bases de qualidade.**
   - Zero testes, zero tipagem e zero `aria-*`.
   - Cerca de 1.041 `style={{}}` inline.
   - Um único bundle de 1,1 MB, sem code-splitting.
   - 53 avisos do linter.
   - Fins de linha misturados (CRLF e LF).

---

## 2. Números do código

### 2.1 Tamanho dos arquivos

| Arquivo | Linhas | `useState` | `style={{` | Observação |
|---|---:|---:|---:|---|
| Produtos/ProdutosManager.jsx | 3875 | 46 | 334 | Quatro abas, três modais e um lightbox no mesmo componente |
| PDV/PDVView.jsx | 2107 | 12 | ~114 | `renderCartContent` tem 459 linhas e é renderizado duas vezes; injeta um `<style>` com 52 `!important` |
| services/firestoreService.js | 1376 | — | — | 57 exports |
| RegrasPreco/RegrasPrecoView.jsx | 1301 | 5 | 96 | |
| RegrasPreco/RegraPrecoModal.jsx | 1273 | 17 | 94 | |
| Vendas/EditSaleModal.jsx | 970 | 8 | 75 | |
| Vendas/VendasList.jsx | 816 | 6 | 59 | |
| Produtos/DepositosModal.jsx | 787 | 7 | 73 | |
| RegrasPreco/PromocaoModal.jsx (novo) | 620 | 12 | 49 | |
| RegrasPreco/FormasPagamentoConfig.jsx (novo) | 422 | 2 | 31 | |
| Eventos/EventosModal.jsx | 351 | 5 | 31 | |
| Common/MultiSelectDropdown.jsx | 325 | 2 | 21 | |
| Navbar.jsx | 295 | — | 19 | |
| App.jsx | 281 | 16 | 7 | |
| Auth/LoginScreen.jsx | 230 | 5 | 21 | |
| Common/ConfirmModal.jsx | 180 | 1 | 11 | |
| Common/ToastContainer.jsx | 140 | 1 | 6 | |
| services/storageService.js | 88 | — | — | |
| index.css / App.css | 256 / 184 | — | — | `App.css` não é importado por nenhum arquivo |
| **Total JS/JSX** | **~15,5 mil** | | **~1.041** | |

### 2.2 Build

- Um único chunk JS de **1.100 kB** (299 kB com gzip). O Vite emite o aviso de chunk acima de 500 kB.
- Não há `React.lazy`, `import()` nem `manualChunks`.
- Composição do bundle:

| Parte | Tamanho | Detalhe |
|---|---:|---|
| Firebase | ~562 kB (51%) | `re2js` 141 kB; Storage 10 kB, sem uso |
| React | ~214 kB | |
| Código do app | ~278 kB | só o `ProdutosManager` ocupa 74 kB |
| lucide-react | 15 kB | |

- O `dist/` atual corresponde à árvore de trabalho. Portanto, um deploy feito agora publicaria código que ainda não foi commitado.

### 2.3 Lint (oxlint)

**53 avisos e 0 erros.** A configuração só trata `rules-of-hooks` como erro.

| Regra | Avisos |
|---|---:|
| `no-unused-vars` | 30 |
| `exhaustive-deps` | 8 |
| `set-state-in-effect` | 7 |
| `refs` | 3 |
| `purity` | 2 |
| `only-export-components` | 2 |
| `immutability` | 1 |

### 2.4 Qualidade de UI

| Item | Quantidade |
|---|---:|
| Cores hex escritas direto no código | 162 |
| Cores `rgb`/`rgba` direto no código | 117 |
| Atributos `aria-*` | 0 |
| Atributos `role` | 0 |
| Atributos `htmlFor` | 0 |

---

## 3. Arquitetura atual

```
main.jsx → App.jsx (container-deus)
  ├─ estado global: 16 useState (dados das 9 coleções + sessão + tema + header)
  ├─ 9 onSnapshot sem filtro (Categorias, Colecoes, Eventos, Depositos, Produtos, Vendas, RegrasPreco, Promocoes, Configuracoes/formasPagamento)
  ├─ Navbar            → firebase/auth (signOut) direto, ConfirmModal
  ├─ PDVView           → createSale, motor de preço/promo, seed de demo
  ├─ VendasList        → deleteSale, EditSaleModal → updateSale
  ├─ ProdutosManager   → 16 funções do service, DepositosModal
  ├─ RegrasPrecoView   → RegraPrecoModal, PromocaoModal, FormasPagamentoConfig
  ├─ EventosModal      (sempre montado)
  ├─ LoginScreen       → firebase/auth direto
  └─ ToastContainer / ConfirmModal (singletons de módulo: `listeners` Set e `openDialogHandler`)
firestoreService.js → firebase.js (db, auth), storageService (só re-export)
```

**Navegação**
- Não há router. As abas são trocadas com `&&`, o que **desmonta** a view anterior. Com isso se perdem o carrinho, os filtros e os formulários.
- O botão "voltar" do Android sai do app.

**Re-render**
- Qualquer snapshot de qualquer uma das 9 coleções re-renderiza o `App` e a view ativa inteira.
- Não há nenhum `React.memo`, e os callbacks passados como props são criados inline.

**Prop drilling**
- O PDV recebe 15 props. Três não são usadas: `collections`, `events` e `onGoToEvents`. A prop `sales` só serve para ordenar os chips de categoria.
- `ProdutosManager.events` e `RegrasPrecoView.paymentDiscounts` só são repassadas para um componente filho.

**Firebase SDK usado direto na interface**
- O acesso ocorre apenas via `auth`, em três lugares: `App` (`onAuthStateChanged`), `Navbar` (`signOut`) e `LoginScreen` (`signIn`).
- Nenhum componente chama o Firestore diretamente.

**Não há ciclos de import.**

---

## 4. Modelo de dados (reconstruído)

### 4.1 Campos comuns

Todas as coleções, exceto `Configuracoes`, compartilham estes campos:
- `excluido`, para soft delete. É novo e ainda não foi commitado. Documentos antigos não têm o campo.
- `criadoEm` e `atualizadoEm`, preenchidos com `serverTimestamp()`.
- `criadoPor` (e-mail), `criadoPorUid` e `atualizadoPor`. **Não existe `atualizadoPorUid`.**
- `excluidoEm`, `excluidoPor` e `excluidoPorUid`.
- `historicoLogs[]`, gravado com `arrayUnion`. Cada entrada tem `{acao, por, uid, em: ISO do relógio do cliente, detalhes, alteracoes?}`.
  - **Nenhuma tela lê esse campo.**
  - Ele cresce sem limite.
  - Mesmo assim, todo listener baixa o campo junto com o documento.

### 4.2 Coleções

| Coleção | Campos principais | Referências e problemas |
|---|---|---|
| **Categorias** | `nome` **e** `Nome` (duplicado) | Referenciada por id |
| **Colecoes** | `nome` e `Nome` | Em `Produtos.colecao` é guardada como **DocumentReference**; no resto do sistema, como string id |
| **Eventos** (na interface: "Origens") | `nome`, `depositoId` | Vendas e regras gravam `eventoId`+`origemId` e `eventoNome`+`origemNome` **em duplicidade**. Renomear não propaga para `RegrasPreco.origemNome` |
| **Depositos** | `nome`, `descricao`, `padrao` | A unicidade do depósito padrão só é garantida na interface (não atômica). O id do depósito é usado como **chave** em `Produtos.estoquePorDeposito` |
| **Produtos** | `nome`, `preco`, `precoCusto` (float), `categoria` (string ou ref legada), `colecao` (DocumentReference), `fotoUrl` (**dataURL base64**, com fallbacks `foto`/`imagemUrl`/`imagem`), `ativo` (true, false ou **null**), `estoque` (legado), `estoquePorDeposito{}` | Foto e logs no mesmo documento, caminhando para o limite de 1 MiB |
| **Vendas** | Gravada com `...saleData`, sem lista de campos permitidos. Payload completo na seção 9.4 | `excluido` + `cancelada` (redundantes); sem número sequencial; itens guardam um snapshot do produto (correto) |
| **RegrasPreco** | `eventoId`/`origemId`, `eventoNome`/`origemNome`, `nomeRegra` (sem campo na interface), `ativo`, `comissaoPadrao{tipo,valor}`, `descontoPadrao{tipo,valor}`, `precosPorCategoria{}`, `precosPorColecao{}`, `precosPorProduto{}` | A regra "uma por origem" só é aplicada no cliente |
| **Promocoes** | `nome`, `tipoAlvo` (categoria/colecao/produto/geral), `alvoIds[]`, `quantidadeMinima`, `modoAplicacao` (lote/atingiu), `tipoDesconto` (val/pct), `valorDesconto`, `origemIds[]` ou `['todas']`, `ativo` | Sem vigência, prioridade ou exclusividade |
| **Configuracoes/formasPagamento** | Formato novo: `{pix\|dinheiro\|debito\|credito: {taxa:{ativo,tipo,valor}, desconto:{ativo,tipo,valor}}}` | O formato antigo (`{ativo,tipo,valor}`) continua no documento por causa do `merge:true`. O valor padrão do service ainda usa o formato antigo |

### 4.3 Modelo de estoque atual (raiz de vários bugs)

O total legado `estoque` convive com `estoquePorDeposito`, que só tem algumas chaves preenchidas.

**`getProductStock`** (`firestoreService.js:963-993`, ✔) calcula assim:

| Caso | Resultado |
|---|---|
| `'all'` e existe alguma chave | Soma **só as chaves**, ignorando o estoque implícito do depósito padrão |
| Depósito com chave explícita | O valor da chave |
| Depósito padrão sem chave | `max(0, legado − Σ outros)`, o que esconde negativos |
| Qualquer outro depósito sem chave | 0 |

**Escritas da interface** (`adjust`, `replenish`, `updateProductStock`):
- Recebem do componente a base já calculada por `getProductStock`, o que está correto desde que o dado esteja fresco.
- O componente precisa conhecer o formato interno (`hasExplicit`, `currentDepositStock`).

**Escritas de venda** (`createSale` L771-772 ✔, `updateSale` L878-879, `deleteSale` L948-949, fallback de `adjustProductStock` L618-619):
- Quando a chave não existe, gravam `estoque_legado_total ± qtd`.
- Essa base é diferente da usada nas escritas da interface, e é daí que o estoque "se teletransporta" ou infla.

**Transações:**
- Nenhuma (`runTransaction` tem 0 usos).
- O padrão é `getDoc` → `writeBatch`, ou seja, leitura e escrita fora de uma mesma transação.

---

## 5. Bugs e riscos consolidados

Os itens abaixo já foram deduplicados entre as auditorias. **✔** indica que foi conferido diretamente no código após as auditorias.

### 5.1 Severidade ALTA (integridade de dados e operação)

| # | Problema | Onde | Cenário |
|---|---|---|---|
| A1 ✔ | Materialização do estoque por depósito usa o **legado total** como base | fs:771-772, 878-879, 948-949, 618-619 | Legado 10, B=3 e A padrão implícito (A vale 7). Ao vender 1 em A, grava A=9, ou seja, soma 12 contra total 9. Na primeira venda num depósito não padrão sem chave, grava B = legado − q e A cai para 0 |
| A2 ✔ | `getProductStock('all')` ignora o estoque implícito do padrão e soma chaves de depósitos excluídos | fs:969-973 | Legado 10. Após +1 em B pela aba Estoque, "Todos" mostra 1, A mostra 10 e o card mostra 11 |
| A3 | Trocar ou excluir o depósito padrão realoca o estoque implícito sem aviso. Excluir não limpa a chave nos produtos | DepositosModal 137-180; fs:984-990 | O antigo padrão vira 0 e o novo padrão herda o estoque |
| A4 | `updateProduct` grava `estoque` **absoluto** com o valor do formulário aberto | ProdutosManager:394, 458; fs:487-489 | Editar o preço durante a feira desfaz as vendas feitas por outros tablets nesse intervalo (*lost update*) |
| A5 ✔ | **Closure obsoleta** de `currentEventId` no listener de Eventos (deps `[user]`) | App.jsx:97-102 | Sessão iniciada sem origem salva: **qualquer** snapshot de Eventos (renomear, vincular depósito, outro tablet) volta para `list[0]`. As vendas caem em outra origem, outro depósito e outra regra de preço sem aviso |
| A6 ✔ | **Sem persistência offline**. O PDV faz `await batch.commit()` e um `getDoc` por item antes de gravar | firebase.js:18; fs:764; PDV:533-649 | Sem rede, fica preso em "Gravando...". Recarregar perde a venda; tentar de novo duplica (o id é gerado dentro de `createSale`) |
| A7 ✔ | **Auto-seed de promoções** sempre que a lista está vazia. Os botões passam o evento como `silent` | RegrasPrecoView:299-304, 359, 1018 | Excluir todas as promoções e trocar de aba faz as 3 voltarem. Se o listener falha (`callback([])`), cria duplicatas. Se não existe categoria "adesivo", cria a promoção com `tipoAlvo:'geral'`, que dá R$5 a cada 3 itens de **qualquer** produto em todas as origens |
| A8 ✔ | `EditSaleModal` é um `<form onSubmit>`: **Enter salva a venda** | EditSaleModal:351 | Digitar na busca de produto e apertar Enter salva a venda e mexe no estoque |
| A9 ✔ | A edição de venda **não recalcula nada**: taxa e configuração são copiadas da venda original | EditSaleModal:243-245 | Mudar de crédito para dinheiro mantém a taxa de crédito, e lucro e `valorLiquido` ficam errados. Também não reaplica regra, promoção, desconto de pagamento nem comissão. Trocar a origem não move o estoque (usa o depósito original) |
| A10 | **Segurança** (verificar no console) | firebase.json só tem hosting | Regras desconhecidas e sem versionamento. Sem papéis. Sem App Check. O signup público por e-mail/senha pode estar ativo (padrão), e aí qualquer pessoa cria uma conta via REST e ganha acesso total. Auditoria (`criadoPor`, `historicoLogs`) é gravada pelo cliente. Payloads `...spread` sem lista de campos permitidos |

### 5.2 Severidade MÉDIA

| # | Problema | Onde |
|---|---|---|
| M1 | O cancelamento não é idempotente: clique duplo ou dois tablets **estornam o estoque em dobro**. Não há loading na lista, e `deleteSale` não verifica `excluido`/`cancelada` | VendasList:274-292; fs:890-960 |
| M2 | `updateSale` aceita uma venda já cancelada e usa o objeto `sale` desatualizado (capturado ao abrir o modal) | fs:790-888; EditSaleModal:267 |
| M3 | Atualização perdida na materialização concorrente da chave. `updateProductStock` usa `increment(n − current)` com `current` desatualizado. Cliques rápidos em ±1 sem trava | fs:561-644; ProdutosManager:525-534 |
| M4 | "Uma regra por origem" existe só no cliente. O PDV usa a **primeira** regra, a VendasList usa a **última**. A RegrasPrecoView:600 compara só `eventoId` | PDV:75-78; VendasList:143-152 |
| M5 ✔ | O rótulo do desconto de pagamento no PDV lê o **formato antigo** e mostra "PIX (R$ undefined)" | PDV:1093 |
| M6 | O desconto manual é **sobrescrito** sempre que o automático aumenta (por exemplo, a cada item, se houver desconto % na forma de pagamento). O "Desconto Padrão" da regra não é automático, apesar do texto da interface | PDV:279-307, 937 |
| M7 ✔ | Trocar de aba desmonta a view e perde carrinho, filtros e formulários. Não existe router | App:205-261 |
| M8 | Listener com erro chama `callback([])` em silêncio. Efeitos: catálogo vazio, PDV cobrando sem a regra, auto-seed disparado, botão "Carregar Produtos de Teste" oferecido. O fallback de `subscribeSales` vaza um listener | fs:43-50, 705-712 |
| M9 ✔ | O botão "Limpar filtros" (estado vazio da aba Estoque) chama `setStockCategoryFilter` e `setStockCollectionFilter`, que **não existem** e geram `ReferenceError` | ProdutosManager:2322-2323 (os nomes corretos terminam em `s`) |
| M10 | Itens adicionados durante "Gravando..." são apagados pelo `clearCart` depois do `await` | PDV:642 |
| M11 | **O histórico se reescreve.** Filtros, chips e o "faturamento sem regra" da VendasList usam a categoria, a regra e o preço **atuais** do produto. Com filtro de categoria, os KPIs somam a venda inteira | VendasList:117, 127, 155-249 |
| M12 | O formulário de regra reinicia a cada snapshot de regras ou eventos. `FormasPagamentoConfig` sobrescreve edições a cada snapshot | RegraPrecoModal:96-179; FormasPagamentoConfig:42-74 |
| M13 ✔ | "Sem categoria" tem semânticas diferentes: o agrupamento inclui ids órfãos, o filtro não. Editar ou criar produto **atribui a 1ª categoria e coleção** sem aviso | ProdutosManager:87, 353, 375-392 (corrigido na F7-T09) |
| M14 | Criar depósito marcado como "padrão" não desmarca o anterior, resultando em 2 padrões. `setDefault` não é atômico | DepositosModal:77, 137-149 |
| M15 ✔ | Chaves de localStorage desatualizadas não são validadas. `crodiloja_selected_deposit` aponta para depósito inexistente, e os ajustes gravam numa chave fantasma. `crodiloja_event_id` aponta para origem excluída, gerando filtro fantasma em Vendas e id inválido em Regras | ProdutosManager:262-272; App:43, 178 |
| M16 | A edição inline de estoque persiste ao trocar de depósito A→B: Enter grava em B o valor que era de A | ProdutosManager:267-272 |
| M17 | Promoções acumulam **sem teto nem prioridade**: duas de 60% sobre o mesmo item somam 120%, limitado só pelo total ≥ 0 | fs:1293-1373 |
| M18 | Foto em base64 mais logs no mesmo documento caminham para 1 MiB. Ao estourar, cancelar uma venda daquele produto falha, porque o estorno grava log | fs:936 |
| M19 | O item adicionado na edição de venda usa o preço de tabela, mostra o estoque legado e aceita produto inativo | EditSaleModal:172-204 |
| M20 ✔ | Duas chamadas simultâneas de `confirmDialog` deixam a primeira Promise **pendente para sempre** | ConfirmModal:4-23 |
| M21 | Seed de produtos de teste em produção, sem trava. Aparece quando a lista está vazia, inclusive por erro de listener | PDV:653-687 |

### 5.3 Severidade BAIXA

Agrupados por tema.

**Dinheiro**
- Mistura de `toFixed`, `Math.round` e float. O `subtotal` do item é persistido sem arredondar. Há divergência de centavos (1,25% de 10,00).
- O parse de `replace(',','.')` quebra "1.234,56".
- Não há separador de milhar.

**Interface**
- O preço aparece riscado mesmo quando a regra é *mais cara*.
- `key={idx}` em listas editáveis.
- Primeiro frame vazio no EditSaleModal.
- O botão "Ir para Cadastro" fica ilegível no tema claro.
- O spinner não gira: `animate-spin` não existe. Também não existem `--bg-app`, `.badge-success`, `.badge-warning` nem `.navbar-hidden`.
- O `theme-color` é fixo no escuro.

**Validações ausentes**
- Percentuais (comissão, taxa, desconto) aceitam mais de 100%. **Corrigido na F7-T10 (`R-0151`).**
- Desconto maior que o subtotal é gravado. **Corrigido na F7-T10 (`R-0151`).**
- Nomes duplicados de categoria, coleção e origem são aceitos. **Aviso não bloqueante em produto, categoria, coleção, depósito e origem na F7-T10 (`R-0151`).**
- Desconto de 100% gera venda de R$0 sem confirmação. **Confirmação adicionada na F7-T10 (`R-0151`).**

**Auditoria**
- Os logs usam o relógio do cliente e "R$ 12.50" com ponto.
- `oldNome` nunca é passado.
- O log de produto é sempre classificado como "mudança de preço".

**Outros**
- Lote com mais de 500 produtos estoura o `writeBatch`. **Corrigido na F3-T04 (R-0068).**
- Possível PNG gigante no Safari (canvas sem WebP).
- Rótulos de forma de pagamento sem acento: "DEBITO", "CREDITO". **Corrigido na F7-T10 (`R-0151`), usando `rotuloDaForma` (`DÉBITO`, `CRÉDITO`) e `"COLEÇÃO"`.**

---

## 6. Problemas estruturais (o que a refatoração precisa resolver)

### 6.1 O cálculo de checkout está fragmentado

O fluxo real hoje:
1. O preço unitário vem da regra de origem, com prioridade produto > coleção > categoria > tabela.
2. Sobre o subtotal, aplicam-se as promoções somadas.
3. Sobre o restante, aplica-se o desconto da forma de pagamento.
4. O desconto manual **substitui** os automáticos, e o desconto padrão da regra também substitui, mas só pelo botão.
5. `total = subtotal − min(subtotal, desconto)`.
6. Comissão e taxa são calculadas sobre o total, e `líquido = total − taxa`.

Onde cada parte vive:

| Etapa | PDV | EditSaleModal | VendasList | Service |
|---|---|---|---|---|
| Regra ativa da origem | `find` (a primeira) | — | `Map.set` (a última) | — |
| Preço unitário | usa o service | **preço de tabela** | reimplementa a prioridade | `getEffectiveProductPriceDetails` |
| Promoções | usa o service | **não aplica** | — | `calculateCartPromotions` |
| Desconto de pagamento | inline (L258-272), 3 normalizações de formato | **não aplica** | — | — |
| Desconto manual | R$ ou %, máquina de estado em refs | só R$ | — | — |
| Comissão e taxa | inline (L536-555) | **copia a antiga** | — | — |
| Lucro | — | total − custo | total − custo − taxa | — |

O texto que descreve cada promoção (RegrasPrecoView:1212-1225) também não conhece a fórmula que o motor de fato aplica.

### 6.2 Duplicações transversais

| O que se repete | Ocorrências |
|---|---|
| Formatação de moeda `toFixed(2).replace('.',',')` | 46× em 6 arquivos; mais 82 "R$" escritos à mão; helpers de moeda quase idênticos em ProdutosManager:48-75 e RegraPrecoModal:23-50 |
| `getSaleDateObj` | idêntico em PDV:34-40 e VendasList:36-42 |
| Lista de formas de pagamento | 4×, com rótulos diferentes |
| Normalização do formato de pagamento | 4× |
| Cálculo do `defaultDeposit` | 3× |
| Ordenação `localeCompare` pt-BR | ~23×; 16 reordenam o que o service já entrega ordenado |
| Busca com `toLowerCase().includes` | 11×, **nenhuma ignora acentos** |
| Overlay de modal escrito à mão | 12×, com z-index de 50 a 9999 sem escala; só 3 fecham com ESC, todos com listener na `window` |
| Lightbox | 2× |
| Sentinelas | 6 diferentes: `'all'`, `'ALL'`, `'todas'`, `'uncategorized'`, `'__sem_categoria__'`, `'__sem_colecao__'` |
| "Sem categoria" | 4 semânticas diferentes (ver M13) |
| Detecção de "celular deitado" | 2× com critérios distintos; limiares de 550, 520, 899, 900 e 1050 px entre JS e CSS |
| ProdutosManager | 3 pipelines de filtro, 3 listas agrupadas, 3 pares de MultiSelect, 3 seletores "Organizar", 5 buscas com X, 6 estados vazios; abas Categorias e Coleções espelhadas (~210 linhas cada) |
| RegraPrecoModal | abas Categoria e Coleção quase idênticas; o bloco "toggle + %/R$ + valor" aparece 4×, e mais 6 handlers quase iguais no FormasPagamentoConfig |
| PromocaoModal | o seletor com checkbox e busca reimplementa o `MultiSelectDropdown` |
| firestoreService | 7 listeners com o mesmo esqueleto, 7 soft-deletes e 3 toggles; o bloco de auditoria aparece 33×; a lógica "tem chave ? increment : set" aparece 5× |

Cerca de 45-50% do service poderia virar 5 helpers genéricos.

### 6.3 Estado e efeitos

**Props copiadas para estado dentro de efeitos** (7 casos):
- EditSaleModal, RegraPrecoModal, PromocaoModal, FormasPagamentoConfig e outros.
- Causam o primeiro frame vazio e resets do formulário a cada snapshot.

**Desconto do PDV como máquina de estado**
- Usa 3 refs lidas **durante o render**, mais 2 efeitos redundantes.
- O ideal é um `useReducer` com `override: null | {tipo, valor, origem}` e o desconto efetivo derivado.

**Dependências obsoletas** (`exhaustive-deps`, 8 casos):
- App:99 é o bug A5.
- PDV:458: o carrinho não acompanha mudanças no preço de tabela.
- RegrasPrecoView:302 é o auto-seed com closure obsoleta de `products`.

**Estado sem utilidade**
- `notes` no PDV: sem interface, sempre "".
- `imageFileBlob`: só serve como flag.
- `isUploadingImage` na verdade significa "salvando".

**Formulários**
- Nove estados de formulário no ProdutosManager, no mesmo componente da lista. Cada tecla re-renderiza 3,8 mil linhas.

### 6.4 Desempenho e custo

**Leitura de dados**
- Na abertura do app, cada aparelho lê o somatório de todas as coleções, **inclusive as excluídas**, mais **todas as vendas desde sempre** com os logs.
- Sem cache persistente, cada reload relê tudo.
- Estimativa hipotética: 400 produtos, 20 mil vendas e 3 tablets abrindo 5× por dia dão cerca de 300 mil leituras por dia (a cota grátis é de 50 mil) e cerca de 90 MB por abertura (fotos mais vendas).
- O PDV mantém o histórico inteiro de vendas só para ordenar chips por vendas dos últimos 6 meses.

**Efeito de cada venda**
- Gera uma cascata nos outros aparelhos: snapshot de produtos, depois de vendas, recálculo do ranking O(vendas×itens) e re-render da grade inteira.

**Render**
- Lookups O(n²): `find` dentro de `map` em PDV, ProdutosManager, VendasList e RegraPrecoModal.
- A aba Estoque faz cerca de 8 passadas por render sobre os produtos, sem memo.
- Na VendasList, a "diferença por regra" roda 3× por item por render.
- Nenhuma lista é virtualizada.

**Imagens**
- Em base64, fazem o snapshot inicial baixar todas as fotos e manter tudo em memória.
- `loading="lazy"` não tem efeito com data URL.

### 6.5 Segurança e dados (infraestrutura)

- Faltam `firestore.rules`, `storage.rules`, `firestore.indexes.json` e headers no hosting.
- O script `npm run deploy` não roda o build antes.
- Configuração escrita direto no código, sem `import.meta.env`, sem separação entre dev e prod e sem emulador.
- `getStorage` é inicializado sem nenhum uso.
- **Não há** `ErrorBoundary`, retry de listener, tradução de erros do Firebase (36 toasts mostram `err.message` em inglês) nem estados de loading e erro nos dados.

### 6.6 UI, CSS e acessibilidade

**Tokens e CSS**
- `index.css` tem 49 tokens, com tema claro e escuro.
- Faltam os tokens: success (existem 3 verdes diferentes), cor de coleção (`#a855f7` 23×), cor sobre primário (`#fff` 71×), z-index e espaçamento.
- `App.css` é sobra do template do Vite.

**Acessibilidade**
- Os modais não têm `role="dialog"`, `aria-modal`, foco preso nem devolução de foco.
- O CSS global aplica `button { outline:none }` sem `:focus-visible`.
- 38 `<label>` sem associação com o campo e 54 `<button>` sem `type`.
- Cards e linhas clicáveis são `div`.
- Estados comunicados só por cor.
- `user-scalable=no` desativa o zoom.

**Responsividade**
- Metade é feita em JS (`innerWidth`) e metade em CSS (um `<style>` injetado no PDV), com limiares incoerentes entre si.

### 6.7 Convenções e higiene

**Nomenclatura**
- PT e EN misturados: funções em EN, campos e coleções em PT, componentes híbridos.
- O mesmo conceito com dois nomes: **Evento e Origem**, `Nome` e `nome`.

**Código morto**
- No service: 11 exports sem uso (8 aliases, `restoreDeletedDocument`, `deleteProductImage`, entre outros) e `uploadProductImage` importado sem uso.
- `allWithDeleted`.
- 15 ícones lucide importados sem uso.
- 16 `import React` desnecessários.
- `categoryMap`, `removeFromCart` e `currentEvent` (Navbar).
- `App.css`, `assets/react.svg`, `assets/vite.svg`, `assets/hero.png` e `public/icons.svg`.

**Dados gravados que nunca são lidos**: `historicoLogs`, `comissao`, `valorLiquido`, `cancelada`, `Nome` e `nomeRegra`.

**Repositório e ferramentas**
- Fins de linha misturados: 8 arquivos em CRLF, o resto em LF. Não existe `.gitattributes`.
- Sem testes, sem test runner, sem TypeScript, JSDoc ou PropTypes, sem Prettier e sem CI.
- O README está desatualizado e afirma ter regras de segurança que não estão no repositório.

---

## 7. Decisões de negócio pendentes

> **Atualização de 2026-12-07:** as respostas do usuário estão em [02-plano.md §2](02-plano.md#21-decisões). Lá estão as decisões D-01 a D-24, as suposições a validar (S-01 a S-10) e as perguntas ainda em aberto (Q-01 a Q-12). Esta seção é mantida como registro histórico.

Vários comportamentos atuais podem ser **intencionais ou bugs**. Precisam de definição antes do refactor, porque o refactor será **preservador de comportamento** por padrão.

1. **Estoque negativo** é permitido? O PDV deve exibir e validar o estoque?
2. **Modelo de estoque:** migrar uma única vez para `estoquePorDeposito` como fonte única da verdade (materializando o padrão)? Nesse caso, o `estoque` passa a ser um total derivado.
3. **Desconto manual × automático:** o manual substitui (hoje) ou soma? O automático pode sobrescrever o manual (hoje sim)? O "Desconto Padrão" da regra deve ser automático ou continuar como sugestão?
4. **Promoções:** acumulam sem teto (hoje)? Precisam de prioridade ou exclusividade? "A partir de N + R$X" deve ser fixo uma única vez (hoje) ou valer por item? O desconto "lote + %" deve ser pela média (hoje)?
5. **Edição de venda:** deve recalcular tudo com o mesmo motor do PDV (regra, promoção, pagamento, taxa, comissão)? Trocar a origem deve mover o estoque entre depósitos?
6. **Lucro:** qual é a definição única? Recomendado: `total − custo − taxa − comissão`.
7. **Histórico:** a VendasList deve usar só os snapshots gravados na venda (recomendado) em vez dos dados atuais?
8. **Carrinho** deve sobreviver à troca de aba e ao reload? (recomendado: sim)
9. **Auto-seed de promoções e seed de produtos de teste:** remover? (recomendado)
10. **Evento × Origem:** unificar em "Origem"? Continuar lendo `eventoId` e parar de gravar o duplicado?
11. **Papéis:** operador (só vende) × admin? Desligar o cadastro público no Auth?
12. **Imagens:** migrar para o Firebase Storage com URL e miniatura?
13. **Vendas:** histórico paginado e filtrado no servidor, com o ranking do PDV vindo de um agregado?
14. **Ferramentas:** TypeScript incremental ou JSDoc com `@ts-check`? Store externa (Zustand ou `useSyncExternalStore`) ou Context? React Router (hash ou history)?
15. **Método:** primeiro refatorar preservando 100% do comportamento (inclusive bugs, com testes de caracterização) e corrigir depois, em passos isolados? Ou corrigir os bugs ALTA durante o refactor?
16. **Baseline:** commitar o estado atual (cerca de 2,3 mil linhas não commitadas e 2 arquivos novos) antes de começar?

---

## 8. Direção arquitetural (preliminar, convergente entre as 6 auditorias)

> Ainda não é o plano. É o ponto em que todas as análises chegaram de forma independente.

```
src/
  app/        App (só composição), AppShell, routes, providers (Auth, Theme, Session/Origin, Toast, Confirm), ErrorBoundary, layout/Navbar
  shared/
    lib/      money (centavos inteiros + Intl BRL), dates (Timestamp→Date, TZ), text (busca sem acento), sort
    config/   constants (STORAGE_KEYS, BREAKPOINTS, PAYMENT_METHODS, sentinelas, enums de domínio)
    ui/       Modal (portal, a11y, ESC empilhado), BottomSheet, Lightbox, Tabs, SegmentedControl, ToggleSwitch,
              CurrencyInput, SearchInput, Badge, KpiCard, EmptyState, MultiSelect, AdjustmentField (toggle+%/R$+valor)
    hooks/    useMediaQuery, useEscapeKey, useLocalStorageState, useAsyncAction (trava contra duplo clique)
  domain/     PURO, sem React e sem Firebase, 100% testável
    pricing/  resolveActiveRule (única), unitPrice (chain: produto→coleção→categoria→tabela)
    promotions/ registry de estratégias por modo×tipo, describePromotion (mesma fonte do cálculo)
    checkout/ computeCheckout(lines, ctx, cfg) → subtotal, ajustes[], total, taxa, comissão, líquido, lucro, auditoria
    stock/    getStock, planStockDelta (modelo único)
    catalog/  filtros, agrupamento, "sem categoria" com semântica única
    payments/ normalizePaymentConfig (legado→novo)
  data/
    firebase/ client (initializeFirestore + persistentLocalCache, env, App Check), errors (code→PT)
    mappers/  fromFirestore/toFirestore: único ponto de compatibilidade legada; lista de campos permitidos
    repositories/ um por agregado (factory de soft delete + auditoria)
    use-cases/ registerSale (id gerado antes, batch, funciona offline), cancelSale/editSale (runTransaction + guarda de status), setDefaultDeposit, deleteDeposit (batch)
  features/
    pdv/ vendas/ catalogo/ (produtos, estoque, taxonomia, depósitos) precificacao/ (origens, promoções, pagamentos) origens/ auth/
      cada uma com: Page, components/, hooks/ (useCart com reducer, useDiscountState, useCheckout, useProductFilters, ...)
firestore.rules · storage.rules · firestore.indexes.json · firebase.json (rules, indexes, headers, emuladores, predeploy build)
```

**Padrões de projeto aplicáveis**

| Padrão | Uso |
|---|---|
| Repository e Factory | soft delete e auditoria genéricos |
| Mapper / Anti-Corruption Layer | schema legado |
| Strategy e Chain of Responsibility | motor de preço e de promoções |
| Pipeline | checkout |
| Use Case / Application Service | delimita transações |
| Reducer / State Machine | carrinho e desconto |
| Provider + hooks | Toast, Confirm, sessão |
| Observer com store externa e seletores memoizados | 9 coleções em tempo real sem re-render global |

**Ordem que todas as análises sugerem**
1. Baseline e testes de caracterização do domínio extraído (Vitest).
2. Higiene: código morto, `.gitattributes`, regras no repositório e auto-seed desligado.
3. `shared/lib` e `domain` puros, com testes.
4. Camada de dados: repositórios, mappers e transações.
5. Infraestrutura do app: providers, store, router e lazy loading.
6. Kit de UI e quebra dos god components.
7. Correções de comportamento conforme as decisões da seção 7, incluindo a migração de estoque.

---

## 9. Inventário de funcionalidades (checklist de regressão)

> Toda a lista precisa continuar funcionando após o refactor. Itens com **[BUG]** ou **[DECIDIR]** dependem da seção 7.

### 9.1 Shell, Navbar e Login

**Carregamento e autenticação**
- [ ] **SHELL-01** Enquanto o `onAuthStateChanged` não responde, aparece a tela "Carregando Crodiloja..." com o logo.
- [ ] **SHELL-02** Sem usuário, renderiza o LoginScreen (recebe `theme` e `toggleTheme`).
- [ ] **SHELL-03** Após o login, abre os 9 listeners. Eles são cancelados no logout ou na troca de usuário. **Mudou na F6, na F9 e na F14 (R-0137, R-0166, R-0167, R-0236):** as coleções são as da empresa e da loja abertas; o catálogo e as configurações chegam por sincronização incremental; `Vendas` não tem mais listener da coleção inteira; e o de `Estoques` só fica ligado com uma tela que mostra saldos aberta.

**Origem atual**
- [ ] **SHELL-04** Se nenhuma origem estiver selecionada, seleciona a 1ª (ordem A-Z). Uma mudança nas origens (renomear, vincular depósito, outro tablet) mantém a origem escolhida. **Mudou na F1-T03 (R-0034, A5):** antes, numa sessão que começava sem origem salva, qualquer mudança nas origens voltava a seleção para a 1ª.
- [ ] **SHELL-05** O `currentEventId` fica salvo em `localStorage.crodiloja_event_id` (só quando tem valor). O `currentEvent` cai para `events[0]` se o id for inválido. **Mudou na F4-T01.b (R-0076, M15):** a origem fica na chave da sessão (`origens:{uid}:{empresa}:{loja}:atual`); a chave antiga passa para ela uma vez e é apagada. Uma origem salva que não existe mais é trocada pela 1ª em A-Z, depois que as origens carregam (antes, o id inválido seguia para Vendas e Regras).

**Tema**
- [ ] **SHELL-06** Padrão `light`, salvo em `localStorage.crodiloja_theme`.
- [ ] **SHELL-07** Aplicado em `<html data-theme>` por um script anti-flash no `index.html` e também pelo App.
- [ ] **SHELL-08** Toggle Sol/Lua no Navbar e no Login, com tooltip "Mudar para Modo Claro/Escuro".
- [ ] **SHELL-09** Logo invertido no tema escuro (`.crodiloja-logo`).

**Abas e layout**
- [ ] **SHELL-10** Abas `pdv` (padrão, não persistida), `vendas`, `produtos` e `regras`. Trocar de aba zera o header oculto. **Mudou na F4-T01.d (R-0077, D-24; parte do M7):** o carrinho do PDV (itens, forma de pagamento, observação e campo de desconto) sobrevive à troca de aba e ao recarregamento, guardado em `pdv:{uid}:{empresa}:{loja}:carrinho`; "Limpar" e a venda finalizada o esvaziam. Filtros e formulários das outras telas continuam se perdendo até a F4-T02. **Mudou na F4-T02.a (R-0078, D-24; parte do M7):** a aba aberta fica na URL (`/e/{empresa}/l/{loja}/{pdv|vendas|produtos|precos}`; a aba `regras` é a seção `precos`): recarregar mantém a aba, e o voltar do navegador (e do Android) volta à aba anterior. Sem login, qualquer caminho leva a `/login`; logado, caminho desconhecido ou de outra loja leva ao PDV. **Mudou na F4-T02.b (R-0079; corrige o M7):** cada tela monta na 1ª visita e, ao trocar de aba, só se esconde (`<Activity>` do React 19.2): filtros, buscas e formulários abertos voltam como estavam. Recarregar a página ainda os perde (só a aba e o carrinho voltam). **Mudou na F4-T02.c (R-0080):** as abas internas de Produtos (`produtos/{lista,estoque,categorias,colecoes}`) e de Regras de Preço (`precos/{origens,promocoes,pagamentos}`) também ficam na URL: recarregar mantém a aba interna, o voltar do navegador volta à aba interna anterior e, ao trocar de seção, volta-se à última aba interna aberta.
- [ ] **SHELL-11** Layout com `100dvh`, em coluna e `overflow: hidden`.
- [ ] **SHELL-12** O header só se esconde automaticamente com celular deitado (`innerW>innerH && innerH≤550 && innerW≤1050`). Fora disso, qualquer resize força o header visível.
- [ ] **SHELL-13** O EventosModal fica sempre montado. Toast e Confirm só existem no ramo autenticado. **Mudou na F5-T07 (R-0107):** o modal de origens só é montado aberto, e o rascunho dele fica na sessão (ORIG-06).
- [ ] **SHELL-14** `index.html`: `lang` pt-BR, zoom desativado, `viewport-fit=cover`, título "Crodiloja - PDV de Vendas", favicon SVG, fonte Inter, `theme-color` `#0b0f19`. **Mudou na F9-T04 e na F9-T07 (R-0169, R-0172; DoD-20):** o zoom foi liberado, a fonte Inter vem com o app (sem o Google Fonts), a `theme-color` acompanha o tema e há o manifesto do app instalável.

**Navbar**
- [ ] **SHELL-15** Logo + "Crodiloja".
- [ ] **SHELL-16** Select "Origem:" ordenado. Troca sem confirmação, mesmo com carrinho aberto.
- [ ] **SHELL-17** "+ Criar 1ª Origem" quando não há origens. Botão "+" ("Adicionar nova origem") que abre o EventosModal.
- [ ] **SHELL-18** 4 abas (PDV, Vendas, Produtos, Regras de Preço), com estilo de aba ativa. **Mudou na F8 (R-0159, R-0161):** quem tem a permissão vê também "Equipe" e "Empresa", e o admin da plataforma vê "Plataforma".
- [ ] **SHELL-19** Logout com tooltip "Sair (email)" e `confirmDialog` ("Sair do Sistema", "Deseja realmente sair da sua conta?", "Sim, sair" / "Cancelar", danger). Depois chama `signOut`.
- [ ] **SHELL-20** Oculta com `isHeaderHidden`: maxHeight 0, opacity 0, translateY(-100%), transição de 0,28 s.
- [ ] **SHELL-21** Sticky com z-index 40. Com altura ≤520 px em paisagem, o padding é compactado (`index.css`).

**Login**
- [ ] **SHELL-22** `signInWithEmailAndPassword(email.trim(), senha)`.
- [ ] **SHELL-23** Campos vazios: "Por favor, preencha o e-mail e a senha."
- [ ] **SHELL-24** Mensagens de erro:
  - `invalid-credential`, `wrong-password` ou `user-not-found`: "E-mail ou senha incorretos."
  - `too-many-requests`: "Muitas tentativas sem sucesso. Aguarde um momento."
  - `network-request-failed`: "Falha de conexão. Verifique sua internet."
  - Outros: "Erro ao entrar: " + mensagem.
- [ ] **SHELL-25** Mostrar/ocultar senha. Botão "Entrando..." com opacidade 0,7.
- [ ] **SHELL-26** Não existe recuperação de senha nem cadastro. **Mudou na F8-T11 (R-0160; D-41, D-48):** há "Esqueci minha senha", que envia o e-mail de redefinição. O cadastro público continua sem existir.

**Versão** (item novo, F0-T14, R-0020; não fazia parte do inventário original de 203 itens)
- [ ] **SHELL-27** A versão do app (`v<versão>+<SHA>`, com `.mod` em build não commitado) aparece no rodapé do login e ao lado do nome "Crodiloja" na barra. Na barra, só com largura de 900 px ou mais.
- [ ] **SHELL-28** Um erro de render numa seção (PDV, Vendas, Produtos ou Regras de Preço) fica nela: ela mostra "Algo deu errado na tela …" com o botão "Tentar de novo", e a barra e as outras seções continuam funcionando. O erro vai para o console. **Novo na F4-T03.c (R-0084; plano F4-T03):** antes, o app inteiro ficava em branco.
- [ ] **SHELL-29** Com rede, se `Sistema/app.versaoMinimaApp` for maior que a versão do app, a loja não abre: aparece "Atualização necessária", com as duas versões, e o botão "Atualizar agora" recarrega a página. Sem rede, sem o documento, com erro na leitura ou com versão igual ou maior, o app abre normalmente. **Novo na F4-T03.d (R-0087; D-44):** o documento ainda não existe em nenhum ambiente; é criado na release, com o protocolo do §6. **Mudou na F15-T05.d (R-0265; AF-64):** "Atualizar agora" mostra "Atualizando...", instala a versão publicada e abre o app nela, também no app instalado. Antes, a página recarregada trazia de novo a versão guardada no aparelho, e a tela voltava.
- [ ] **SHELL-30** Depois do login, uma conta que não participa de nenhuma loja vê "Sem acesso", com o e-mail e o botão "Sair", e nenhum dado é lido; uma conta com várias lojas escolhe a loja em `/escolher` (e o app lembra a última no aparelho); com uma loja só, entra direto, como antes. **Novo na F4-T06.a (R-0097; plano §4.6):** antes, a conta sem participação entrava e os listeners falhavam por `permission-denied` (DADOS-09). **Mudou na F12-T06 (R-0207):** a última loja vem primeiro de `Usuarios/{uid}.ultimoContexto`, e a do aparelho fica como reserva (SHELL-38). **Mudou na F15-T05.d (R-0265; AF-70):** a escolha mostra os nomes da empresa e da loja (sem conexão, os códigos que não puderem ser lidos), e a conta com mais de uma loja tem o botão "Trocar de loja" na barra, que volta à escolha.
- [ ] **SHELL-31** Sair da conta (pela barra ou pelas telas do gate) espera os envios pendentes subirem; sem rede, com venda ou alteração ainda não enviada, a conta continua aberta e aparece o aviso "Há vendas ou alterações ainda não enviadas. Conecte-se à internet e espere o envio antes de sair.". Quando entra uma conta diferente da última do aparelho, o cache local do banco e as chaves da conta anterior são apagados antes de qualquer leitura; com o app aberto em outra aba, a limpeza falha e a tela pede para fechar as outras abas, com "Tentar de novo" e "Sair". **Novo na F4-T06.b (R-0098; plano §4.6, passo 5; RSK-20):** antes, a saída era imediata e a conta seguinte herdava o cache da anterior.
- [ ] **SHELL-32** O login baixa só o que a tela de login usa (sem o banco de dados nem as seções); depois do login, as seções são baixadas antes de abertas e abrem mesmo sem rede. Se uma parte do app falha ao carregar com rede (por exemplo, depois de uma atualização publicada), a página recarrega uma vez; se falhar de novo na mesma versão, ou sem rede, aparece o aviso da seção com "Tentar de novo". **Novo na F4-T04 (R-0099; DoD-16):** antes, o app inteiro vinha num bloco só, na abertura. **Mudou na F15-T05.d (R-0265; AF-65 e AF-67):** "Tentar de novo" baixa outra vez a parte que falhou, e o app instalado abre e vende sem rede, com teste. Antes, "Tentar de novo" repetia o erro até a página ser recarregada.
- [ ] **SHELL-33** Na Equipe, a empresa tem um titular só (D-93, F12-T03): o papel "Titular" não aparece ao adicionar um membro nem num convite, e só o admin da plataforma vê esse papel, ao editar o próprio titular. Quem não é admin não tem "Editar" nem "Desativar" num titular. Uma mudança que deixaria a empresa sem titular ativo, com dois titulares ou com uma loja ativa sem quem a administre é recusada com o motivo (por exemplo, "A empresa precisa manter ao menos um titular ativo."), e nada é gravado.
- [ ] **SHELL-34** Na Equipe, o gerente de uma loja vê só os membros e os convites da loja aberta, inclusive nas contagens das abas: o titular, o gerente da empresa e a equipe e os convites das outras lojas não aparecem. O titular e o gerente da empresa continuam vendo a equipe toda. **Novo na F12-T07 (D-94, AF-24):** antes, o gerente de uma loja via nomes, papéis e convites de todas as lojas da empresa.
- [ ] **SHELL-35** Com a empresa suspensa ou a loja encerrada (modo somente leitura, aviso no topo), nenhuma tela oferece gravar: no PDV o carrinho funciona, mas o botão de fechar a venda fica desligado e diz "SOMENTE LEITURA"; no histórico de Vendas não há "Editar" nem "Cancelar"; em Regras de Preço não há "Nova Regra por Origem", "Nova Promoção", "Pausar"/"Ativar", "Editar" nem "Excluir" ("PDV" continua); em Formas de Pagamento os campos ficam desligados e "Salvar Configurações" não aparece. As telas perguntam "pode fazer esta ação?" (D-47), e a resposta já leva em conta a situação. **Novo na F12-T04 (AF-17):** antes, essas ações apareciam e falhavam no servidor com um erro genérico. **Mudou na F15-T05.d (R-0265; AF-66):** vale também em Categorias, Coleções e Estoque (sem criar, renomear, excluir, ajustar nem definir), e a suspensão ou a volta ao normal chegam ao app aberto, sem recarregar. Se a empresa for encerrada, a pessoa sai da loja com o motivo.
- [ ] **SHELL-36** A sessão aberta acompanha o membro da conta: quando o papel ou as permissões mudam, as telas mudam junto, sem sair da loja; quando o membro é desativado, excluído ou perde o papel na loja aberta, aparece o aviso "O seu acesso a esta loja foi desativado ou removido. A conta saiu da loja.", e a conta entra na loja que sobrou, vai à escolha ou vê "Sem acesso". Sem o documento no aparelho (fora da rede), nada muda. **Novo na F12-T04 (AF-18; D-47, D-57):** antes, a sessão ficava com as permissões da entrada até a página ser recarregada.
- [ ] **SHELL-37** Ao abrir a loja, o gate diz o motivo de cada recusa: a conta sem papel na loja vê "Sem acesso" com "A conta <e-mail> não tem acesso à loja <loja> da empresa <empresa>." (ou "A empresa <empresa> está encerrada: as lojas dela não abrem mais."), com "Escolher outra loja" quando há outra e "Sair"; uma falha de leitura (por exemplo, sem rede) mostra "Não foi possível abrir a loja" com o motivo, "Tentar de novo" e "Sair", e a sessão não abre. O admin da plataforma que não é membro da empresa vê "Acesso da plataforma" e só entra depois de informar o motivo (pelo menos 3 caracteres) em "Motivo do acesso" e tocar em "Registrar e acessar", que grava o `AcessoDaPlataforma` na auditoria da empresa; vale também para quem entra pela URL ou pela última loja lembrada. O registro vale para a empresa enquanto o app fica aberto: trocar de loja na mesma empresa não pede de novo, e recarregar pede; o "Acessar" do painel da plataforma conta como registro. **Novo na F12-T06 (AF-20, AF-21; D-71):** antes, só o "Acessar" do painel gravava o acesso, a falha ao abrir virava uma tela genérica e a leitura da empresa que falhava abria a sessão sem a situação. **Mudou na F15-T05.c (R-0264; AF-62):** sem conexão e sem nada no aparelho, a conta vê a falha com o motivo, e não "Sem acesso".
- [ ] **SHELL-38** A loja aberta fica em `Usuarios/{uid}.ultimoContexto`, e o próximo login de qualquer aparelho entra nela, se a conta ainda tiver acesso; senão, vale a última do aparelho. O `ultimoContexto` e os aceites dos termos são gravados por um repositório só, em sequência e por transação com a `versao`, sem que uma gravação apague a outra no primeiro acesso. **Novo na F12-T06 (AF-12; plano §4.6, passo 3):** antes, o `ultimoContexto` era gravado sem a `UnidadeDeTrabalho`, disputava o `Usuarios/{uid}` com os aceites e não era lido.
- [ ] **SHELL-39** Na tela do convite (`/convite/<empresa>/<convite>`), sem conta aberta, um texto explica que o convite só vale para uma conta que já existe e como conseguir uma: quem enviou o convite pede ao administrador da plataforma, que cria a conta com o e-mail convidado, e a senha é definida em "Esqueci minha senha", na tela de entrada. O formulário pede o nome, o e-mail e a senha de uma conta existente, sem "Criar senha" nem "Já tenho conta". A conta que entra pelo convite prepara o aparelho antes de ler ou gravar (com outra conta antes, o cache dela é apagado). Com outra conta aberta, "Sair" segue a regra da troca de conta: sem rede e com envios pendentes, a conta continua aberta, com o aviso "Há vendas ou alterações ainda não enviadas…"; com a rede de volta, os envios sobem e a conta sai. **Novo na F12-T05 (AF-19; D-90, F4-T06, RSK-20):** antes, o convite oferecia "Criar senha", que falha com o cadastro público desligado, e "Sair" saía sem esperar os envios nem preparar o aparelho.
- [ ] **SHELL-40** A empresa gravada num formato de dados (`formatoDosDados`) que esta versão do app não abre não entra: o gate mostra "Os dados desta empresa estão num formato que esta versão do app não abre. Feche e abra o app de novo para atualizá-lo e, se continuar, fale com o administrador.", com "Tentar de novo" e "Sair". Um documento que chega do servidor fora do formato da coleção aparece na tela como antes, e o problema vai uma vez por coleção e motivo para o `ErrosApp` (diagnóstico do admin); a versão antiga de um documento (os resumos na `schemaVersao` 2) chega à tela convertida. **Novo na F14-T01 (AF-26; D-64, D-100):** antes, o app não lia o `formatoDosDados` nem conferia os documentos lidos. **Mudou na F15-T05.g (AF-78, R-0268):** um documento gravado por uma versão mais nova do app abre só para leitura; ao salvar, aparece "Este registro foi salvo por uma versão mais nova do app. Atualize o app para poder alterá-lo.", e nada é gravado.
- [ ] **SHELL-41** Num plano com limite para um cadastro (lojas, produtos, depósitos, membros ou fotos), o formulário mostra o uso antes de salvar, como "4 de 5 produtos do plano" (antes de o uso chegar, "Limite do plano: 5 produtos"). Com o limite atingido, mostra "Limite do plano atingido: 5 de 5 produtos" e não salva. Sem conexão, avisa "Sem conexão: este cadastro conta no limite do plano e só pode ser salvo com conexão." e não salva; se o salvar chegar ao caso de uso sem rede, a mensagem é "Este cadastro conta no limite do plano e só pode ser salvo com conexão. Conecte-se e tente de novo.". A foto conta só num produto sem foto, inclusive a que volta depois de removida (D-87); o membro, só o novo. Sem limite, como no plano `interno`, nada muda: nada aparece, nada é lido a mais e o cadastro salva sem rede, como antes. **Novo na F14-T03 (AF-28, AF-49; D-102; plano §4.6, passos 1 e 5):** antes, a conferência no aparelho lia o uso só do cache, que nada carregava fora da tela da empresa, e o uso contava como 0: o cadastro acima do limite só era barrado no servidor, com erro genérico. **Mudou na F15-T05.g (AF-78, Q-30, R-0268):** na tela da Empresa, o cartão de vendas do mês acima do limite do plano mostra "Acima do limite do plano. As vendas continuam liberadas.". A venda nunca é barrada.
- [ ] **SHELL-42** Uma leitura que falha (sem conexão e fora do cache, acesso negado, cota) mostra o motivo, em vez de parecer vazia. No Histórico, a lista mostra "Não foi possível carregar as vendas: <motivo>" com "Tentar de novo", que lê de novo e volta a acompanhar as vendas, e os indicadores mostram "Não foi possível calcular os indicadores: <motivo>"; a página seguinte que falha avisa e mantém as já carregadas. Na Equipe, na Empresa e no painel da plataforma, "Não foi possível carregar a equipe / os dados da empresa / o painel: <motivo>", com "Tentar de novo", e o que foi lido continua na tela. A exportação lê só do servidor: sem conexão, não sai, em vez de sair só com o que está no aparelho (AF-56, F15-T02). A que não sai diz a coleção e a loja: "A exportação não saiu: não foi possível ler Vendas (Principal). <motivo>". Os movimentos do produto mostram "Não foi possível carregar os movimentos: <motivo>"; a foto que não pôde ser carregada avisa "Não foi possível carregar a foto: <motivo>" e mantém a miniatura; o link do convite que não pôde ser copiado aparece para copiar à mão ("Não foi possível copiar o link. Copie-o daqui: <link>"). A loja que não pôde ser lida não abre a sessão: o gate mostra "Não foi possível abrir a loja" com o motivo (SHELL-37). A conferência de uma venda pendente que falha por outro motivo que não a falta de rede vai para o `ErrosApp`; o ranking das categorias do PDV que não pôde ser lido deixa a ordem padrão, sem aviso. **Novo na F14-T05 (AF-31, AF-51; plano §4.4):** antes, a falha virava a lista vazia ("Nenhuma venda", "Nenhum membro") ou zero nos indicadores, a exportação saía com a coleção vazia, sem aviso, e a loja que não pôde ser lida abria a sessão no fuso padrão. **Mudou na F15-T05.c (R-0264; AF-62):** sem conexão, uma consulta também mostra o motivo, em vez de trazer só o que está no aparelho: o lucro do período, a equipe, os convites, os movimentos do produto e os preços da época na edição. O histórico continua mostrando as vendas que o aparelho tem, e só diz o motivo quando não tem nenhuma.
- [ ] **SHELL-43** Cada seção funciona só com o teclado: o Tab chega em todos os controles, o foco sempre aparece, não sai da janela aberta e volta ao botão que a abriu. Nas listas, o nome de cada botão para o leitor de tela traz o item ("Editar: Chaveiro"). O axe não aponta violação séria nem crítica em nenhuma tela, aba ou janela, nos temas claro e escuro. **Novo na F15-T03 (AF-37, AF-54, AF-58; DoD-20).** **Mudou na F15-T05.d (R-0265; AF-69):** os três botões de lista que faltavam também dizem o item (dois na regra de preço e um na edição de venda).

### 9.2 Componentes comuns

**Confirm**
- [ ] **COMUM-01** `await confirmDialog({title, message, confirmText, cancelText, danger})` devolve um booleano. **Mudou na F4-T03.a (R-0082; corrige o M20):** pedidos feitos antes de responder o anterior entram numa fila e aparecem um de cada vez, cada um com a própria resposta; se o diálogo sai da tela (logout), os pendentes recebem `false`.
- [ ] **COMUM-02** Valores padrão: "Confirmação", "Tem certeza que deseja prosseguir?", "Confirmar", "Cancelar", com `danger=true`.
- [ ] **COMUM-03** ESC, clique no fundo e X cancelam. Confirmar tem `autoFocus`, então Enter confirma.
- [ ] **COMUM-04** Usa `white-space: pre-line`. Ícone AlertTriangle ou HelpCircle. Se não estiver montado, faz `console.warn` e resolve `false`.

**Toast**
- [ ] **COMUM-05** Métodos `toast.success`, `error`, `warning` e `info(msg, duration)`, com durações padrão de 3500, 4500, 4000 e 3500 ms. `duration ≤ 0` deixa o toast fixo.
- [ ] **COMUM-06** Pilha no topo central, largura 90% com máximo de 440 px, z-index 9999, sem limite de quantidade, com botão de fechar.

**MultiSelectDropdown**
- [ ] **COMUM-07** Gatilho mostra o placeholder, o nome do item, "1 {singular}" ou "N {plural}", com badge de contagem.
- [ ] **COMUM-08** X dentro do gatilho limpa a seleção. Seta gira ao abrir.
- [ ] **COMUM-09** Clique fora fecha.
- [ ] **COMUM-10** Busca interna só com mais de 5 opções. A busca persiste ao fechar.
- [ ] **COMUM-11** `allLabel` limpa a seleção (vazio significa todos). "Marcar todas" ignora a busca.
- [ ] **COMUM-12** Checkbox visual. `count` é opcional.

### 9.3 PDV: catálogo

**Busca e categorias**
- [ ] **PDVCAT-01** Só exibe produtos com `ativo !== false`.
- [ ] **PDVCAT-02** Busca por nome com lowercase, trim e `includes`. Não ignora acentos, não tem debounce. Botão X limpa.
- [ ] **PDVCAT-03** Chips de categoria com multisseleção. "Todos (N ativos)" limpa a seleção. Chip selecionado mostra ✓.
  - A contagem por chip ignora a busca.
  - Tooltip com "X: N vendida(s) nos últimos 6 meses" ou "sem vendas nos últimos 6 meses".
- [ ] **PDVCAT-04** Chips e grupos são ordenados por quantidade vendida nos últimos 6 meses, com desempate alfabético. A categoria vem do item vendido; se não houver, do produto. A ordem muda ao vivo. **Mudou na F9-T03 (R-0168):** a quantidade vem dos resumos do dia (`Resumos.porCategoria`), lidos uma vez por dia e guardados no aparelho; a ordem não muda mais ao vivo.
- [ ] **PDVCAT-05** "Ver todas" / "Recolher": recolhido é 1 linha com scroll horizontal; expandido quebra linha, com máximo de 180 px. A barra vai de 140 para 340 px.

**Grade de produtos**
- [ ] **PDVCAT-06** Grupos por categoria com cabeçalho "Nome:" e "N item/itens". Produtos em ordem A-Z.
- [ ] **PDVCAT-07** Grupo "Outros" para produto sem categoria ou com categoria excluída. Só aparece sem filtro.
- [ ] **PDVCAT-08** Sem produtos: "Nenhum produto cadastrado ainda", o texto "Cadastre os produtos na aba Produtos para começar a vender." e o botão "Ir para Cadastro de Produtos". **Mudou na F1-T02 (R-0031, D-32, M21):** o botão "Carregar Produtos de Teste", que criava 3 categorias e 4 produtos, saiu do app.
- [ ] **PDVCAT-09** Sem resultado no filtro: "Nenhum produto encontrado para o filtro selecionado."

**Card do produto**
- [ ] **PDVCAT-10** Clique adiciona 1 unidade. Ao pressionar, escala para 0,98.
- [ ] **PDVCAT-11** Borda primária quando o produto já está no carrinho, com badge de quantidade.
- [ ] **PDVCAT-12** Nome cortado em 2 linhas, com `title`. Grade `minmax(180px)`, altura mínima de 130.
- [ ] **PDVCAT-13** Foto vem de `fotoUrl`, `foto`, `imagemUrl` ou `imagem`. Miniatura de 56 px com lazy.
  - Com foto: clicar abre o lightbox, e o hover dá zoom.
  - Sem foto: placeholder, e clicar adiciona ao carrinho.
  - **Mudou na F6-T02.f (R-0137, D-21):** o card mostra a miniatura gravada no produto (até 96 px).
- [ ] **PDVCAT-14** Botão "−" aparece quando a quantidade é maior que 0 (com stopPropagation). O "+" é só visual.
- [ ] **PDVCAT-15** Mostra o preço efetivo da regra. O preço de tabela aparece riscado sempre que for diferente.

**Lightbox**
- [ ] **PDVCAT-16** Fecha com clique fora, X ou ESC. Mostra o nome e a imagem com no máximo 65vh. **Mudou na F6-T02.f (R-0137, D-21) e na F14-T05 (R-0240 a R-0242):** a foto inteira é lida ao abrir; enquanto não chega, ou se não puder ser lida, fica a miniatura, com o motivo da falha num aviso.

### 9.4 PDV: carrinho, preço e checkout

**Carrinho**
- [ ] **PDVVEN-01** `addToCart`: se o item já existe, soma 1 e **recalcula o preço** da linha. Se não existe, cria a linha `{produtoId, nome, precoUnitario, precoOriginal, origemPreco, regraPrecoId, regraPrecoNome, precoCusto, categoriaId, colecaoId, quantidade, subtotal}`.
- [ ] **PDVVEN-02** Não verifica estoque nem mostra estoque no PDV. **[DECIDIR]**
- [ ] **PDVVEN-03** `updateQuantity` ±1. Com quantidade ≤ 0, remove a linha. Não recalcula o preço.
- [ ] **PDVVEN-04** Troca da regra ou da origem recalcula o preço do carrinho todo.
- [ ] **PDVVEN-05** "Limpar" sem confirmação zera carrinho, desconto e refs. **Mudou na F7-T02 (R-0144):** zera também a observação e religa os descontos automáticos que estavam desligados.
- [ ] **PDVVEN-06** Linha do item: nome, "R$ x cada", botões −/qtd/+ de 32 px e subtotal.
- [ ] **PDVVEN-07** Cabeçalho: "Venda Atual" com total de unidades, badge do depósito (se a origem tiver um vinculado) e badge "Regra Ativa".
- [ ] **PDVVEN-08** Carrinho vazio: "Carrinho vazio" e "Toque nos produtos ao lado para adicionar à venda rápida."

**Preço e descontos**
- [ ] **PDVVEN-09** Regra ativa: a primeira com `origemId` ou `eventoId` igual à origem atual e `ativo !== false`.
- [ ] **PDVVEN-10** Prioridade de preço: produto > coleção > categoria > tabela. Aceita valor ≥ 0.
- [ ] **PDVVEN-11** Promoções (motor no service):
  - Filtradas por `origemIds` (`'todas'` ou vazio vale para todas).
  - Alvo: geral, categoria, coleção ou produto, usando os ids gravados no item.
  - Fórmulas:

    | Modo | R$ | % |
    |---|---|---|
    | Lote | `floor(q/m)·v` | `S·(m·floor(q/m)/q)·v%` |
    | Atingiu | `v` uma única vez | `S·v%` |

  - Cada promoção é limitada ao subtotal dos itens que ela atinge e arredondada a 2 casas. Elas **se acumulam**.
  - **Mudou na F7-T01 e na F7-T02 (R-0143, R-0144; D-31, M17):** as promoções entram em cascata, na `ordem` de cada uma: cada promoção incide sobre o que as anteriores deixaram nos itens dela, e não mais sobre o subtotal cheio. O valor é repartido entre os itens pelo maior resto.
- [ ] **PDVVEN-12** Desconto da forma de pagamento: lê `cfg.desconto || cfg` (formato novo ou antigo).
  - %: `round2((subtotal − promo) × %)`.
  - R$: `min(subtotal − promo, valor)`.
  - **Mudou na F7-T01 (R-0143; D-31):** incide sobre o que sobra depois das promoções **e** do desconto da regra da origem.
- [ ] **PDVVEN-13** Desconto automático = `round2(promo + pagamento)`. Ele preenche o campo de desconto (em R$) quando o usuário não editou à mão.
  - Se foi editado, o valor manual é sobrescrito sempre que o automático **aumenta**. **[DECIDIR M6]**
  - Carrinho vazio reseta tudo.
  - **Mudou na F7-T02 (R-0144; D-09, D-31, M6 corrigido):** o campo é só do desconto manual, que começa vazio, soma aos automáticos e nunca é sobrescrito. Os automáticos (promoções, regra da origem e forma de pagamento) aparecem numa lista própria, na ordem da cascata.
- [ ] **PDVVEN-14** Botão "⚡ Auto (R$ X)" restaura o automático. Aparece quando o desconto foi editado à mão e o automático é maior que 0. **Mudou na F7-T02 (R-0144; D-12):** o botão saiu. Cada desconto automático tem um interruptor, e "Desligar todos"/"Religar todos" vale para a lista. **Mudou na F15-T05.b (R-0263; AF-68):** no celular deitado, os interruptores continuam na tela com todos desligados.
- [ ] **PDVVEN-15** Botão "⚡ Aplicar X% / R$ X": aparece quando a regra tem `descontoPadrao.valor > 0` e o desconto atual é 0.
  - Aplica o tipo e o valor da regra e marca a origem como `REGRA_ORIGEM`.
  - Toast "Desconto padrão da regra aplicado!".
  - **Mudou na F7-T02 (R-0144; D-10, D-12):** o botão saiu. O desconto padrão da regra entra sozinho na cascata, depois das promoções, e pode ser desligado no interruptor dele.
- [ ] **PDVVEN-16** Toggle R$/% marca o desconto como MANUAL. Input numérico, mínimo 0, vazio quando o valor é 0, negativo vira 0. **Mudou na F7-T02 e na F7-T10 (R-0144, R-0151):** o toggle e o campo são do desconto manual. Acima de 100% ou do subtotal, o valor é limitado, com um aviso.
- [ ] **PDVVEN-17** `discountValue`:
  - %: `min(subtotal, subtotal × n/100)`.
  - R$: `min(subtotal, n)`.
  - `total = max(0, subtotal − desconto)`. Desconto de 100% é aceito.
  - **Mudou na F7-T01 e na F7-T10 (R-0143, R-0151; D-31):** o manual incide sobre o que sobra depois dos automáticos, e o total é o subtotal menos todos os descontos. Uma venda de R$ 0,00 pede confirmação ("Confirmar Venda de R$ 0,00").
- [ ] **PDVVEN-18** Formas de pagamento:

  | Forma | Cor |
  |---|---|
  | Pix (padrão) | #0ea5e9 |
  | Dinheiro | #f59e0b |
  | Débito | #3b82f6 |
  | Crédito | #8b5cf6 |

  - A forma escolhida é mantida entre vendas.
  - O botão mostra o badge "-X%" ou "-R$X" quando há desconto configurado.
- [ ] **PDVVEN-19** Resumo: Subtotal, "Desconto: - R$", uma linha por promoção, a linha "PIX (10%)" ou "DINHEIRO (R$ 2)" do pagamento, lida da mesma configuração do cálculo (formato novo ou antigo), e "TOTAL A PAGAR". **Mudou na F1-T07 (R-0032, M5):** antes, o rótulo lia só o formato antigo e mostrava "PIX (R$ undefined)" no formato novo. **Mudou na F7-T02 (R-0144):** o resumo tem só o subtotal, o desconto total (quando há) e o total. As promoções e a forma, com o valor de cada uma, passaram à lista de descontos automáticos.
- [ ] **PDVVEN-20** Taxa e comissão são calculadas só no checkout, sem aparecer na tela.
  - Comissão: % do total ou valor fixo.
  - Taxa: `paymentDiscounts[m].taxa`, em % ou fixa.
  - `valorLiquido = total − taxa`.

**Checkout**
- [ ] **PDVVEN-21** Carrinho vazio: não faz nada. Sem origem: warning "Por favor, crie ou selecione uma origem no topo antes de registrar a venda!".
- [ ] **PDVVEN-22** Durante o envio: botão desabilitado com "Gravando...". **Mudou na F3-T04 (R-0065, A6):** a venda é gravada no aparelho e a tela confirma na hora, com ou sem rede; o envio ao banco segue depois, sozinho, quando há conexão. Antes, sem rede, o botão ficava em "Gravando..." até a rede voltar. **Mudou na F9-T05 (R-0170):** sem rede, o modal da venda mostra "Pendente de envio" e o topo conta as vendas pendentes.
- [ ] **PDVVEN-23** Natureza do desconto, por prioridade: `REGRA_ORIGEM` > `MANUAL` > `COMBINADO` > `PROMOCAO_AUTOMATICA` > `FORMA_PAGAMENTO`. Sem desconto: `NENHUM`. **Mudou na F7-T02 (R-0144):** a natureza única deu lugar à lista `ajustes`: um item por desconto aplicado (`PROMOCAO`, `DESCONTO_REGRA`, `FORMA_PAGAMENTO` e `MANUAL`), e as chaves dos desligados em `descontosDesligados`.
- [ ] **PDVVEN-24** Depósito da venda: o da origem; se não houver, o padrão; depois `deposits[0]`; por fim `null`. **Mudou na F6-T02.f (R-0137, A3):** o padrão é um campo só, `Configuracoes/estoque.depositoPadraoId`, e não mais uma marca em cada depósito.
- [ ] **PDVVEN-25** Payload gravado:
  ```
  { eventoId, eventoNome, origemId, origemNome, depositoId, depositoNome, regraPrecoId,
    comissao, taxaPagamento, taxaPagamentoConfig, valorLiquido, itens[], subtotal, desconto,
    auditoriaDesconto:{valorTotalDesconto, natureza, foiEditadoManualmente, valorCalculadoAutomatico,
      inputInformado{tipo,valor}, promocoesAplicadas[{id,nome,desconto,qtdItens}],
      descontoFormaPagamento|null, descontoRegraOrigem|null},
    valorTotal, formaPagamento, observacoes:"", criadoPor }
  ```
  O service ainda adiciona `excluido:false`, os campos de auditoria e `historicoLogs[CRIACAO]`.
  **Mudou na F3-T07 (R-0071):** a venda ganha o campo `appVersao` (a versão do build que a registrou, como `0.0.0+daf8a3c`), e cada entrada do `historicoLogs` de qualquer documento também. Nada muda na tela.
  **Mudou na F6 e na F7-T02 (R-0137, R-0144):** a venda é gravada no modelo v2 (`03-modelo-dados-v2.md`, `Vendas`): em centavos e pontos-base, com `versaoMotor` `checkout@2`, `ajustes`, `descontosDesligados`, `pagamentos`, `comissoes` e `contextoPreco` (as versões das regras usadas). O custo vai para `VendasCustos`, e o histórico, para `Auditoria` e `Versoes`.
- [ ] **PDVVEN-26** O estoque é baixado no mesmo batch da venda (com `increment`). Estoque negativo é permitido. **Mudou na F6-T02.f (R-0137, A2):** o saldo fica em `Estoques`, por variante e depósito, e não mais no produto; a baixa continua no mesmo lote da venda.
- [ ] **PDVVEN-27** Sucesso:
  - Modal "Venda Registrada!" com a forma de pagamento, "(N itens)", o total e o botão "Nova Venda (Próximo Cliente)".
  - Toast de sucesso, `clearCart` e o bottom sheet fecha.
  - **Mudou na F7-T10 e na F9-T05 (R-0151, R-0170):** "DÉBITO" e "CRÉDITO" com acento; sem rede, o modal mostra "Pendente de envio".
- [ ] **PDVVEN-28** Erro: toast "Houve um erro ao registrar a venda: {msg}". O carrinho é mantido. **Mudou no R-0065 (A6; texto acrescentado no R-0117):** sem rede, a venda é aceita na hora no aparelho e sobe quando a rede volta; o toast de erro aparece quando a gravação no aparelho falha. A recusa do servidor só vai para o console. **Mudou na F9-T05 e na F11-T03 (R-0170, R-0186):** a venda recusada pelo servidor aparece num aviso no topo, com "Restaurar no carrinho" e "Dispensar", e vai para o `ErrosApp`. **Mudou na F15-T05.b (R-0263; AF-68):** com itens no carrinho, "Restaurar no carrinho" pergunta antes de substituí-los.
- [ ] **PDVVEN-29** Não são resetados após a venda: forma de pagamento, busca, filtros e expansão dos chips.
- [ ] **PDVVEN-36** A venda do carrinho tem um id desde o 1º item, guardado no rascunho do aparelho: o mesmo id enquanto houver itens, e o carrinho vazio fica sem id. Enviar de novo a mesma venda (o carrinho não chegou a ser limpo depois da gravação, como numa queda do app) não cria outra: aparece o aviso "Esta venda já estava registrada. O carrinho foi limpo." e o carrinho é limpo como depois de uma venda. A venda recusada pelo servidor volta ao carrinho com o id dela. Os itens postos durante a gravação ficam no carrinho, com um id novo. **Novo na F13-T05 (AF-27; plano §4.6, passo 1):** antes, o id nascia na gravação, e um reenvio criava outra venda.

**Responsivo**
- [ ] **PDVVEN-30** Largura ≥ 900 px: painel lateral de 380 px (máximo 40%).
- [ ] **PDVVEN-31** Largura < 900 px em retrato: barra inferior (unidades, "Toque para fechar a venda", total, "Pagar →") que abre o bottom sheet (85vh, máximo 750 px, slide-up). Fecha com o fundo ou X.
- [ ] **PDVVEN-32** Paisagem com altura ≤ 550 ou largura ≤ 899: painel de 48% (mínimo 300 px).
- [ ] **PDVVEN-33** Altura ≤ 520: layout compacto. Os botões de pagamento perdem o ícone e o título some. O subtotal some. A linha de desconto só aparece se for maior que 0. O total fica ao lado do botão de 48 px.
- [ ] **PDVVEN-34** Header escondido por gestos em celular deitado:
  - Scroll maior que 5 px esconde; só reaparece no topo.
  - Toque: subir mais de 15 px esconde, descer mais de 20 px mostra.
  - Roda do mouse: ±5.
  - Esconde o Navbar, a barra de busca e o cabeçalho do carrinho.
- [ ] **PDVVEN-35** Padding inferior de 90 px na grade para a barra móvel.

### 9.5 Vendas: histórico

**Filtros**
- [ ] **VENHIS-01** Origem: select com "Todas as Origens" (`ALL`) e as origens em A-Z. O valor inicial vem de `currentEventId`. A venda casa se `origemId` ou `eventoId` for igual ao selecionado. **Mudou na F9-T02 (R-0167):** a lista vem em páginas de 25 vendas, com "Carregar mais", e o filtro é feito na consulta. **Mudou na F15-T05.c (R-0264; AF-63):** com filtros combinados (origem com categoria, por exemplo), a lista e os indicadores também acompanham as vendas ao vivo.
- [ ] **VENHIS-02** Período: padrão dos últimos 90 dias até hoje. **Mudou no R-0117 (F5-T09):** com a seção mantida montada (M7), o padrão acompanha o dia (ao voltar à seção, ao voltar para o app e a cada minuto) enquanto as datas não forem mudadas na tela; uma data escolhida fica. **Mudou no R-0237 (F14-T04.c; D-105):** o padrão passa a ser os últimos 31 dias até hoje.
  - O início vale a partir de 00:00 e o fim até 23:59:59.999, no horário local.
  - Data vazia desativa aquele limite.
  - Venda sem data sempre passa. Início maior que fim não é validado.
- [ ] **VENHIS-03** Categorias e coleções (MultiSelect):
  - Inclui as opções "Sem categoria" e "Sem coleção".
  - A venda entra se **algum item** casar (lógica OU).
  - Usa a categoria ou coleção atual do produto e, na falta, o snapshot do item. **[DECIDIR #7]**
  - **Mudou na F7-T06 e na F7-T09 (R-0146, R-0150; D-13, M11 corrigido):** vale a categoria e a coleção gravadas no item da venda, e não mais as atuais do produto. "Sem categoria" e "Sem coleção" incluem as que foram excluídas.
- [ ] **VENHIS-04** "Limpar filtros" aparece com origem, categoria ou coleção ativas. Não limpa as datas. Repete no estado vazio.

**KPIs** (sobre as vendas filtradas)
- [ ] **VENHIS-05** Faturamento = Σ `valorTotal`. Entre parênteses, o faturamento "sem a regra de origem" quando ele for maior. **Mudou na F7-T06, na F9-T02 e na F11-T06 (R-0146, R-0167, R-0190; D-13):** com filtro de categoria ou coleção, soma só os itens que casam. O "sem a regra" usa o preço de tabela gravado na venda. Os valores vêm dos resumos do dia quando o filtro permite.
- [ ] **VENHIS-06** Ticket médio. Quantidade de vendas ("pedido"/"pedidos"). Itens vendidos ("un."). **Mudou na F7-T06 (R-0146; D-13):** com filtro de categoria ou coleção, o ticket e os itens consideram só os itens que casam.
- [ ] **VENHIS-07** Lucro bruto = Σ(`valorTotal` − Σ custo do snapshot × quantidade − `taxaPagamento`). Não desconta comissão. **[DECIDIR #6]** **Mudou no R-0237 (F14-T04.c; D-91, D-105):** para quem vê custo, o lucro só é calculado no botão "Calcular lucro", para o período do filtro de até 92 dias; acima disso, ou sem uma das datas, o botão fica desligado com o motivo. Uma venda no período depois do cálculo mostra "Recalcular". **Mudou na F7-T06 (R-0146; D-29, D-30):** desconta também a comissão, usa o custo que valia na data da venda e só aparece para quem tem a permissão `custo.ver`.

**Lista**
- [ ] **VENHIS-08** Estados vazios:
  - "Nenhuma venda registrada ainda" / "Faça sua primeira venda na aba PDV…". **Mudou na F15-T05.d (R-0265; AF-69, D-105):** sem filtro, quando só os últimos 31 dias estão vazios, "Nenhuma venda nos últimos 31 dias" / "Faça uma venda na aba PDV ou mude o início do período para ver as vendas mais antigas.".
  - "Nenhuma venda encontrada com os filtros selecionados" / "Tente alterar o período…".
- [ ] **VENHIS-09** Card da venda:
  - Data: "Hoje, HH:MM" ou "dd/mm/aaaa às HH:MM".
  - Badge da forma de pagamento em maiúsculas e badge "Taxa: R$ x".
  - "• origemNome".
  - Total sem regra riscado, se houver, e o total em destaque.
  - Itens "Nx nome" com chips de categoria (azul) e coleção (roxo), subtotal riscado e subtotal.
  - Linha "Desconto − R$". Linha "Taxa (FORMA) − R$", que não é abatida do total exibido.
  - Não mostra observações, comissão, vendedor, depósito, líquido nem logs.
  - **Mudou na F7-T06 e na F7-T10 (R-0146, R-0151):** as categorias, as coleções e os preços são os gravados na venda; "DÉBITO" e "CRÉDITO" com acento.
- [ ] **VENHIS-10** O preço "sem regra" é o `precoOriginal`. Se não houver, usa o `prod.preco` atual; senão, o `precoUnitario`. Compara com o preço praticado quando a origem do preço é `REGRA_ORIGEM*` ou quando a regra atual tem configuração para o produto, coleção ou categoria. **Mudou na F7-T06 (R-0146; M11 corrigido):** é sempre o preço de tabela gravado na venda, sem consultar o produto nem a regra atuais, e só aparece riscado quando a regra cobrou menos que a tabela.

**Ações**
- [ ] **VENHIS-11** "Editar" abre o EditSaleModal.
- [ ] **VENHIS-12** "Cancelar":
  - Pede confirmação: "Cancelar Venda", "…venda de R$ X? O estoque de N unidade(s)… será estornado", com os botões "Sim, cancelar e estornar" / "Não, manter venda".
  - Faz soft delete (`excluido` e `cancelada`), registra log CANCELAMENTO e devolve o estoque ao depósito da venda.
  - Toasts de sucesso e de erro.
  - **Mudou na F1-T06 (R-0036, M1):** o cancelamento roda numa transação que relê a venda e os produtos; se a venda já foi cancelada (clique duplo ou outro aparelho), nada é gravado, o estoque não é estornado de novo e aparece o erro "Esta venda já foi cancelada…". O botão "Cancelar" daquela venda fica travado enquanto o cancelamento roda. Antes, dois cancelamentos estornavam o estoque duas vezes.
  - **Mudou na F7-T05 (R-0145):** a venda passa a `status` `cancelada`, sem ser excluída, e o estorno vai para o depósito que a venda tem agora (o novo, se a edição o mudou).
- [ ] **VENHIS-13** Moeda formatada sem separador de milhar. O estado da tela se perde ao trocar de aba. **Mudou na F4-T02.b (R-0079, M7):** o estado da tela fica ao trocar de seção.

### 9.6 Vendas: edição (EditSaleModal)

**Carga**
- [ ] **VENEDI-01** Carrega a origem (`eventoId`), a forma de pagamento (padrão pix), as observações, o desconto e os itens normalizados (`precoUnitario` cai para `subtotal/qtd`; `origemPreco` cai para `TABELA_PADRAO`).

**Campos**
- [ ] **VENEDI-02** Select de origem com as ativas em A-Z (sem opção vazia). **Mudou na F7-T04 (R-0147; S-03):** trocar a origem não muda os preços dos itens; o botão "Reaplicar preços da nova origem", que aparece na troca, os recalcula.
- [ ] **VENEDI-03** 4 botões de forma de pagamento.
- [ ] **VENEDI-04** Observações, salvas com `trim()`.
- [ ] **VENEDI-05** Itens: −/qtd/+ (o − fica desabilitado com quantidade ≤ 1; valor inválido vira 1). Preço unitário com passo de 0,01; editar marca `EDICAO_MANUAL`. Botão "Remover (estornará o estoque)". Lista vazia mostra um aviso. **Mudou na F7-T04 (R-0147):** o preço editado fica com a origem `MANUAL`. **Mudou na F15-T05.b (R-0263; AF-61):** a quantidade é sempre um inteiro; a parte decimal digitada é cortada.
- [ ] **VENEDI-06** Adicionar produto:
  - Busca por nome com `autoFocus`, até 15 resultados (A-Z quando a busca está vazia).
  - Mostra o estoque legado e o preço de tabela. Inclui inativos. **[BUG M19]**
  - Se o produto já está na venda, incrementa a quantidade.
  - **Mudou na F14-T05 (R-0240, AF-51):** o produto escolhido entra depois de lida a versão dele na data da venda, e "Salvar Alterações" fica desligado até lá (antes, salvar logo depois de escolher gravava a venda sem o produto). Sem rede e com a versão fora do cache, o produto não entra, e aparece "Não foi possível adicionar o produto:" com o motivo (antes, a falha não aparecia).
  - **Mudou na F7-T04 (R-0147; M19 corrigido):** o produto entra pelo preço da regra da origem na data da venda, e não mais sempre pelo de tabela; o inativo aparece com o selo "Inativo"; e o estoque mostrado é a soma dos depósitos.
- [ ] **VENEDI-07** Desconto em R$ com botão "Zerar". Não existe desconto em %. **Mudou na F7-T04 e na F7-T10 (R-0147, R-0151):** o campo é o desconto manual, limitado ao subtotal com um aviso. Os descontos automáticos da venda aparecem abaixo dele, cada um com o seu interruptor.

**Totais e prévia**
- [ ] **VENEDI-08** Subtotal; "Valor Final" = `max(0, subtotal − desconto)`; "Lucro Bruto Estimado" = total − custo (sem taxa). **Mudou na F7-T04 (R-0147; D-29, D-30):** o lucro desconta a taxa e a comissão, e só aparece para quem tem a permissão `custo.ver`. Salvar uma venda de R$ 0,00 pede confirmação (F7-T10, R-0151).
- [ ] **VENEDI-09** Prévia de estoque por produto: "N un. ➔ M un.", "+X estornará" ou "−X baixará". **Mudou na F11-T04 (R-0189; AF-05 corrigido):** a prévia usa a conta da gravação: o que a venda baixou de fato contra o que as linhas editadas vão baixar. Se a origem nova usa outro depósito, cada linha diz de qual depósito é.

**Validações**
- [ ] **VENEDI-10** Sem itens: "A venda precisa conter pelo menos 1 item…".
- [ ] **VENEDI-11** Sem origem: "Por favor, selecione uma origem/feira para a venda."

**Salvar**
- [ ] **VENEDI-12** Payload: origem e nome atuais. **Mudou na F14-T05 (R-0240):** "Reaplicar preços da nova origem" fica desligado enquanto a regra da origem escolhida é lida (antes, reaplicar nesse intervalo usava a regra da origem anterior). `taxaPagamento` e `taxaPagamentoConfig` copiadas da venda original. `valorLiquido` recalculado com a taxa antiga. `auditoriaDesconto` mesclada com `MANUAL`/`NENHUM` se o desconto mudou. Arredondamento com `Math.round×100`. **Mudou na F7-T04 (R-0147; A9 corrigido, D-14, D-15, S-04):** a taxa e os descontos são recalculados pela configuração que valia na data da venda, e a comissão, pela regra da origem escolhida nessa data. Uma venda anterior à v2 mantém os descontos gravados.
- [ ] **VENEDI-13** O service:
  - registra um diff no log;
  - calcula o delta de estoque por produto (original − novo) sobre o **depósito original**;
  - ignora produto inexistente;
  - faz tudo em batch.
  - **Mudou na F3-T04 (R-0067, M2):** tudo roda numa transação que relê a venda gravada (não a cópia aberta na tela) e recusa a venda cancelada, com o erro "Esta venda foi cancelada (em outro aparelho ou por outra pessoa) e não pode mais ser editada." Os itens no histórico saem como "2x Brinco (R$ 12,50)" (antes, "(R$12.50)"). Como o cancelamento, a edição precisa de rede: sem rede, aparece "Falha de conexão. Verifique sua internet." (antes, a tela ficava em "Salvando..." até a rede voltar).
  - **Mudou na F7-T04 (R-0147):** a edição leva a versão que a tela abriu, e a de uma venda que outro aparelho mudou é recusada. Se a origem nova usa outro depósito, o estoque volta ao antigo e sai do novo.
- [ ] **VENEDI-14** Toasts "Venda atualizada com sucesso! O estoque foi recalculado." e de erro. Botão "Salvando..." durante o envio. Não fecha com ESC nem com clique no fundo. A venda só é salva pelo botão "Salvar Alterações": Enter num campo não salva. **Mudou na F1-T04 (R-0035, A8):** antes, o modal era um `<form onSubmit>`, e Enter em qualquer campo (por exemplo, na busca de produto) salvava a venda e mexia no estoque.

### 9.7 Origens (EventosModal)

- [ ] **ORIG-01** **Criar:** nome obrigatório ("Ex: Shinobi Spirit"). Select "Depósito de estoque" (só aparece se houver depósitos), com "Depósito Padrão" (null) e "(Padrão)". A origem criada é **selecionada automaticamente**. Toast, limpa o formulário e mantém o modal aberto. **Mudou na F7-T10 (R-0151):** um nome já usado mostra o aviso "Já existe…", sem impedir de salvar.
- [ ] **ORIG-02** **Lista:** A-Z, com máximo de 280 px. Vazia: "Nenhuma origem criada ainda." Clicar seleciona e **fecha** o modal. A selecionada tem ✓ e destaque.
- [ ] **ORIG-03** **Depósito por linha:** select que grava na hora (`setEventDeposit`). Valor `null` significa o padrão no momento da venda.
- [ ] **ORIG-04** **Renomear:** inline com ✓ e X. Nome vazio é ignorado.
- [ ] **ORIG-05** **Excluir:** confirmação "Excluir Origem" e soft delete. Se era a origem atual, seleciona a primeira restante ou `''`. Não altera vendas nem regras.
- [ ] **ORIG-06** Os campos digitados persistem entre fechar e abrir o modal (ele está sempre montado). **Mudou na F5-T07 (R-0107):** o modal só é montado aberto, e o rascunho fica na sessão, com o mesmo efeito.

### 9.8 Produtos: catálogo

**Tela**
- [ ] **PROD-01** Título "Catálogo & Categorias". Largura máxima de 1050.
- [ ] **PROD-02** 4 abas: "Produtos (N)", "Estoque", "Categorias (N)" e "Coleções (N)". As contagens incluem inativos. **Mudou na F4-T02.c (R-0080):** a aba fica na URL (`produtos/lista`, `produtos/estoque`, `produtos/categorias` e `produtos/colecoes`); veja SHELL-10.
- [ ] **PROD-03** Botão "Novo Produto" só na aba Produtos.

**Lista**
- [ ] **PROD-04** Ordem A-Z pt-BR. Busca por nome com X.
- [ ] **PROD-05** Filtros múltiplos de categoria e coleção, com "Sem categoria" e "Sem coleção" (F7-T09: casam também com ids órfãos, mesma semântica do agrupamento).
- [ ] **PROD-06** "Mostrando X de Y". "Limpar filtros" não limpa o agrupamento.
- [ ] **PROD-07** "Organizar: Por Categoria | Por Coleção" em 2 níveis.
  - Grupos "Sem Categoria" e "Geral / Sem Coleção" ficam por último e incluem ids órfãos.
  - Grupos vazios são omitidos. Grade `minmax(280px)`.

**Card**
- [ ] **PROD-08** Badges de categoria, coleção e Ativo/Inativo.
- [ ] **PROD-09** "Lucro: X%" = `(preço − custo)/preço`, só quando os dois são maiores que 0.
- [ ] **PROD-10** Miniatura de 44 px com lightbox.
- [ ] **PROD-11** "Estoque: N un" vem do **legado** (vermelho se < 0, âmbar se = 0). Borda vermelha se negativo. Tracejado com opacidade 0,8 se inativo. **Mudou na F15-T03.d (AF-58, R-0260):** o inativo fica tracejado e com a foto esmaecida; os textos não esmaecem mais. **Mudou na F6-T02.f (R-0137, A2):** a quantidade é a soma dos depósitos (`Estoques`), e não mais o campo legado.
- [ ] **PROD-12** Mostra preço de venda e custo.
- [ ] **PROD-13** Switch ativo/inativo sem confirmação, com toast "(não aparecerá no PDV)".
- [ ] **PROD-14** Editar. Excluir com confirmação "Excluir Produto" e soft delete. Não há interface de restauração. **Mudou na F11-T07.c (R-0196; AF-10):** salvar o formulário de um produto que outro aparelho mudou depois de aberto é recusado, com o aviso de conflito.

**Modal de produto**
- [ ] **PROD-15** **Novo:** começa sem categoria e sem coleção, ativo, estoque 0. **[M13 corrigido — F7-T09]**
- [ ] **PROD-16** **Editar:** preço e custo formatados. Categoria e coleção do produto, ou a primeira se não houver. Estoque legado. **Mudou na F7-T08 e na F7-T09 (R-0149, R-0150):** sem categoria ou coleção, o campo fica em "Selecione…", e não na primeira. O estoque não é mais um campo do formulário (PROD-18).
- [ ] **PROD-17** **Foto:**
  - Conversão para WebP com 600 px e qualidade 0,82; aparece "Carregando foto..." durante a conversão. Toast "Foto anexada".
  - Permite selecionar o mesmo arquivo de novo.
  - Miniatura de 64 px com lightbox e tamanho em KB/MB (só para foto nova). Botões "Trocar Foto" e "Remover".
  - **A foto é gravada como dataURL em `fotoUrl`.**
  - **Mudou na F6-T02.f e na F9-T06 (R-0137, R-0171; D-21):** a foto (até 300 KB) fica em `FotosProdutos`, e o produto guarda uma miniatura de até 96 px. Num navegador que não gera WebP, a foto vai em JPEG.
- [ ] **PROD-18** Campos:
  - Nome (obrigatório).
  - Categoria e coleção ("Selecione…" permite não vincular).
  - Preço (obrigatório) e custo, com máscara de centavos.
  - "Estoque Atual": `type=number`, sufixo "un", vermelho se negativo. Aceita negativo e decimal.
  - Switch de status.
  - **Mudou na F7-T08 (R-0149; A4 corrigido):** "Estoque Atual" não é mais um campo do formulário. O produto novo começa com 0; na edição, "Definir estoque" escolhe o depósito e grava na hora, só com números inteiros. **Mudou na F15-T05.b (R-0263; AF-61):** o campo vazio é recusado com aviso; antes, valia 0.
- [ ] **PROD-19** Validação: "Informe o nome do produto e um preço de venda válido!". O custo não é validado.
- [ ] **PROD-20** Botão "Salvando..." / "Atualizar Produto" / "Cadastrar Produto". Enter submete. Fecha só se der certo. Payload com `previousProduct` para o diff do log.

### 9.9 Produtos: estoque e reposição

**Seleção de depósito**
- [ ] **EST-01** Select "📦 Todos os depósitos" / "🏢 nome ★", salvo em `localStorage.crodiloja_selected_deposit` (padrão `all`). Escolher "all" cancela a edição inline. **Mudou na F4-T01.b (R-0076, M15):** salvo na chave da sessão (`estoque:{uid}:{empresa}:{loja}:depositoSelecionado`), com a chave antiga passada uma vez; um depósito salvo que não existe mais volta a `all` (antes, os ajustes iam para uma chave fantasma). **Mudou na F13-T03 (R-0215, D-97):** "Todos os depósitos" fica guardado como nenhuma escolha, e não mais como `all`.
- [ ] **EST-02** "Gerenciar Depósitos (N)" abre o DepositosModal.

**KPIs e filtros**
- [ ] **EST-03** KPIs (só produtos ativos, no depósito selecionado):
  - Total em estoque (soma negativos).
  - Valor em estoque = Σ(est > 0 ? est × preço de venda), com milhar.
  - Estoque negativo (card vermelho se maior que 0).
  - Produtos zerados.
- [ ] **EST-04** Busca. Filtros rápidos:
  - Todos, Ativos, Inativos, Com estoque, Zerados, Negativos.
  - Contagens: as de status contam todos os produtos; as de nível contam só os ativos.
  - Status só filtra com exatamente 1 marcado. Nível com 1 ou 2 marcados (OU). Status e nível combinam com E.
- [ ] **EST-05** Filtros de categoria e coleção, "Mostrando X de Y", "Limpar filtros" e "Organizar". **Mudou na F7-T09 (R-0150):** "Sem categoria" e "Sem coleção" incluem as que foram excluídas.
- [ ] **EST-06** Estados vazios. No segundo ("Nenhum produto encontrado com os filtros selecionados"), "Limpar filtros" limpa a busca, os filtros rápidos e os filtros de categoria e de coleção. **Mudou na F1-T05 (R-0037, M9):** antes, o botão chamava funções que não existem e lançava `ReferenceError`.

**Linha do produto**
- [ ] **EST-07** Badges; preço • custo (custo só se maior que 0); "ESTOQUE ATUAL" com cores; "no {depósito}" ou "(total somado)". **Mudou na F7-T07 (R-0148):** cada linha tem "Histórico de movimentos", com os 50 últimos do produto. Com dois ou mais depósitos, a aba tem "Transferir", que passa unidades de um depósito a outro (A1). **Mudou na F15-T05.e (R-0266; AF-71):** o histórico traz só os movimentos dos depósitos da loja, e não os da empresa toda.
- [ ] **EST-08** Os ajustes só aparecem com um depósito específico selecionado:
  - −1/+1 via `adjustProductStock` (só mostra toast de erro).
  - "Definir X" com input `autoFocus`: Enter salva, ESC cancela. Inteiro, aceita negativo. Toast "Estoque atualizado com sucesso!".

**Reposição em lote**
- [ ] **EST-09** Abertura: zera o mapa e os filtros. O destino é o depósito selecionado, senão o padrão, senão o primeiro.
- [ ] **EST-10** "Depósito de Destino:" (se houver depósitos). Busca, filtros e "Organizar". Lista com máximo de 48vh.
- [ ] **EST-11** Linha: "Atual: N un" e "➔ Novo: N un (+q)". Botões +1, +5 e +10. Input com mínimo 0; valor ≤ 0 remove a linha.
- [ ] **EST-12** Rodapé: "N produto(s) no lote", "Total a repor: +N unidades", "Limpar" e "Confirmar Reposição (+N un)" / "Gravando no Firebase...".
- [ ] **EST-13** Confirmação não-danger, depois `replenishStockBatch` (writeBatch) e toast. O X descarta sem confirmar. **Mudou na F3-T04 (R-0068):** acima de 400 itens, a reposição vai em vários lotes, e o toast só aparece depois de todos confirmados (antes, um lote único, que falhava inteiro acima de 500 itens). **Mudou na F6 (R-0137):** os lotes são de até 10 produtos, o que cabe na conferência de estoque das regras.

### 9.10 Produtos: categorias, coleções e depósitos

**Categorias e coleções** (espelhadas; coleção usa cor accent e ícone Layers)
- [ ] **TAXDEP-01** Criar: obrigatório, toast `"X" criada!`. Aceita duplicados. **Mudou na F7-T10 (R-0151):** o nome repetido continua aceito, com o aviso "Já existe…".
- [ ] **TAXDEP-02** Busca (só se houver itens). Lista A-Z com "(N produtos)", contando inativos.
- [ ] **TAXDEP-03** Renomear inline com ✓ e ✕. Toast "Categoria atualizada!". **Mudou na F7-T10 (R-0151):** o nome repetido mostra o aviso "Já existe…", sem impedir de salvar.
- [ ] **TAXDEP-04** Excluir: confirmação; se houver produtos vinculados, mostra "ATENÇÃO: Existem N produto(s)…". Soft delete; o produto mantém o id órfão.

**DepositosModal** (z-index 65; o estado persiste entre aberturas). **Mudou na F5-T05 (R-0114):** a janela é montada ao abrir, e o que foi digitado sem salvar não volta na próxima abertura.
- [ ] **TAXDEP-05** Criar: nome obrigatório ("Informe o nome do depósito!") e descrição.
  - Checkbox "Definir como Depósito Principal": forçado e desabilitado no primeiro depósito.
  - "Criar Depósito Principal Automático" quando a lista está vazia.
  - **Mudou na F7-T10 (R-0151):** o nome repetido mostra o aviso "Já existe…", sem impedir de salvar.
- [ ] **TAXDEP-06** Vínculo de origens:
  - Uma linha por origem: "Consome de: X" ou "Sem depósito fixo (usa o depósito padrão)".
  - O select grava na hora.
  - Mensagens próprias para quando não há origens ou não há depósitos.
- [ ] **TAXDEP-07** Lista com o padrão primeiro.
  - Badge "★ Depósito Principal". Botão "Tornar Padrão" (N updates). **Mudou na F3-T04 (R-0069):** um lote só, com a mesma entrada de histórico em cada depósito; se um falhar, nenhum muda (antes, podiam ficar dois padrões ou nenhum).
  - Renomear nome e descrição.
  - Excluir: a confirmação lista as origens vinculadas; desvincula as origens e faz soft delete. **Mudou na F11-T07.a (R-0199; D-95, D-96):** a exclusão é retomável, e o último lote desliga as origens, troca o padrão, exclui o depósito e devolve o uso, juntos (uma falha no meio deixa o depósito ativo, e repetir termina). O padrão excluído passa ao destino da transferência ou, sem ela, ao primeiro dos outros depósitos ativos da loja em ordem alfabética (antes ficava vazio); sem nenhum outro, a exclusão é recusada com o aviso "A loja precisa de um depósito".
  - Chips de origens vinculadas.
  - "N unidades em estoque • N produtos" (só positivos, incluindo inativos).
  - **Mudou na F6-T02.f e na F7-T07 (R-0137, R-0148; A3):** "Tornar Padrão" grava um campo só da loja. Excluir um depósito com saldo pede a escolha entre "Transferir unidades e excluir" e "Zerar saldo e excluir".

### 9.11 Regras de preço

**Tela**
- [ ] **REGRA-01** Título "Regras de Preço".
- [ ] **REGRA-02** Abas "Preços por Origem (N)", "Promoções e Combos (N)" e "Formas de Pagamento". Abre em Origens. **Mudou na F4-T02.c (R-0080):** a aba fica na URL (`precos/origens`, `precos/promocoes` e `precos/pagamentos`; sem a sub-rota, abre em Origens); veja SHELL-10.
- [ ] **REGRA-03** O botão do cabeçalho muda conforme a aba. "Nova Regra por Origem" fica desabilitado quando todas as origens já têm regra.

**Aba Origens**
- [ ] **REGRA-04** KPIs: regras configuradas (N ativas), origens vinculadas (configuradas/total), categorias personalizadas e produtos individuais.
- [ ] **REGRA-05** Ordem: ativas primeiro, depois por nome da origem. Estado vazio com o botão "Criar Regra de Origem".
- [ ] **REGRA-06** Criar sem origens: warning e abre o EventosModal. Com todas as origens configuradas: info.
- [ ] **REGRA-07** Card:
  - Badge "Origem Ativa no PDV" (borda de 2 px) e badge "Ativa"/"Pausada" (opacidade 0,72 quando pausada). **Mudou na F15-T03.d (AF-58, R-0260):** a pausada fica com a borda tracejada, sem esmaecer os textos; o mesmo vale para a promoção pausada.
  - Botão Pausar/Ativar com toast.
  - Editar. "PDV" define a origem e navega até o PDV.
  - Excluir: confirmação "Excluir Regra de Preço" e soft delete.
- [ ] **REGRA-08** Resumo no card:
  - Comissão (verde) e "Desconto PDV" (amarelo).
  - Chips de categorias e coleções (todos), produtos (8 primeiros + "+N outros") com o valor em R$.

**RegraPrecoModal**
- [ ] **REGRA-09** Título "Editar…" ou "Nova Regra de Preço por Origem".
- [ ] **REGRA-10** 4 abas: "1. Origem & Comissões", "2. Preço por Categoria", "3. Preço por Coleção" e "4. Produtos Específicos". Cada aba mostra um badge com a quantidade.
- [ ] **REGRA-11** Origem:
  - Na criação, pré-seleciona a primeira origem sem regra e lista só as que não têm. Sem disponíveis, mostra aviso e desabilita o salvar.
  - Na edição, o select fica desabilitado.
- [ ] **REGRA-12** Comissão padrão e desconto padrão: checkbox, alternância %/R$ (limpa o valor) e valor.
- [ ] **REGRA-13** Preço por categoria e por coleção:
  - Grade A-Z com "N produto(s)", input de moeda e destaque quando maior que 0.
  - Botão X "Remover preço…". Estado vazio.
- [ ] **REGRA-14** Produtos específicos:
  - Busca, filtros de categoria e coleção, "Apenas personalizados (N)". Oculta inativos.
  - Linha: "ORIGINAL R$", input "Preço na origem", badge de diferença (+R$, −R$ ou "Igual") e X. Altura máxima de 360 px.
- [ ] **REGRA-15** Rodapé com badges de resumo ou "Nenhuma alteração definida ainda".
- [ ] **REGRA-16** Validações: origem obrigatória; comissão e desconto ativos exigem valor maior que 0 (ao falhar, volta para a aba Geral). **Mudou na F7-T10 (R-0151):** a comissão e o desconto em % não passam de 100.
- [ ] **REGRA-17** Salva só valores maiores que 0. `nomeRegra` é automático ("Regra - X"). Na edição, preserva `ativo`. Toasts.

**Aba Promoções**
- [ ] **REGRA-18** KPIs: cadastradas (N ativas), por categoria, por coleção e por produto.
- [ ] **REGRA-19** Ordem: ativas primeiro, depois por nome.
- [ ] **REGRA-20** Estado vazio com o botão "Criar Promoção". **Mudou na F1-T02 (R-0031, D-32):** o botão "Carregar Promoções Padrões" saiu do estado vazio e do cabeçalho da aba.
- [ ] **REGRA-21** Card:
  - Nome e status. Alvo ("Todo o Carrinho" ou "TIPO (n)"). "Todas as origens" ou "N origem(ns)".
  - Condição: "A cada X itens" ou "A partir de X itens". Desconto em % ou R$.
  - Itens: 4 primeiros + "+N outros".
  - Pausar/Ativar com toast ("desativada"/"ativada"). Editar. Excluir com confirmação.
  - **Mudou na F2-T10d (R-0055, F2-T04):** alvo, condição e desconto vêm de `descreverPromocao`, da promoção normalizada como o motor a aplica. Com os campos completos, o texto é o mesmo; com campos ausentes, o card segue o motor: modo ausente mostra "A cada X itens" (antes, "A partir de"), quantidade ausente mostra 1 (antes, "undefined") e alvo ausente mostra "CATEGORIA (n)" (antes, a tela quebrava).
  - **Mudou na F7-T10 (R-0151):** o tipo aparece como "COLEÇÃO", com cedilha e til.
  - **Mudou na F15-T05.g (AF-76, D-107, R-0268):** uma promoção de um tipo que esta versão não conhece mostra "tipo que esta versão do app não conhece (não é aplicada)" na condição e não dá desconto; antes, era calculada como "a cada X itens".
- [ ] **REGRA-22** Sem seed de promoções: abrir Regras de Preço sem nenhuma promoção não grava nada. As promoções já gravadas, como os 3 combos, continuam valendo (D-37). **Mudou na F1-T02 (R-0031, D-32, A7):** antes, a tela criava sozinha 3 combos (3 Cartelas de Adesivos, 3 Bottons Grandes e 5 Bottons Pequenos; lote, R$5, todas as origens), com as categorias achadas por heurísticas de nome, sempre que não havia promoções e havia categorias.

**PromocaoModal**
- [ ] **REGRA-23** Valores iniciais: categoria, quantidade 3, lote, R$5, todas as origens, ativa.
- [ ] **REGRA-24** 4 tipos de alvo. Trocar o tipo limpa os alvos.
- [ ] **REGRA-25** Seletor de alvos: "Selecionados: N", "Marcar todos" (só os filtrados, substitui a seleção), "Limpar", busca e checkboxes (altura máxima de 160 px).
- [ ] **REGRA-26** Quantidade (mínimo 1). Regra "A cada N" ou "A partir de N". Desconto em R$ ou %.
- [ ] **REGRA-27** Origens: "Todas as origens" ou uma lista de checkboxes. Checkbox "Promoção ativa".
- [ ] **REGRA-28** Validações: nome; quantidade ≥ 1; valor > 0; % ≤ 100; pelo menos 1 alvo (exceto tipo geral); pelo menos 1 origem.
- [ ] **REGRA-29** Payload: `alvoIds:[]` quando o tipo é geral; `origemIds:['todas']` quando vale para todas. Toasts. **Mudou na F6 e na F13-T04 (R-0137, R-0216):** as origens ficam em `escopo.origemIds`, e "todas" é `null`, sem o `['todas']`. **Mudou na F15-T05.g (AF-76, R-0268):** a edição mantém o tipo que esta versão não conhece; antes, gravava "lote" no lugar.

**Formas de pagamento**
- [ ] **REGRA-30** 4 cards: Pix, Dinheiro, Cartão de Débito e Cartão de Crédito. A borda fica colorida quando há taxa ou desconto ativo.
- [ ] **REGRA-31** Seções "TAXA (CUSTO)" e "DESCONTO (PROMOÇÃO)": ativa/inativa, %/R$ e valor (≥ 0; vírgula vira ponto). **Mudou na F7-T10 (R-0151):** a taxa e o desconto em % não passam de 100.
- [ ] **REGRA-32** Na leitura, converte o formato antigo para o novo. **Mudou na F6 e na F13-T04 (R-0137, R-0216):** a conversão do formato antigo só existe nas migrações; a tela lê o formato v2 (`metodos`, em centavos e pontos-base).
- [ ] **REGRA-33** "Salvar Configurações" grava o documento inteiro, com toasts.

### 9.12 Camada de dados (comportamentos a preservar)

- [ ] **DADOS-01** Soft delete em todas as entidades. Leituras filtram `excluido`. A função `restoreDeletedDocument` existe, mas nenhuma tela a usa. **Mudou na F6 e na F11-T01 (R-0137, R-0185; D-87):** a função citada saiu. Recriar a regra de uma origem e reanexar uma foto restauram o documento excluído, e a restauração conta de novo no limite do plano.
- [ ] **DADOS-02** `historicoLogs` em toda escrita. Ações: CRIACAO, EDICAO, CANCELAMENTO, ESTORNO_VENDA, MUDANCA_PRECO_PRODUTO, RESTAURACAO etc. O texto dos detalhes inclui um diff do que mudou. **Mudou na F6-T02.f (R-0137):** o histórico saiu dos documentos: cada escrita grava uma entrada em `Auditoria`, com o que mudou, e as entidades versionadas guardam cada versão em `Versoes`.
- [ ] **DADOS-03** `criadoPor` e `atualizadoPor` são preenchidos com o e-mail do usuário autenticado, sobrescrevendo o que vier da interface. **Mudou na F6-T02.f (R-0137):** são `criadoPorUid` e `atualizadoPorUid`, com o UID da conta, conferidos pelas regras.
- [ ] **DADOS-04** Os listeners normalizam o schema legado:
  - `Nome`/`nome`;
  - `colecao`/`Colecao`/`colecaoRef`, como referência ou string;
  - fallbacks de foto;
  - ordenação pt-BR com o depósito padrão primeiro.
  - **Mudou na F6, na F13-T07 e na F14-T01 (R-0137, R-0219, R-0224):** o formato antigo só existe nas migrações. O app lê o v2 e confere cada documento pelo esquema da coleção.
- [ ] **DADOS-05** Promoções vêm ordenadas com as ativas primeiro e depois por nome.
- [ ] **DADOS-06** Vendas são lidas com `orderBy criadoEm desc`. **Mudou na F6 e na F9-T02 (R-0137, R-0167):** a ordem é por `registradaEm desc`, em páginas.
- [ ] **DADOS-07** Formas de pagamento: `setDoc` com `merge:true` em `Configuracoes/formasPagamento`. **Mudou na F6-T02.f (R-0137):** o documento é o da loja (`Lojas/{loja}/Configuracoes/formasPagamento`) e tem versões.
- [ ] **DADOS-08** `replenishStockBatch`, `createSale` e `updateSale` gravam em batch. `deleteSale` grava numa transação desde a F1-T06 (R-0036, M1). **Mudou na F3-T04 e na F6 (R-0067, R-0068, R-0137):** a venda nova e a reposição gravam em lote; a edição e o cancelamento, numa transação. O estoque, a auditoria, os resumos e o uso vão juntos.
- [ ] **DADOS-09** Erro num listener (por exemplo, `permission-denied` de uma conta fora das regras): aparece um aviso fixo, "Falha ao sincronizar os dados (<coleção>: <código>)…", que só fecha pelo X; um por código de erro na sessão. Os dados já carregados continuam na tela, sem virar lista vazia. Se a leitura ordenada de Vendas falha, a leitura de reserva (sem ordenação) é cancelada no logout junto com a principal. **Item novo da F1-T08 (R-0033, M8):** antes, o erro virava lista vazia em silêncio e a reserva de Vendas nunca era cancelada. **Mudou na F4-T06.a (R-0097):** a conta sem participação para no "Sem acesso" (SHELL-30) e não chega aos listeners; o aviso continua para o erro de listener de quem entra.

---

## 10. Adendo: inspeção da produção (2026-12-07, somente leitura)

Esta inspeção (registro R-0002) foi feita pelas APIs do Firebase, autenticada com a conta dona do projeto. **Nenhuma escrita foi feita.** O retrato completo (backup) está fora do repositório, em `C:\Users\erick\crodiloja-backups\2026-12-07-pre-deploy\`.

### 10.1 Infraestrutura

| Item | Estado encontrado |
|---|---|
| Hosting (antes do R-0003) | Release de 2026-10-30 19:13Z (`index-BGhwfczB.js`). **Não** tinha as funcionalidades não commitadas: 0 ocorrências de "Promoções e Combos", "historicoLogs" e "excluido" no JS publicado |
| Hosting (depois do R-0003) | Versão `b9c40f53eca8a369`, commit `e08771e`, release de 2026-12-07 18:02Z. A versão anterior, para rollback, é `39964d4e00eab0fe` |
| Cache do `index.html` | `max-age=3600`. Um tablet pode ficar até 1 h com a versão antiga se não for recarregado |
| Firestore | `southamerica-east1`, edição Standard. **PITR desativado**, **proteção contra exclusão desativada**, 0 índices compostos |
| Regras ativas (desde 2026-10-09) | `match /{document=**} { allow read, write: if request.auth != null; }` |
| Auth | Só e-mail/senha. **Cadastro público habilitado** (`disabledUserSignup` não definido). 4 contas, nenhuma com custom claims |
| Storage | API nunca ativada e sem bucket. No plano Spark, bucket novo exige Blaze |
| Plano | Spark (gratuito) |

### 10.2 Incidente de segurança (CRÍTICO)

Existe uma **conta desconhecida**, `firewreck…@gmail.com`, criada em **2026-11-22 19:07Z**. O último login registrado é no mesmo instante.

O cadastro público está aberto e as regras liberam tudo para qualquer usuário autenticado. Na prática, **qualquer pessoa que tenha a apiKey pública (presente no JS do site) pode criar uma conta e ler, alterar ou apagar todo o banco**. Não é possível saber se essa conta leu dados: os logs de acesso a dados não estão ativos.

Alterações registradas depois de 22/11:
- 9 produtos alterados em 2026-11-28, entre 22:26Z e 23:39Z (19:26–20:39 BRT).
- O padrão é de ajuste de estoque feito por uma pessoa (um item por vez, valores coerentes).
- A versão antiga grava `atualizadoPor: "vendedor"` fixo (em 180 dos 182 produtos), então **não dá para saber quem alterou**.

Contenção proposta: tarefa F1-T01 do plano, que depende de confirmação.

> **Atualização:** a contenção foi executada em 2026-12-07 às 19:59Z (registro R-0006):
> - regras restritas às 3 contas da equipe, sem exclusão definitiva;
> - conta desconhecida desabilitada;
> - cadastro público desligado;
> - proteção contra exclusão do banco ligada.

#### Investigação complementar (registro R-0004, somente leitura)

**Quando cada conta gerou seu último token**

A API de contas informa o `lastRefreshAt`, isto é, o horário em que cada conta gerou seu último token de acesso. Um token vale 1 hora. Sem um token válido, a conta não acessa o banco.

| Conta (UID / e-mail mascarado) | Criada | Último login | Último token emitido |
|---|---|---|---|
| `BjmRm6…` / `fir…@gmail.com` (desconhecida) | 22/11 19:07Z | 22/11 19:07Z | **22/11 19:07Z** |
| `Lul5uQ…` / `mar…@gmail.com` | 09/10 | 01/11 | **01/12 19:38Z** |
| `fnJCZr…` / `cro…@gmail.com` | 15/10 | 17/10 | 04/11 19:45Z |
| `wItVVP…` / `eri…@gmail.com` | 09/10 | 17/10 | 07/11 01:05Z |

**Conclusões**

1. A conta desconhecida **nunca renovou o token**. Ela só pôde acessar o banco entre 22/11 19:07Z e, no máximo, 20:07Z.
2. No backup não há nenhuma escrita nessa janela (`createTime`, `updateTime`, `criadoEm`, `atualizadoEm` e logs), e o UID dela não aparece em nenhum documento.
   - **Não dá para descartar** que ela tenha **lido** os dados.
   - Também não dá para descartar que tenha feito **exclusões definitivas**, porque um documento apagado não aparece no backup e não há PITR.
3. O nome do e-mail e o padrão de uso sugerem um **varredor automático** de projetos Firebase mal configurados: cadastro e teste de acesso, sem retorno. A apiKey está no JS do site publicado, então qualquer visitante pode obtê-la. A causa raiz é o **cadastro aberto junto com as regras permissivas**.
4. As alterações de 28/11 (22:26Z–23:39Z) **não podem ter vindo da conta desconhecida**. A única conta com token emitido depois de 28/11 é a `mar…@gmail.com`, cuja sessão continuou aberta num aparelho até 01/12. Por eliminação, as alterações saíram dessa sessão. Isso precisa ser confirmado com a equipe.
5. O repositório remoto no GitHub responde a acesso anônimo, então é **provavelmente público**. A configuração do Firebase no código é pública por natureza. Mesmo assim, os documentos de `docs/refatoracao/` trazem dados de negócio e a análise de segurança: **não devem ser enviados com push** enquanto o repositório for público.

### 10.3 Volumes

| Coleção | Docs | Observações |
|---|---:|---|
| Categorias | 15 | Todas com `Nome` **e** `nome` |
| Colecoes | 25 | Idem |
| Eventos | 8 | 3 têm depósito vinculado. Uma delas é "evento teste" |
| Depositos | 3 | "Eventos" (padrão), "Seika", "Testes" |
| Produtos | 182 | Detalhes abaixo |
| Vendas | 118 | 106 em outubro, 12 em novembro. Última venda real em 2026-11-01. Receita das ativas: R$ 3.085,00 |
| RegrasPreco | 2 | "Seika eventos" (31/10) e "evento teste" (05/11, criada pela versão local) |
| Promocoes | 3 | Criadas pelo **seed automático** da versão local em 05/11 13:35Z, todas na mesma fração de segundo |
| Configuracoes | 1 | `formasPagamento` no **formato antigo**. Só o pix está ativo, com 0% (sem efeito) |

**Produtos**
- 152 ativos, 30 inativos e 11 com `ativo: null`.
- 3 têm foto, em base64 WebP, com no máximo 68 KB.
- O documento médio tem 1,7 KB.
- `colecao` é DocumentReference em 170 produtos e null em 12.
- `categoria` é string em todos, sem órfãos.

**Estoque** (confirma os bugs A1 e A2)
- 66 dos 182 produtos têm mapa por depósito.
- **Nenhum** tem o mapa completo (com os 3 depósitos).
- **19 divergem** entre o total legado e a soma do mapa.
  - Exemplo: "Chaveiro Sweet Puppies Matcha" tem legado 7 e mapa {Seika 1, Eventos 7}, que soma 8.
  - Exemplo: "Bottons lol" tem legado 14 e mapa {Seika 2}.
- Nenhum estoque legado é negativo.

**Vendas**
- Por origem: Shinobi Spirit 97, Seika eventos 19, evento teste 2.
- 97 vendas não têm `depositoId` porque são anteriores ao modelo de depósitos.
- 2 vendas de teste (evento teste, R$ 20 cada) foram canceladas pela versão local com soft delete. **A versão antiga continuava exibindo essas vendas e somando-as nas métricas**, porque não conhece o campo `excluido`. Com o deploy do R-0003 elas deixaram de aparecer.

**Leituras por abertura do app hoje:** cerca de 357 documentos, porque tudo é carregado, inclusive todas as vendas.

**Dados de teste em produção:** a origem "evento teste", o depósito "Testes", a regra "evento teste" e as 2 vendas de teste.

**Efeito do deploy (R-0003)**
- As 3 promoções ("Combo 3 Bottons Grandes", "Combo 5 Bottons Pequenos" e "Combo 3 Cartelas de Adesivos") **passaram a ser aplicadas automaticamente no PDV**. Todas valem para todas as origens, dão R$ 5 por lote e estão ativas.
- Para desativar uma delas, use "Pausar". **Não exclua as três**: o seed automático (A7) recria as promoções até que o hotfix F1-T02 seja publicado.
