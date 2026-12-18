# Runbook — Backup e Restauração

Os backups ficam sempre fora do repositório e do OneDrive, em `C:\Users\erick\crodiloja-backups\` (configurável por `CRODILOJA_BACKUPS`), com manifesto e hash SHA-256 de cada arquivo. **Nunca** copie backups ou sementes para dentro do repositório.

## 1. Backup completo da produção (somente leitura)

```bash
npm run backup:prod
# Com rótulo personalizado:
npm run backup:prod -- --rotulo pre-operacao
```

O script usa lista fechada de métodos somente leitura (`GET`/listagem) e grava:
- `firestore/collections/*.json` e `firestore/subcolecoes.json` (todas as coleções e subcoleções em qualquer nível);
- `firestore/database.json` e `firestore/indexes.json`;
- `rules/` (ruleset ativo);
- `hosting/` (versão ativa);
- `auth/config.json` e `auth/users.json` (sem hashes de senha);
- `summary.json` e `manifesto.json` (com SHA-256).

## 2. Comparar dois backups

```bash
npm run ops:comparar -- <caminho-backup-A> <caminho-backup-B>
```

Mostra diferenças por coleção (documentos adicionados, removidos ou alterados) sem imprimir segredos nem e-mails completos.

## 3. Gerar e carregar semente anonimizada (emulador)

```bash
# Gera semente anonimizada em C:\Users\erick\crodiloja-dados\seed\<nome>
npm run seed:gerar -- --backup C:\Users\erick\crodiloja-backups\<pasta> --tipo ensaio

# Carrega no emulador em execução (apaga e recarrega a instância)
npm run emu:seed

# Exporta o estado atual do emulador sem encerrá-lo
npm run emu:exportar
```

## 4. Restauração seletiva (`ops:restaurar`)

`ops:restaurar` **simula por padrão** (nunca apaga documentos existentes e grava com pré-condição `updateTime`/`exists:false` em lotes de até 500 operações).

### No emulador (ensaio)
```bash
# Simulação (tudo ou filtrando por --colecao)
npm run ops:restaurar -- --backup C:\Users\erick\crodiloja-backups\<pasta> --tudo --destino emulador
# Aplicação
npm run ops:restaurar -- --backup C:\Users\erick\crodiloja-backups\<pasta> --tudo --destino emulador --confirmar <CODIGO>
```

### Em homologação (`crodiloja-hml`)
```bash
npm run ops:restaurar -- --semente C:\Users\erick\crodiloja-dados\seed\teste --tudo --destino hml
npm run ops:restaurar -- --semente C:\Users\erick\crodiloja-dados\seed\teste --tudo --destino hml --confirmar <CODIGO>
```

### Em produção (`crodiloja-599eb`)
1. Tirar backup novo da produção (`npm run backup:prod -- --rotulo pre-restauracao`).
2. Rodar simulação filtrando apenas as coleções/documentos necessários (`--colecao <caminho>[,<caminho>…]` e opcionalmente `--ids <id>[,<id>…]`):
   ```bash
   npm run ops:restaurar -- --backup C:\Users\erick\crodiloja-backups\<origem> --colecao <caminho-da-colecao> --destino producao --backup-antes C:\Users\erick\crodiloja-backups\<backup-agora>
   ```
3. Obter confirmação explícita do responsável (`AGENTS.md §6`).
4. Repetir o comando com `--confirmar <CODIGO>` dentro da validade do backup prévio (60 minutos).
5. Validar com `npm run audit:schema` e `npm run audit:invariantes` sobre um novo backup pós-operação.
