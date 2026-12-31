# Modelo de dados v2 (final)

Este documento é o modelo de dados v2 do Crodiloja, coleção por coleção, como os esquemas o validam. Ele consolida o plano (§5.1 a §5.5) com as decisões tomadas ao escrever os esquemas (F6-T01). Quem grava ou lê um documento v2 segue esta página; o plano continua valendo para o porquê.

- **Fonte da verdade executável:** os esquemas Zod (`zod/mini`).
  - Os da plataforma ficam em `src/plataforma/infra/esquemas/`. Os de cada módulo ficam em `src/modulos/<modulo>/infra/esquemas.ts` (F6-T01.b).
  - Cada dono publica um **manifesto de esquemas** (chave da coleção → `{ esquema, esquemaDaVersao? }`). Ele fica no `modulo.esquemas.ts` do dono e é montado por `criarManifestoDeEsquemas` a partir das próprias declarações; só scripts e testes o importam (regra do dependency-cruiser). A plataforma publica o `ESQUEMAS_DA_PLATAFORMA`.
  - As declarações das coleções (escopo, dono, reservada) ficam em `src/plataforma/modulo.dados.ts` e nos `colecoes.ts` dos módulos.
  - `conferirEsquemas` confere as duas listas: toda coleção não reservada tem esquema, e toda reservada não tem.
  - O esquema não fica na declaração porque as declarações entram na abertura do app, e cada esquema só deve entrar no bloco de quem o usa (D-79).
- **Quem usa os esquemas:** o mapper de cada repositório, para ler e gravar (F6-T02); o `audit:schema` (F6-T04); e o gerador de regras (F6-T06.b), que os lê por uma descrição neutra.
- **Divergência:** se esta página e um esquema discordarem, o esquema vale, e esta página é corrigida no mesmo commit.

## 1. Convenções

### 1.1 Caminhos e escopos

| Escopo | Caminho | Exemplos |
|---|---|---|
| `global` | `{Colecao}/{id}` | `Sistema`, `Planos`, `Usuarios`, `ErrosApp`, `Migracoes`, `Empresas` |
| `empresa` | `Empresas/{empresaId}/{Colecao}/{id}` | `Lojas`, `Membros`, `Produtos`, `Estoques`, `Auditoria` |
| `loja` | `Empresas/{empresaId}/Lojas/{lojaId}/{Colecao}/{id}` | `Vendas`, `Origens`, `RegrasPreco`, `Resumos` |
| versões | `{caminho da entidade}/Versoes/{versao}` | `Empresas/crodiloja/Produtos/p1/Versoes/2` |

- Só `src/plataforma/tenancy/caminhos.ts` monta caminhos, e só para coleções declaradas (AGENTS.md §2, regra 13).
- `Configuracoes` e `Uso/atual` são declaradas **por documento**: cada documento tem o seu dono e o seu esquema.
- A Crodiloja é a empresa `crodiloja`, com a loja `principal`.

### 1.2 Tipos

| Tipo | Como é gravado | Bloco em `base.ts` |
|---|---|---|
| Id de documento | texto sem `/`, sem `.` ou `..` sozinhos, até 1.500 bytes | `ID`, `UID` |
| Dinheiro | inteiro em centavos, campo com sufixo `Centavos` | `CENTAVOS`, `CENTAVOS_NAO_NEGATIVOS` |
| Percentual | inteiro em pontos-base (1% = 100), sufixo `Bp` | `BP` |
| Quantidade | inteiro na menor unidade do item (D-33) | `INTEIRO`, `NAO_NEGATIVO` |
| Instante | `Timestamp` do Firestore | `INSTANTE` |
| Data de calendário | texto `AAAA-MM-DD` no fuso da loja | `DIA` |
| Mês | texto `AAAA-MM` | `MES` |
| Ajuste configurável | `{ modo: 'percentual', bp }` ou `{ modo: 'valor', centavos }` | `AJUSTE` |
| Enum aberto | texto. A leitura aceita qualquer valor (o desconhecido aparece como "desconhecido"); as regras só aceitam gravar um valor conhecido | `enumAberto([...])`, `valoresConhecidos` |
| Mapa por id | `{ [id]: valor }`, com chaves que são ids de documento | `mapaPorId` |

