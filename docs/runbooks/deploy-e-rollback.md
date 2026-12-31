# Runbook — Deploy e Rollback

## 1. Pré-requisitos

1. Trabalhar a partir da raiz do repositório na branch de integração (`refactor/arquitetura` ou `main`), com `git status` limpo.
2. Conferir credencial ativa: `firebase login:list` (se expirada, rodar `firebase login`).
3. Todos os portões verdes:
   ```bash
   npm run verify
   npm run knip
   npm run check:registro
   npm run check:segredos -- --historico
   npm run test:rules        # obrigatório se houver mudança em firestore.rules
   npm run test:integracao   # obrigatório se houver mudança em infra/casos de uso
   npm run test:e2e          # obrigatório se houver mudança em fluxos de uso
   ```
4. Se houve alteração em esquemas, ações ou fragmentos `regras.rules`, regerar e conferir o diff:
   ```bash
   npm run rules:gerar
   ```

## 2. Deploy em Homologação (`crodiloja-hml`)

```bash
# Publica hosting, regras e índices (padrão)
npm run deploy:hml

# Ou apenas alvos específicos
npm run deploy:hml -- --so hosting
npm run deploy:hml -- --so firestore:rules
```

Validar em `https://crodiloja-hml.web.app` (login, abertura do PDV, console sem erros CSP/App Check).

## 3. Deploy em Produção (`crodiloja-599eb`)

Um `firebase deploy` direto na produção é bloqueado pelo `predeploy.mjs`. Use sempre `npm run deploy:prod`.

Antes, no commit da release, o `version` do `package.json` (e do `package-lock.json`) leva a versão da release (D-86, F11-T09): R9 = `2.0.1`, R10 = `2.0.2`, R11 = `2.0.3`, R12 = `2.1.0`. É ela que o app mostra e grava como `appVersao`.

**Índice novo:** se a release traz um índice de que o app depende, publique só ele antes (`--so firestore:indexes`), espere o estado `READY` e só então publique o resto. Sem o índice, a consulta falha na tela. O emulador não cobra índices, então confira na homologação.

1. **Simulação** (gera o código de confirmação, lista alvos e versão atual de rollback sem publicar):
   ```bash
   npm run deploy:prod -- --so hosting
   # ou: --so hosting,firestore:rules
   ```
2. **Backup prévio** (somente leitura):
   ```bash
   npm run backup:prod -- --rotulo pre-deploy-<data>
   ```
3. **Confirmação explícita** seguindo o protocolo `AGENTS.md §6` (informando o quê, por quê, impacto, testes em hml, caminho do backup e passos de rollback).
4. **Execução** com o código da simulação:
   ```bash
   npm run deploy:prod -- --so hosting --confirmar <CODIGO>
   ```
   O script faz um backup automático adicional (`pre-deploy-<sha>`; se a pasta do dia já existir, com `-2`, `-3`… no fim), constrói o bundle no modo `production`, publica apenas os alvos confirmados e imprime a versão publicada e a versão anterior para rollback.
5. **Conferência pós-deploy:**
   - Abrir `https://crodiloja-599eb.web.app` e conferir a versão (`v<versão>+<SHA>`) no rodapé do login / barra superior. A versão é a da release, e o SHA é o do commit publicado, sem `.mod`.
   - No repositório local, no commit publicado, criar as duas tags e avançar a `main` (plano §9 e §12):
     ```bash
     git tag -a v<versão> <SHA> -m "Release v<versão>"
     git tag -a prod-<AAAAMMDD>-<n> <SHA> -m "Produção <AAAA-MM-DD>"
     git branch -f main <SHA>      # só se a main for ancestral: git merge-base --is-ancestor main <SHA>
     ```
     A `main` e as tags só vão para o `origin` com pedido explícito (D-40).
   - Se `firestore:indexes` foi publicado, aguardar todos os índices em estado `READY`.
   - Registrar a versão publicada, versão de rollback e backup no `docs/refatoracao/REGISTRO.md`.

## 4. Rollback

**Antes de voltar o Hosting ou as regras, confira a versão mínima.** Se ela for maior que a versão para a qual o app volta, todo aparelho com internet para na tela "Atualize o app" e não sai dela. Baixe-a antes (§4.3).

**A ordem importa quando as regras também voltam.** As regras aceitam o app da mesma release e o da anterior. Por isso, volte primeiro o Hosting e depois as regras.

### 4.1 Hosting (tempo estimado: < 1 minuto)

Via CLI (com confirmação §6) usando o ID de versão anterior registrado no `REGISTRO.md`:
```bash
firebase hosting:clone crodiloja-599eb@<VERSAO_ANTERIOR> crodiloja-599eb:live
```
Ou pelo Firebase Console: **Hosting → Histórico de versões → menu da versão anterior → Reverter**.

### 4.2 Regras do Firestore (tempo estimado: ~2 minutos)

O `deploy:prod` só publica um commit, com a cópia de trabalho limpa. Restaurar só o arquivo deixaria a cópia suja, e ele recusaria. Publique a partir do commit anterior, como na R-0211:

1. Com `git status` limpo, ir para o commit da release anterior: `git checkout --detach <COMMIT_ANTERIOR>`. Se o `package-lock.json` mudou entre as duas, rodar `npm ci`.
2. Simular, pedir a confirmação do AGENTS.md §6 e publicar só as regras:
   ```bash
   npm run deploy:prod -- --so firestore:rules
   npm run deploy:prod -- --so firestore:rules --confirmar <CODIGO>
   ```
3. Voltar para a branch: `git checkout refactor/arquitetura` (e `npm ci`, se rodou no passo 1).

Os índices não precisam voltar: um índice a mais não atrapalha a versão anterior.

### 4.3 Versão mínima do app (`Sistema/app.versaoMinimaApp`)

Com internet, o app abaixo da versão mínima para na tela "Atualize o app". Sem internet, ele continua funcionando.

```bash
npm run ops:versao-minima -- --env prod                                   # mostra a de agora
npm run backup:prod
npm run ops:versao-minima -- --env prod --para 2.0.3 --backup-antes <pasta>   # simula e mostra o código
npm run ops:versao-minima -- --env prod --para 2.0.3 --backup-antes <pasta> --confirmar <CODIGO>
```

- **Subir** só quando a release muda o formato gravado ou as regras de um jeito que a versão anterior não aceita (D-86), e só com a versão nova já publicada.
- **Baixar** antes de um rollback para uma versão menor que a mínima. `--para nenhuma` tira o bloqueio.
- **Cuidado com a v2.0.3 e as anteriores:** nelas, "Atualizar agora" não troca a versão no app instalado (AF-64, corrigido na R-0265). Só suba a versão mínima acima da `2.0.3` depois que os tablets estiverem na `2.1.0`.
- É uma escrita na produção: segue o AGENTS.md §6 e vai para o REGISTRO.
