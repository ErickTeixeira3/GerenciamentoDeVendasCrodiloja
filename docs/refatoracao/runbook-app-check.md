# Runbook — Ativação do Firebase App Check (F8-T04; DoD-08, RSK-09)

Este roteiro cobre a ativação segura do **Firebase App Check** com **reCAPTCHA Enterprise** em homologação (`crodiloja-hml`) e produção (`crodiloja-599eb`), seguindo o protocolo de 1–2 semanas em monitoramento antes da aplicação obrigatória (`RSK-09`).

## 1. Criar a chave reCAPTCHA Enterprise (5 minutos)

1. No Google Cloud Console (projeto `crodiloja-hml`, depois `crodiloja-599eb`), abra **Segurança → reCAPTCHA Enterprise → Criar chave**.
2. Tipo: **Web** (baseado em pontuação, sem desafio visual).
3. Domínios permitidos:
   - Homologação: `crodiloja-hml.web.app` e `crodiloja-hml.firebaseapp.com`.
   - Produção: `crodiloja-599eb.web.app` e `crodiloja-599eb.firebaseapp.com`.
4. Copie a **Chave do site** (pública; nunca copie chaves secretas).

## 2. Registrar no Firebase App Check

1. No Firebase Console → **Build → App Check → Apps**, selecione o app Web e clique em **Registrar**.
2. Escolha **reCAPTCHA Enterprise**, cole a chave do site e salve (TTL padrão: 1 hora).
3. Para desenvolvimento local e E2E: abra **App Check → Apps → Gerenciar tokens de depuração**, gere um token e informe-o apenas em variável de ambiente local (`VITE_APP_CHECK_DEBUG_TOKEN`), nunca commitado.

## 3. Configurar o app e publicar em modo de monitoramento

1. Defina `VITE_APP_CHECK_CHAVE_SITE=<chave-do-site>` em `.env.hml` (e depois em `.env.production`, com confirmação do §6).
2. Faça deploy na homologação (`npm run deploy:hml`) e valide no console do navegador que o header `X-Firebase-AppCheck` é enviado sem erros.
3. Após confirmação do usuário (§6), publique em produção e mantenha Firestore e Auth em **modo de monitoramento (não obrigatório)** por **1 a 2 semanas** (`RSK-09`).

## 4. Aplicação obrigatória (Enforce)

1. No Firebase Console → **App Check → APIs**, verifique que 100% das requisições legítimas dos tablets aparecem como **verificadas**.
2. Com confirmação explícita do usuário (§6), ative **Enforce (Aplicar)** para:
   - **Cloud Firestore**
   - **Firebase Authentication**
3. Em caso de bloqueio inesperado em algum tablet, desative **Enforce** imediatamente no mesmo painel (reversão instantânea).