Todo objeto é **estrito**: um campo que o esquema não conhece é recusado, como o `keys().hasOnly` das regras. Um campo novo entra pelo caminho do §4.8 do plano: opcional no esquema, `schemaVersao` mais alta e regras que aceitam o campo antes do app que o grava.

### 1.3 Os três tipos de documento (D-74)

| Tipo | Coleções | Campos comuns |
|---|---|---|
| **Entidade editável** | produtos, regras, promoções, vendas, configurações, empresas, lojas, membros… | `criadoEm`, `criadoPorUid`, `atualizadoEm`, `atualizadoPorUid`, `versao` (≥ 1, + 1 a cada escrita), `schemaVersao`, `excluido`, `excluidoEm`, `excluidoPorUid` |
| **Registro só de criação** | `MovimentosEstoque`, `Auditoria`, `ErrosApp` | `uid`, `em`, `schemaVersao`. Nunca muda |
| **Contador** | `Estoques`, `Resumos`, `Uso` | `atualizadoEm`, `ultimaOperacao` (a auditoria da operação que o mudou), `schemaVersao`. Só incremento |

- `criadoEm` e `atualizadoEm` vêm do servidor (`serverTimestamp()`), e as regras exigem `== request.time`.
- `registradaEm` e `registradoEm`, nas vendas e nos movimentos, vêm do relógio do aparelho.
- **Decisão da F6-T01.a:** os registros e os contadores também guardam `schemaVersao`. Os três tipos podem evoluir pelo mesmo caminho (D-64), e o `audit:schema` confere todos do mesmo jeito.
- **Entidade versionada** (D-75): a cada escrita, grava também `Versoes/{versao}`, com os mesmos campos da entidade mais `vigenteDesde` (instante). As vendas referenciam essas versões. Uma coleção é versionada quando o manifesto traz o `esquemaDaVersao` dela.

### 1.4 Valores neutros

Documentos novos e migrados têm sempre o mesmo formato. Os campos reservados das expansões (plano §2.6) entram com valor neutro: `null`, `[]`, `{}`, `'pdv'` ou `'simples'`. Um campo que entra depois, por uma `schemaVersao` nova (§1.2), é a exceção: é opcional, e o documento antigo continua sem ele. Hoje são o `estoqueMinimo` (alertas e depósitos), o `semRegraCentavos` (resumos) e o `dia` (auditoria). Os mapas dos resumos também são opcionais (§3.8).

## 2. Coleções da plataforma

Declaradas em `src/plataforma/modulo.dados.ts`. Esquemas em `src/plataforma/infra/esquemas/plataforma.ts`; manifesto (`ESQUEMAS_DA_PLATAFORMA`) em `src/plataforma/modulo.esquemas.ts`. Testes em `plataforma.test.ts`.

### 2.1 Globais

**`Sistema/app`** · entidade editável · só scripts gravam; qualquer conta logada lê (D-44)

| Campo | Tipo | Observação |
|---|---|---|
| `versaoMinimaApp` | texto (≤ 40) ou `null` | `null` = sem mínimo; o VersionGate não bloqueia |
| `manutencao` | `{ ativa: booleano, mensagem: texto (≤ 500) }` | reservado: o app não o lê (D-109) |

**`Planos/{planoId}`** · entidade editável, **versionada** · admin grava; qualquer conta logada lê (D-59)

| Campo | Tipo | Observação |
|---|---|---|
| `nome` | texto (1 a 200) | |
| `publico` | booleano | aparece para contratar |
| `limites` | `{ lojas, produtos, depositos, membros, fotos, vendasMes }`, cada um inteiro ≥ 0 ou `null` | `null` = sem limite. As 6 chaves são obrigatórias |
| `recursos` | `{ [recurso]: booleano }` | recurso que o plano não cita fica desligado |
| `testeDias` | inteiro ≥ 0 | |
| `ordem` | inteiro ≥ 0 | |

