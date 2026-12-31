# Runbook — Resposta a Incidentes

## 1. Acesso não autorizado ou conta comprometida

1. **Inspecionar contas e auditoria (somente leitura):**
   ```bash
   npm run ops:contas
   npm run backup:prod -- --rotulo incidente-<data>
   ```
   Consultar `Empresas/{empresaId}/Auditoria` no backup local para identificar todas as operações da conta (`uid`, `em`, `entidade`, `acao`, `appVersao`).
2. **Desabilitar a conta ou desativar o membro:**
   - **Desativar membro na empresa:** pela tela **Equipe** (como `titular` ou `admin`) desativando o acesso imediatamente (as regras bloqueiam qualquer leitura/escrita com `ativo == false`).
   - **Desabilitar conta no Auth** (com confirmação §6): via Firebase Console → Authentication → menu da conta → Desabilitar conta, ou revogar/remover claim com `npm run admin:plataforma`.
   - **Exclusão definitiva** só após backup, confirmação §6 e certeza de preservação da auditoria (`npm run admin:plataforma -- excluir-conta ...`).
3. **Conferir integridade dos dados:** rodar `npm run audit:schema` e `npm run audit:invariantes` sobre o backup do incidente.

## 2. Erro de execução em produção (`ErrosApp`)

1. Identificar a versão afetada (`v<versão>+<SHA>`) na tela de entrada, na barra do app ou na seção **Plataforma → Erros do App**, que lista o `ErrosApp`.
2. Rastrear o commit e a entrada do histórico:
   ```bash
   git show --no-patch <SHA>
   ```
   Consultar a entrada `(R-nnnn)` correspondente em `docs/refatoracao/REGISTRO.md`.
3. Se o erro impactar vendas no PDV, voltar o Hosting conforme [Deploy e Rollback](deploy-e-rollback.md#4-rollback) (menos de 1 minuto), com a confirmação do AGENTS.md §6. Antes, conferir a versão mínima do app (§4.3 daquele runbook): se ela for maior que a versão de destino, os aparelhos param em "Atualize o app".

## 3. Venda offline rejeitada pelo servidor

- O app grava automaticamente o diagnóstico em `ErrosApp` e exibe o banner com o botão **"Restaurar no carrinho"** para a equipe finalizar novamente após corrigir o motivo (ex.: relógio desajustado > 5 min ou empresa suspensa).
- Conferir o relógio do tablet (sincronização automática de data/hora ligada no Android/iOS).

## 4. Bloqueio inesperado pelo Firebase App Check

- No Firebase Console → **App Check → APIs**, desativar **Enforce (Aplicar)** em Cloud Firestore e Authentication (reversão instantânea, sem deploy). Ver [Runbook App Check](../refatoracao/runbook-app-check.md).

## 5. Aproximação da cota diária do plano Spark

1. Medir o consumo real (somente leitura):
   ```bash
   npm run ops:cota
   ```
2. Se leituras ou escritas diárias passarem de 70% da cota Spark (`50.000` leituras / `20.000` escritas), identificar se há loop de recarga ou dispositivo sem cache persistente e planejar a migração para o plano **Blaze** (obrigatória antes da segunda loja, D-50).
