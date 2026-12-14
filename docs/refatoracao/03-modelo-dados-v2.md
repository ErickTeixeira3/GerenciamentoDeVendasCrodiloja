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

Documentos novos e migrados têm sempre o mesmo formato. Os campos reservados das expansões (plano §2.6) entram com valor neutro: `null`, `[]`, `{}`, `'pdv'` ou `'simples'`. Nenhum campo fica ausente.

## 2. Coleções da plataforma

Declaradas em `src/plataforma/modulo.dados.ts`. Esquemas em `src/plataforma/infra/esquemas/plataforma.ts`; manifesto (`ESQUEMAS_DA_PLATAFORMA`) em `src/plataforma/modulo.esquemas.ts`. Testes em `plataforma.test.ts`.

### 2.1 Globais

**`Sistema/app`** · entidade editável · só scripts gravam; qualquer conta logada lê (D-44)

| Campo | Tipo | Observação |
|---|---|---|
| `versaoMinimaApp` | texto (≤ 40) ou `null` | `null` = sem mínimo; o VersionGate não bloqueia |
| `manutencao` | `{ ativa: booleano, mensagem: texto (≤ 500) }` | |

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
| `evento` | texto (≤ 80) ou `null` | tipo do evento de domínio (outbox) |
| `versao` | inteiro ≥ 1 ou `null` | `null` só nos logs migrados (`{Entidade}-{id}-legado-{n}`, M013) |
| `appVersao` | texto (≤ 80) ou `null` | |
| `origem` | enum aberto: `app`, `script`, `migracao` | |
| `resumo` | texto (≤ 2.000) | na criação, em vez de copiar o documento |
| `alteracoes` | mapa ou `null` | na edição, só os campos alterados, com antes e depois (≤ 20 KB) |
| `estoqueDelta` | lista de `{ varianteId, depositoId, loteId (ou null), delta (inteiro) }` ou `null` | nas operações que mexem no estoque |

**`Empresas/{e}/Configuracoes/alertas`** · entidade editável · gerente da empresa (D-61)

| Campo | Tipo |
|---|---|
| `validade` | `{ ativo: booleano, diasAntecedencia: inteiro ≥ 0 }`. Desligado até o aviso existir |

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

Entram na F6-T01.b: catálogo, estoque, origens, precificação, promoções, pagamentos, vendas e relatórios.
