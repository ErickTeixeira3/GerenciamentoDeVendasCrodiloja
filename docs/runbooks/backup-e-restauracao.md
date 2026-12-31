# Runbook — Backup e Restauração

Os backups ficam sempre fora do repositório e do OneDrive, em `C:\Users\erick\crodiloja-backups\` (configurável por `CRODILOJA_BACKUPS`), com manifesto e hash SHA-256 de cada arquivo. **Nunca** copie backups ou sementes para dentro do repositório.

## 1. Backup da produção (somente leitura)

| Tipo | Quando usar | Vale como `--backup-antes`? |
|---|---|---|
| **Completo** | Antes de qualquer escrita na produção, antes de cada release e depois de uma escrita por script | Sim, por 60 minutos |
| **Incremental** | No dia a dia: a pasta tem todos os documentos, mas o script só lê o que mudou | Não |
| **De uma empresa** | Guardar ou auditar os dados de um cliente, por exemplo antes de encerrar a empresa | Não |

```bash
# Completo. O rótulo é opcional.
npm run backup:prod
npm run backup:prod -- --rotulo pre-operacao

# Incremental: parte do backup mais recente que tenha todos os documentos, ou do que você indicar.
npm run backup:prod -- --incremental
npm run backup:prod -- --incremental --base C:\Users\erick\crodiloja-backups\<pasta>

# Só uma empresa, inteira ou incremental.
npm run backup:prod -- --empresa crodiloja
npm run backup:prod -- --empresa crodiloja --incremental
```

**Como o incremental funciona**
- Lê de cada coleção os documentos com `atualizadoEm` (ou `em`) a partir do backup anterior, com 10 minutos de margem, e confere a contagem no servidor. Quando a contagem não bate, relê a coleção inteira. A saída mostra quais foram relidas.
- A pasta gravada serve para auditar, comparar e restaurar, como a de um completo.
- Em 2026-12-30, com 2.368 documentos, o completo custou cerca de 4.700 leituras, e o incremental, cerca de 110. A cota do Spark é de 50 mil por dia.

**Quando fazer um completo, e não um incremental**
- Depois de uma escrita por script: `ops:restaurar`, `migrate` ou `migrate:reverter`. Eles podem regravar um documento com o carimbo antigo, e o incremental não o veria. Depois de uma migração nova, ele se recusa a rodar; depois de um `ops:restaurar`, não tem como saber.
- Depois de alguém mexer nos dados pelo console do Firebase.

**O que o backup de uma empresa traz:** a empresa com todas as lojas, o plano dela e as contas dos membros. Nada de outra empresa nem da raiz v1. Hosting, regras e índices vão junto, como nos outros.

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

Mostra diferenças por coleção (documentos adicionados, removidos ou alterados) sem imprimir segredos nem e-mails completos. Num backup de uma empresa só, o resto aparece como removido.

## 3. Gerar e carregar semente anonimizada (emulador)

```bash
# Gera semente anonimizada em C:\Users\erick\crodiloja-dados\seed\<nome>
npm run seed:gerar -- --backup C:\Users\erick\crodiloja-backups\<pasta> --tipo ensaio

# Carrega no emulador em execução (apaga e recarrega a instância)
npm run emu:seed -- --semente C:\Users\erick\crodiloja-dados\seed\teste-v2

# Exporta o estado atual do emulador sem encerrá-lo
npm run emu:exportar
```

**O que vem na semente:** os dados do backup, com os e-mails trocados por `usuarioN@teste.local`, e uma empresa fictícia (`empresa-ficticia`), com as lojas `loja-1` e `loja-2` e o titular `titular.ficticio@teste.local`. Ela serve para conferir que uma empresa não vê os dados da outra. A `loja-2` começa sem depósito, como toda loja nova.

**Sem `--semente`**, o `emu:seed` carrega a `seed\teste`, congelada no formato antigo (raiz v1): serve ao `npm run test:golden`, e o app atual não abre com ela.

## 4. Restauração seletiva (`ops:restaurar`)

`ops:restaurar` **simula por padrão** (nunca apaga documentos existentes e grava com pré-condição `updateTime`/`exists:false` em lotes de até 500 operações).

**Ensaiada em 2026-12-31 (R-0270):** o backup completo da produção, restaurado inteiro num emulador vazio, voltou com os 2.368 documentos iguais, em 14 segundos.

**O que ela não traz:** as contas de acesso (Auth). O backup guarda a lista delas sem as senhas, e nenhum comando do projeto as recria na produção. O Hosting e as regras voltam pelo runbook [Deploy e Rollback](deploy-e-rollback.md#4-rollback).

### No emulador (ensaio)
```bash
# Simulação (tudo ou filtrando por --colecao)
npm run ops:restaurar -- --backup C:\Users\erick\crodiloja-backups\<pasta> --tudo --destino emulador
# Aplicação
npm run ops:restaurar -- --backup C:\Users\erick\crodiloja-backups\<pasta> --tudo --destino emulador --confirmar <CODIGO>
```

### Em homologação (`crodiloja-hml`)
```bash
npm run ops:restaurar -- --semente C:\Users\erick\crodiloja-dados\seed\teste-v2 --tudo --destino hml
npm run ops:restaurar -- --semente C:\Users\erick\crodiloja-dados\seed\teste-v2 --tudo --destino hml --confirmar <CODIGO>
```

### Em produção (`crodiloja-599eb`)
1. Tirar um backup **completo** novo da produção (`npm run backup:prod -- --rotulo pre-restauracao`).
2. Rodar simulação filtrando apenas as coleções/documentos necessários (`--colecao <caminho>[,<caminho>…]` e opcionalmente `--ids <id>[,<id>…]`):
   ```bash
   npm run ops:restaurar -- --backup C:\Users\erick\crodiloja-backups\<origem> --colecao <caminho-da-colecao> --destino producao --backup-antes C:\Users\erick\crodiloja-backups\<backup-agora>
   ```
3. Obter confirmação explícita do responsável (`AGENTS.md §6`).
4. Repetir o comando com `--confirmar <CODIGO>` dentro da validade do backup prévio (60 minutos).
5. Validar com `npm run audit:schema` e `npm run audit:invariantes` sobre um novo backup **completo**, pós-operação.