O plano da Crodiloja é `Planos/interno`, sem limites (F6-T10.a, M001).

**`Usuarios/{uid}`** · entidade editável · a própria conta grava só esses campos (D-49)

| Campo | Tipo |
|---|---|
| `nome` | texto (≤ 200) |
| `ultimoContexto` | `{ empresaId, lojaId }` ou `null` |
| `preferencias` | `{ [chave]: texto, número, booleano ou null }` |
| `aceites` | lista de `{ documento, versao, em }` |

**`ErrosApp/{uid}-{AAAA-MM-DD}-{hash}`** · registro só de criação · qualquer conta logada cria; o admin lê (D-78)

| Campo | Tipo |
|---|---|
| `empresaId`, `lojaId` | id ou `null` |
| `appVersao` | texto (≤ 80) |
| `rota` | texto (≤ 500) |
| `mensagem` | texto (≤ 2.000) |
| `pilha` | texto (≤ 8.192) |
| `contexto` | `{ [chave]: texto, número, booleano ou null }` |

**`Migracoes/{id}`** · entidade editável · só scripts (plano §6.2)

| Campo | Tipo |
|---|---|
| `migracao` | texto (`M001`…) |
| `empresaId` | id |
| `ambiente` | enum aberto: `emulator`, `hml`, `prod` |
| `executadaEm` | instante |
| `executadaPor` | uid |
| `status` | enum aberto: `simulada`, `aplicada`, `verificada`, `falhou`, `desfeita` |
| `contagens` | `{ [colecao]: inteiro ≥ 0 }` |
| `backup` | texto (caminho) ou `null` |
| `verificacao` | `{ [chave]: valor simples }` ou `null` |

**`Empresas/{empresaId}`** · entidade editável · admin grava; o titular muda só `nome` e `situacaoLojas` (D-56, D-59)

| Campo | Tipo | Observação |
|---|---|---|
| `nome` | texto (1 a 200) | |
| `documento` | texto (≤ 20) ou `null` | CNPJ ou CPF, reservado (E-02) |
| `situacao` | enum aberto: `ativa`, `em_teste`, `suspensa`, `encerrada` | `em_teste` depois do `testeAte`: só um aviso na tela (D-83) |
| `assinatura` | `{ planoId, planoVersao (≥ 1), limites, recursos, testeAte (instante ou null), desde (instante) }` | a cópia do plano que as regras leem |
| `titularUid` | uid | |
| `situacaoLojas` | `{ [lojaId]: 'ativa' ou 'encerrada' }` | cópia da situação das lojas, lida pelas regras sem leitura extra |
| `formatoDosDados` | inteiro ≥ 1 | formato geral da empresa (D-64); o app só abre uma empresa num formato que conhece |

**Decisão da F6-T01.a:** o plano chamava o formato geral da empresa de `schemaVersao`, que também é o metadado do formato do documento. Para nenhum campo ter dois significados (§4.8), o formato geral passa a ser `formatoDosDados`. Os dois começam em 2.

### 2.2 Da empresa

**`Empresas/{e}/Lojas/{lojaId}`** · entidade editável · o titular grava; o gerente da loja muda só `nome` e `marca` (D-53, D-58, D-67)

| Campo | Tipo |
|---|---|
| `nome` | texto (1 a 200) |
| `situacao` | enum aberto: `ativa`, `encerrada` |
| `localizacao` | `{ pais (2 letras), moeda (3 letras), idioma, fusoHorario }`. Na Crodiloja: `BR`, `BRL`, `pt-BR`, `America/Sao_Paulo` |
| `marca` | `{ logo (texto ou null), tema (texto) }` |

**`Empresas/{e}/Membros/{uid}`** · entidade editável · quem administra a equipe (D-57, D-71)

