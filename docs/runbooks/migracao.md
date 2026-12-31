# Runbook — Migrações e Auditoria de Dados

O executor de migrações (`scripts/migrations/migrar.ts`) transforma dados da raiz v1 para `Empresas/{empresaId}/…` (D-42) de forma idempotente, com simulação padrão, arquivo de desfazer e registro em `Migracoes/{execucao}-{id}`.

## 1. Migrações disponíveis (`M001`–`M016`)

| ID | O que faz |
|---|---|
| `M001`–`M002` | `Sistema/app`, `Planos/interno`, `Empresas/crodiloja`, loja `principal`, configurações, `Membros`, `Usuarios` e claim `plataformaAdmin` |
| `M003`–`M005` | `Categorias`, `Colecoes`, `Origens` (ex-`Eventos`) e `Depositos` |
| `M006`–`M007` | `Produtos` (com variante única e `Versoes/1`), `ProdutosCustos` e `FotosProdutos` + miniaturas |
| `M008` | `Estoques/{depositoId}` e `MovimentosEstoque` (`INVENTARIO`) |
| `M009`–`M011` | `RegrasPreco/{origemId}`, `Promocoes` e `Configuracoes/formasPagamento` (todos versionados) |
| `M012` | `Vendas` v2 (`legado: true`, conferidas uma a uma contra raiz e `checkout@1`) e `VendasCustos` |
| `M013`–`M014` | `historicoLogs` → `Auditoria` (`…-legado-{n}`) e exclusão lógica de dados de teste em produção (D-35) |
| `M016` | `Uso/atual`, `Uso/{AAAA-MM}` e `Resumos/{AAAA-MM-DD}` calculados dos dados migrados |
| `M015` | **Arquivo da raiz v1 (F10-T01):** registra o inventário congelado na auditoria (`Migracao-M015-1`) sem excluir nenhum documento; combinado com as regras M015 em `firestore.rules` (somente leitura para `ehAdmin()`). Remoção definitiva exige nova confirmação explícita. |

## 2. Executar uma migração

```bash
# Simulação (padrão — nada é gravado)
npm run migrate -- --empresa crodiloja --env emulator --migracoes M015

# Aplicação no emulador com verificação
npm run migrate -- --empresa crodiloja --env emulator --migracoes M015 --apply --verify

# Em produção (exige backup recente < 60 min e confirmação §6):
npm run backup:prod -- --rotulo pre-m015
npm run migrate -- --empresa crodiloja --env prod --migracoes M015 --backup-antes C:\Users\erick\crodiloja-backups\<pasta>
# Após confirmação §6 do usuário:
npm run migrate -- --empresa crodiloja --env prod --migracoes M015 --backup-antes C:\Users\erick\crodiloja-backups\<pasta> --apply --verify --confirmar <CODIGO>
```

## 3. Desfazer uma execução ou reverter virada

```bash
# Desfazer usando o arquivo gerado pela execução (na produção, também com --backup-antes e a confirmação do §6)
npm run migrate -- --empresa crodiloja --desfazer <pasta-da-execucao> --env <ambiente> --confirmar <CODIGO>

# Reversão pós-virada (copia vendas e movimentos posteriores à virada de volta para a raiz v1): simula e mostra o código
npm run migrate:reverter -- --empresa crodiloja --env <ambiente>
# Grava (na produção, também com --backup-antes e a confirmação do §6)
npm run migrate:reverter -- --empresa crodiloja --env <ambiente> --apply --confirmar <CODIGO>
```

## 4. Auditorias offline sobre backup local (D-78 — zero leituras em produção)

```bash
npm run audit:schema -- --backup C:\Users\erick\crodiloja-backups\<pasta>
npm run audit:invariantes -- --backup C:\Users\erick\crodiloja-backups\<pasta>
npm run audit:recalcular -- --backup C:\Users\erick\crodiloja-backups\<pasta>

# Gravar o recálculo dos contadores (F11-T06.b, R-0191): simula e mostra o código; grava só com --apply --confirmar.
# Homologação: o plano sai da própria homologação.
npm run audit:recalcular -- --env hml
# Produção (AGENTS.md §6): o plano sai de um backup completo de no máximo 60 minutos, sem ler a produção.
npm run backup:prod
npm run audit:recalcular -- --env prod --backup-antes C:\Users\erick\crodiloja-backups\<pasta de agora>
npm run audit:recalcular -- --env prod --backup-antes <a mesma pasta> --apply --confirmar <código>

# Auditoria completa (dados + código + regras + integração + segredos + knip). Sem --backup, usa o mais recente que
# tenha todos os documentos; sem nenhum, falha. Só o repositório, sem os dados: --sem-dados.
npm run audit:tudo -- --backup C:\Users\erick\crodiloja-backups\<pasta>
```
