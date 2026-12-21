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

Antes, no commit da release, o `version` do `package.json` (e do `package-lock.json`) leva a versão da release (D-86, F11-T09): R9 = `2.0.1`, R10 = `2.0.2`, R11 = `2.1.0`. É ela que o app mostra e grava como `appVersao`.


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
   O script faz um backup automático adicional (`pre-deploy-<sha>`), constrói o bundle no modo `production`, publica apenas os alvos confirmados e imprime a versão publicada e a versão anterior para rollback.
5. **Conferência pós-deploy:**
   - Abrir `https://crodiloja-599eb.web.app` e conferir a versão (`v<versão>+<SHA>`) no rodapé do login / barra superior. A versão é a da release, e o SHA é o do commit publicado, sem `.mod`.
   - Criar a tag da release no repositório local, no commit publicado (`git tag v<versão> <SHA>`). Ela só vai para o `origin` com pedido explícito (D-40).
   - Se `firestore:indexes` foi publicado, aguardar todos os índices em estado `READY`.
   - Registrar a versão publicada, versão de rollback e backup no `docs/refatoracao/REGISTRO.md`.

## 4. Rollback

### 4.1 Hosting (tempo estimado: < 1 minuto)

Via CLI (com confirmação §6) usando o ID de versão anterior registrado no `REGISTRO.md`:
```bash
firebase hosting:clone crodiloja-599eb@<VERSAO_ANTERIOR> crodiloja-599eb:live
```
Ou pelo Firebase Console: **Hosting → Histórico de versões → menu da versão anterior → Reverter**.

### 4.2 Regras do Firestore (tempo estimado: ~2 minutos)

1. Restaurar `firestore.rules` do commit/tag anterior (`git show <COMMIT_ANTERIOR>:firestore.rules > firestore.rules`).
2. Validar com `npm run test:rules` e publicar apenas regras:
   ```bash
   npm run deploy:prod -- --so firestore:rules --confirmar <CODIGO>
   ```

### 4.3 Forçar atualização de tablets com versão antiga

Atualizar `Sistema/app.versaoMinimaApp` para a versão desejada (o `VersionGate` bloqueia versões menores quando há conexão e exibe "Atualizar agora", sem bloquear uso offline).