| Campo | Tipo | Observação |
|---|---|---|
| `uid` | uid | igual ao id; base do `collectionGroup` (§5.4 do plano) |
| `nome` | texto (≤ 200) | |
| `papelEmpresa` | enum aberto `titular`, `gerente`, ou `null` | |
| `lojas` | `{ [lojaId]: 'gerente' ou 'vendedor' }` | |
| `permissoes` | `{ empresa: [grupo], lojas: { [lojaId]: [grupo] } }` | resolvidas dos papéis (`resolverPermissoes`), lidas pelas regras |
| `ativo` | booleano | |

**`Empresas/{e}/Convites/{id}`** · entidade editável · quem administra a equipe (F8-T11)

| Campo | Tipo |
|---|---|
| `email` | texto (≤ 320) |
| `papelEmpresa`, `lojas` | como em `Membros` |
| `situacao` | enum aberto: `pendente`, `aceito`, `expirado`, `cancelado` |
| `expiraEm` | instante |

**`Empresas/{e}/Uso/atual`** · contador · incremento no mesmo lote do cadastro (D-59)

| Campo | Tipo |
|---|---|
| `lojas`, `produtos`, `depositos`, `membros`, `fotos` | inteiro ≥ 0 (itens ativos) |

**`Empresas/{e}/Uso/{AAAA-MM}`** · contador · incremento no lote da venda (Q-30: o limite só avisa)

| Campo | Tipo |
|---|---|
| `vendas` | inteiro ≥ 0 |

`Uso` tem dois formatos, um por tipo de documento. Por isso são duas declarações: `empresa/Uso/atual` (por documento) e `empresa/Uso` (os meses).

**`Empresas/{e}/Auditoria/{Entidade}-{id}-{versao}`** · registro só de criação · todos criam, no lote da operação (D-69)

| Campo | Tipo | Observação |
|---|---|---|
| `entidade` | texto (≤ 60) | `Venda`, `Produto`, `Movimento`… |
| `entidadeId` | id | |
| `lojaId` | id ou `null` | `null` para dados da empresa |
| `acao` | texto (≤ 60) | |
| `evento` | texto (≤ 80) ou `null` | tipo do evento de domínio (outbox); quais operações têm: D-108 |
| `versao` | inteiro ≥ 1 ou `null` | `null` só nos logs migrados (`{Entidade}-{id}-legado-{n}`, M013) |
| `appVersao` | texto (≤ 80) ou `null` | |
| `origem` | enum aberto: `app`, `script`, `migracao` | |
| `resumo` | texto (≤ 2.000) | na criação, em vez de copiar o documento |
| `alteracoes` | mapa ou `null` | na edição, só os campos alterados, com antes e depois (≤ 20 KB) |
| `estoqueDelta` | lista de `{ varianteId, depositoId, loteId (ou null), delta (inteiro) }` ou `null` | nas operações que mexem no estoque; até 15 entradas (`TETO_DO_ESTOQUE_DELTA`: as regras conferem cada uma sem laço; 10 na F6-T06.b, 15 desde a F11-T02, R-0198), uma por variante e depósito |
| `dia` | `AAAA-MM-DD`, `null` ou ausente | opcional (F6-T06.b): o dia da venda (`registradaEm`, no fuso da loja) nas auditorias de registro, edição e cancelamento; o resumo do dia e o uso do mês conferem a própria chave contra ele |

Nomes de `{Entidade}` (R-0133), os mesmos no app e nas migrações:

| Coleção | Entidade | `{id}` |
|---|---|---|
| `Empresas`, `Lojas`, `Membros` | `Empresa`, `Loja`, `Membro` | o do documento |
| `Categorias`, `Colecoes`, `Produtos`, `ProdutosCustos`, `FotosProdutos` | `Categoria`, `Colecao`, `Produto`, `ProdutoCusto`, `FotoProduto` | o do documento |
| `Depositos`, `Promocoes`, `Origens`, `RegrasPreco`, `Vendas` | `Deposito`, `Promocao`, `Origem`, `RegraPreco`, `Venda` | o do documento |
| `Lojas/{l}/Configuracoes/estoque` e `/formasPagamento` | `ConfiguracaoEstoque` e `FormasPagamento` | o **id da loja**: a `Auditoria` é da empresa, e duas lojas colidiriam |
| `Empresas/{e}/Configuracoes/alertas` | `ConfiguracoesAlertas` no app (criação da empresa) e `ConfiguracaoDeAlertas` nas migrações, que gravam sem passar pelas regras (elas só aceitam o primeiro). Quem busca a auditoria deste documento procura os dois nomes | o do documento |
| Operação sem entidade editável | `Movimento` (um movimento), `Reposicao` (os movimentos levam `refId` = o id), `Migracao` (`Migracao-{Mnnn}-1`) | o da operação; versão 1 |

