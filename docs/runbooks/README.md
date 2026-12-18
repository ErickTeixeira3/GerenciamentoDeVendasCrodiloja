# Runbooks Operacionais — Crodiloja v2

Guias passo a passo para operar, auditar e recuperar os ambientes de homologação (`crodiloja-hml`) e produção (`crodiloja-599eb`).

> **Regra obrigatória em produção:** qualquer escrita em `crodiloja-599eb` (dados, regras, índices, Auth ou Hosting) exige backup prévio (`npm run backup:prod`), validação em emulador/homologação e confirmação explícita do responsável (`AGENTS.md §6`). Backups ficam sempre em `C:\Users\erick\crodiloja-backups\`, fora do repositório e do OneDrive.

## Índice

| Runbook | Quando usar |
|---|---|
| [Deploy e Rollback](deploy-e-rollback.md) | Publicar em homologação ou produção (`hosting`, `firestore:rules`, `firestore:indexes`) e reverter releases |
| [Backup e Restauração](backup-e-restauracao.md) | Tirar snapshot somente leitura da produção, comparar backups e restaurar seletivamente |
| [Migrações e Auditoria](migracao.md) | Rodar migrações `M001`–`M016` (incluindo `M015`), reverter virada e auditar schema/invariantes/contadores |
| [Resposta a Incidentes](incidente.md) | Conter acessos indevidos, investigar `ErrosApp`/`Auditoria`, lidar com estourar de cota ou bloqueio do App Check |
| [Usuários, Papéis e Convites](usuarios-e-papeis.md) | Gerenciar membros, papéis com escopo, convites por link, recuperação de senha e claim `plataformaAdmin` |
| [Empresas, Lojas, Planos, Exportação e Encerramento](empresas-lojas-planos.md) | Provisionar novas empresas/lojas, gerir assinatura/limites, exportar dados (JSON/CSV) e encerrar contas/lojas |
| [Ativação do Firebase App Check](../refatoracao/runbook-app-check.md) | Configurar reCAPTCHA Enterprise, acompanhar modo de monitoramento e ligar/desligar *Enforce* |