**`Empresas/{e}/Configuracoes/alertas`** · entidade editável · gerente da empresa (D-61) · `schemaVersao` 3 (a 2, sem o `estoqueMinimo`, continua aceita; F14-T06)

| Campo | Tipo |
|---|---|
| `validade` | `{ ativo: booleano, diasAntecedencia: inteiro ≥ 0 }`. Desligado até o aviso existir |
| `estoqueMinimo` | `{ ativo: booleano }`, opcional (E-27, F14-T06). Desligado até o aviso existir |

### 2.3 Reservadas

Declaradas, sem esquema. As regras negam tudo até o recurso existir (§2.6 do plano).

| Escopo | Coleção | Expansão |
|---|---|---|
| empresa | `Clientes` | E-01 (com a LGPD, S-02 e E-30) |
| empresa | `Fornecedores` | E-10 |
| empresa | `Lancamentos` | E-15 e E-25 |
| empresa | `Papeis` | E-19 |
| empresa | `Inventarios` | E-29 |
| loja | `Caixas` | E-05 |

## 3. Coleções dos módulos

Cada módulo declara as próprias coleções em `src/modulos/<modulo>/colecoes.ts`, com os esquemas em `infra/esquemas.ts`, o manifesto em `modulo.esquemas.ts` e os testes em `infra/esquemas.test.ts`. O teste `tests/unidade/esquemas.test.ts` confere todos os manifestos contra todas as declarações e mede os maiores documentos (§4).

### 3.1 Catálogo (`catalogo`)

**`Empresas/{e}/Categorias` e `Colecoes`** · entidade editável · gerente da empresa: `nome` (1 a 200), `nomeBusca` (≤ 200).

**`Empresas/{e}/Produtos`** · entidade editável, **versionada** · gerente da empresa. Sem custo (D-29) e sem estoque.

| Campo | Tipo | Observação |
|---|---|---|
| `nome`, `nomeBusca` | texto | |
| `tipo` | enum aberto: `simples` | registro de tipos (E-11) |
| `controlaEstoque` | booleano | |
| `precoCentavos` | centavos ≥ 0 | |
| `categoriaId`, `colecaoId` | id ou `null` | |
| `disponivelEm` | lista de lojas ou `null` | `null` = todas (Q-29) |
| `canais` | lista de enum aberto: `pdv` | E-08 |
| `opcoes` | lista de `{ nome, valores[] }` | eixos de variação; vazio hoje |
| `variantes` | lista (≥ 1) de variante | D-51: a do produto simples tem o id do produto |
| `componentes` | lista de `{ produtoId, varianteId, quantidade ≥ 1 }` | kits (E-11); vazio hoje |
| `ativo`, `temFoto` | booleano | |
| `miniatura` | texto (≤ 11.000) ou `null` | WebP de até 8 KB em data URL |

Cada variante tem:
- `id` e `atributos` (`{ eixo: valor }`);
- `sku` e `codigoBarras`, texto ou `null`;
- `precoCentavos`: `null` = o preço do produto;
- `unidade`: enum aberto `UNIDADE` (`un`, `kg`, `g`, `l`, `ml`, `m`, `cm`);
- `casasDecimais`: de 0 a 3 (D-33);
- `controlaLote` e `ativo`.

**`Empresas/{e}/ProdutosCustos/{produtoId}`** · entidade editável · gerente da empresa; **leitura só de quem vê custo** (D-29): `porVariante: { varianteId: { custoCentavos, historico: [{ desde (instante), custoCentavos }] } }`. O histórico só acrescenta.

**`Empresas/{e}/FotosProdutos/{produtoId}`** · entidade editável · gerente da empresa (D-21): `dataUrl` (≤ 410.000), `bytes` (≤ 300 KB), `largura` e `altura` (≥ 1).

### 3.2 Estoque (`estoque`)

**`Empresas/{e}/Depositos`** · entidade editável · gerente da empresa: `nome`, `descricao` (≤ 500), `lojaIds[]` e `estoqueMinimo` (`{ varianteId: inteiro ≥ 0 }`, opcional: o mínimo de cada variante neste depósito, para o aviso da E-27). `schemaVersao` 3 (a 2, sem o `estoqueMinimo`, continua aceita; F14-T06).

**`Empresas/{e}/Estoques/{depositoId}`** · contador · só incremento, por quem tem permissão de estoque numa loja do depósito; "Definir" roda em transação (D-43)

| Campo | Tipo | Observação |
|---|---|---|
| `porVariante` | `{ varianteId: inteiro }` | na menor unidade (D-33); pode ficar negativo; variante ausente = 0 |
| `porLote` | `{ varianteId: { loteId: inteiro } }` | só as variantes com lote (D-61) |
| `lojaIds` | lista de lojas | cópia do depósito, lida pelas regras |

**`Empresas/{e}/MovimentosEstoque`** · registro só de criação

| Campo | Tipo |
|---|---|
| `produtoId`, `varianteId`, `depositoId`, `lojaId` | id |
| `loteId`, `refId` | id ou `null` |
| `delta` | inteiro ≠ 0 |
| `tipo` | enum aberto: `AJUSTE`, `DEFINICAO`, `REPOSICAO`, `TRANSFERENCIA_SAIDA`, `TRANSFERENCIA_ENTRADA`, `INVENTARIO`, `MIGRACAO` |
| `motivo` | texto (≤ 500) |
| `registradoEm` | instante (relógio do aparelho) |

O efeito das vendas fica na própria venda e na auditoria dela.

**`Empresas/{e}/Lotes`** · entidade editável, reservada até o recurso ser ligado (D-61): `produtoId`, `varianteId`, `codigo`, `validade` e `fabricacao` (`AAAA-MM-DD` ou `null`), `fornecedorId` e `custoUnitarioCentavos` (ou `null`).

**`Empresas/{e}/Lojas/{l}/Configuracoes/estoque`** · entidade editável · gerente da loja: `depositoPadraoId` (id ou `null`). Substitui o `padrao` dos depósitos (A3, M14).

### 3.3 Origens (`origens`)

**`Lojas/{l}/Origens`** (ex-`Eventos`, D-34) · entidade editável · gerente da loja: `nome`, `nomeBusca`, `depositoId` (`null` = o padrão da loja). Mantém os ids de hoje.

**`Lojas/{l}/Edicoes`** · entidade editável, reservada até o recurso ser ligado (D-60): `origemId`, `nome`, `inicio` e `fim` (`AAAA-MM-DD`), `situacao` (enum aberto: `planejada`, `em_andamento`, `encerrada`), `observacoes` (≤ 2.000).

### 3.4 Precificação (`precificacao`)

**`Lojas/{l}/RegrasPreco/{origemId}`** · entidade editável, **versionada** · gerente da loja. O id igual ao da origem garante uma regra por origem (M4).
- `nome` e `ativo`;
- `comissao` e `descontoPadrao`: Ajuste ou `null`;
- `precosPorCategoriaCentavos`, `precosPorColecaoCentavos` e `precosPorProdutoCentavos`: `{ id: centavos ≥ 0 }`.

### 3.5 Promoções (`promocoes`)

**`Empresas/{e}/Promocoes`** · entidade editável, **versionada** · gerente da empresa

| Campo | Tipo | Observação |
|---|---|---|
| `nome`, `ativo` | texto, booleano | |
| `tipo` | enum aberto: `quantidade` | a família da promoção no registro de tipos (D-63): hoje, N itens do alvo. "Leve 3, pague 2" e o desconto progressivo entram como tipos novos |
| `tipoAlvo` | enum aberto: `geral`, `categoria`, `colecao`, `produto` | |
| `alvoIds` | lista de ids | |
| `quantidadeMinima` | inteiro ≥ 1 | |
| `modoAplicacao` | enum aberto: `lote`, `atingiu` | a estratégia dentro do tipo, e a chave do registro de promoções. Um valor que o app não conhece não é aplicado nem trocado (D-107) |
| `desconto` | Ajuste | |
| `escopo` | `{ lojaIds, origemIds }`, cada um lista ou `null` | `null` = todas (fim do `['todas']`) |
| `ordem` | inteiro ≥ 0 | |

**Decisão da F6-T01.b:** o plano pede `tipo` (M010) sem dizer o valor. O valor de hoje é `quantidade`, e `modoAplicacao` continua sendo a estratégia.

### 3.6 Pagamentos (`pagamentos`)

**`Lojas/{l}/Configuracoes/formasPagamento`** · entidade editável, **versionada** · gerente da loja
- `metodos: { formaId: { habilitado, taxa, desconto } }`, em que `taxa` e `desconto` são `{ ativo, ...Ajuste }`.
- As formas vêm do registro de pagamentos (`pix`, `dinheiro`, `debito`, `credito`).
- Acaba o formato antigo misturado (M5, REGRA-32).

### 3.7 Vendas (`vendas`)

**`Lojas/{l}/Vendas/{id}`** · entidade editável · todos os papéis da loja criam, editam e cancelam (D-46). Excluir é sempre cancelar. Sem custo (D-29).

| Grupo | Campos |
|---|---|
| Identificação | `codigo` (1 a 12), `status` (enum aberto: `ativa`, `cancelada`), `registradaEm` (aparelho), `vendedorUid`, `vendedorNome`, `appVersao` (`null` só nas antigas), `versaoMotor`, `canal` (enum aberto: `pdv`) |
| Contexto | `origemId`, `origemNome`, `edicaoId` (`null`, D-60), `depositoId`, `depositoNome`, `caixaId` (`null`, E-05) |
| Pagamento | `pagamentos`: **exatamente 1** `{ forma, valorCentavos, parcelas ≥ 1, transacao: null }` (D-55, E-04) |
| Preço | `contextoPreco: { regra: {id, versao} ou null, promocoes: [{id, versao}], pagamentos: {versao} ou null }`, `null` só nas antigas; `descontosDesligados[]` (D-12) |
| Reservados | `clienteId: null`, `documentoFiscal: null` (D-52) |
| Itens (`itens[]`, ≥ 1) | `produtoId`, `varianteId`, `produtoVersao` (`null` só nas antigas), `tipoProduto`, `nome`, `varianteDescricao`, `categoriaId`/`categoriaNome`, `colecaoId`/`colecaoNome` (ou `null`), `unidade`, `quantidade` (≥ 1, na menor unidade), `precoTabelaCentavos`, `precoUnitarioCentavos`, `origemPreco` (enum aberto: `TABELA`, `REGRA_PRODUTO`, `REGRA_COLECAO`, `REGRA_CATEGORIA`, `MANUAL`), `subtotalCentavos`, `descontoAlocadoCentavos`, `totalCentavos` |
| Ajustes (`ajustes[]`) | `chave`, `tipo` (enum aberto: `PROMOCAO`, `DESCONTO_REGRA`, `FORMA_PAGAMENTO`, `MANUAL`; `LEGADO` só nas vendas migradas, R-0012), `refId`, `nome`, `config` (Ajuste; `null` só nos descontos antigos sem configuração, R-0012), `baseCentavos`, `valorCentavos`, `automatico` |
| Comissões (`comissoes[]`) | `tipo` (enum aberto: `origem`), `refId`, `beneficiarioUid` (`null`, E-09), `config`, `baseCentavos`, `valorCentavos` |
| Totais | `subtotalCentavos`, `descontoCentavos`, `totalCentavos`, `taxaCentavos`, `comissaoCentavos` (≥ 0); `liquidoCentavos` (inteiro, pode ser negativo); `itensQtd` |
| Estoque | `estoqueAplicado: [{ varianteId, depositoId, loteId (ou null), quantidade ≥ 1 }]` (D-43); vazio na venda cancelada |
| Consulta | `categoriaIds[]`, `colecaoIds[]`, `semCategoria`, `semColecao` |
| Outros | `observacoes` (≤ 2.000), `cancelamento: { em, porUid, motivo } ou null`, `legado` (`true` nas criadas pela M012) |

**`Lojas/{l}/VendasCustos/{vendaId}`** · registro só de criação, gravado só pela migração; **leitura só de quem vê custo**: `itens: [{ produtoId, varianteId, custoUnitarioCentavos }]`, `custoCentavos` (D-13).

### 3.8 Relatórios (`relatorios`)

O módulo nasce na F6-T01.b só com os dados. As telas vêm na F7.

**`Lojas/{l}/Resumos/{AAAA-MM-DD}`** · contador · incremento nos lotes de venda, edição e cancelamento (D-68); sem custo · `schemaVersao` 3 (a 2, sem `semRegraCentavos`, continua aceita até o recálculo; F11-T06, R-0190)

| Campo | Tipo |
|---|---|
| `vendas`, `canceladas`, `itensQtd` | inteiro ≥ 0 |
| `subtotalCentavos`, `subtotalTabelaCentavos` (pelo preço de tabela, sem o desconto), `descontoCentavos`, `totalCentavos`, `taxaCentavos`, `comissaoCentavos` | centavos ≥ 0 |
| `semRegraCentavos` (VENHIS-05: o "faturamento sem regra", pela conta do histórico, `semRegra.ts` de vendas) | centavos, opcional; pode ficar negativo na transição (a edição ou o cancelamento de uma venda contada num resumo da `schemaVersao` 2), até o `audit:recalcular` |
| `porOrigem`, `porEdicao`, `porPagamento`, `porCategoria`, `porColecao`, `porVendedor` | `{ id: fatia }`, opcionais: um dia sem nenhuma venda naquele grupo não tem o mapa. A leitura trata o mapa ausente como vazio |
| `semCategoria`, `semColecao` | fatia (M11: os itens sem categoria ou sem coleção) |

Fatia: `{ vendas, itensQtd, totalCentavos, subtotalTabelaCentavos, semRegraCentavos? }`, inteiros ≥ 0 (o `semRegraCentavos` como no total). A fatia que muda vai inteira, zeros incluídos (AF-38). Nos totais e nas fatias da venda inteira (origem, edição, forma, vendedor), o "sem regra" é o da venda (`semRegraDaVenda`); nas de categoria e coleção, a soma das linhas (`semRegraDaLinha`). Lido de um resumo sem o campo, vale o total (nenhuma diferença).

## 4. Tamanho dos documentos (invariante 10)

Nenhum documento passa de 900 KB; o limite do Firestore é 1 MiB. O teste `tests/unidade/esquemas.test.ts` monta os maiores documentos previstos, valida cada um pelo esquema e mede pela conta de armazenamento do Firestore (`tamanhoNoFirestore`).

| Documento | Cenário medido | Tamanho (KiB, pela conta do Firestore) |
|---|---|---|
| `Estoques/{depositoId}` | 20.000 variantes e 5.000 lotes, ids de 20 caracteres | ≈ 811 KB, o mais perto do limite (cerca de 29 bytes por variante e 50 por lote) |
| `Resumos/{dia}` | 1.000 categorias, 1.000 coleções, 200 origens, 200 edições, 100 vendedores, 10 formas | ≈ 322 KB na `schemaVersao` 3 (cerca de 131 bytes por entrada; eram ≈ 260 KB sem o `semRegraCentavos`, R-0190) |
| `Vendas/{id}` | 300 linhas, com nomes de 200 caracteres | ≈ 393 KB |
| `Produtos/{id}` | 500 variantes e a miniatura no limite | ≈ 120 KB |

Um depósito com mais de 20.000 variantes, ou com muitos lotes, precisa dividir o documento antes de chegar lá.
