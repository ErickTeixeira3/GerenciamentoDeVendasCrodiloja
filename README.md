# Crodiloja — Sistema de PDV e Gestão de Vendas v2

Sistema de Ponto de Venda (PDV) e gestão de vendas multiempresa e multi-loja, pensado para feiras, eventos e operação móvel em tablets, celulares e computadores, com funcionamento **offline-first** (PWA + cache persistente do Firestore) e arquitetura modular hexagonal em **TypeScript strict**.

- **Produção:** `https://crodiloja-599eb.web.app` (projeto `crodiloja-599eb`)
- **Homologação:** `https://crodiloja-hml.web.app` (projeto `crodiloja-hml`)

---

## Principais Recursos

- **PDV rápido e offline-first:** catálogo agrupado e ordenado por ranking de categorias (via resumos diários com cache local), busca instantânea, carrinho persistido por conta/empresa/loja, motor de checkout `checkout@2` com descontos em cascata (promoções → regra da origem → forma de pagamento → desconto manual somado), interruptores individuais de descontos automáticos, fila offline com contador de pendentes, detecção de desvio de relógio (> 5 min) e restauração em caso de recusa do servidor.
- **Histórico e KPIs imutáveis:** histórico paginado por cursor sobre `Vendas`, KPIs servidos por `Resumos/{AAAA-MM-DD}`, edição de venda com contexto e preços da época (`Versoes/{n}`), cancelamento idempotente em transação, e cálculo de custo/lucro restrito a quem possui a permissão `custo.ver` (`ProdutosCustos`/`VendasCustos`).
- **Catálogo e Estoque por depósito:** produtos simples com variante única (preparado para variações/kits/lotes), fotos em WebP/JPEG sob demanda (`FotosProdutos`) + miniaturas `lazy`, estoque como mapa por depósito (`Estoques/{depositoId}`) com incremento atômico, ajustes, reposição em lote, transferência entre depósitos e histórico de movimentos por produto.
- **Preços, Promoções e Pagamentos:** regras de preço por origem (`RegrasPreco/{origemId}`), promoções acumuláveis versionadas e formas de pagamento configuráveis com taxas e descontos.
- **Multiempresa, Equipe e Assinatura:** isolamento rigoroso por `Empresas/{empresaId}` e `Lojas/{lojaId}` garantido pelas regras do Firestore (`100%` de cobertura de testes), papéis com escopo (`admin` da plataforma, `titular`, `gerente` da empresa/loja e `vendedor`), convites por link (`/convite/:empresaId/:conviteId`), planos versionados com limites aplicados pelas regras, exportação JSON/CSV com proteção contra fórmulas e diagnóstico de erros (`ErrosApp`).
- **PWA e Acessibilidade:** instalável (Workbox SW + `@fontsource/inter` local + `theme-color` dinâmico) e auditado em **WCAG 2.2 AA** com `axe-core`.

---

## Arquitetura

Monólito modular com camadas hexagonais (`dominio`, `aplicacao`, `infra`, `ui`) e API pública por camada (`publico/`), validado no CI pelo `dependency-cruiser` e `check:caminhos`:

- `src/app/` — shell, rotas lazy, providers, gates (`VersionGate`, `TermosGate`, `EmpresaLojaGate`, `ErrorBoundary`) e raízes de composição (app e sessão).
- `src/plataforma/` — domínio comum (`Centavos`, `Bp`, `Result`, datas, eventos), acesso/permissões, assinatura/limites, alertas, registros de extensão, i18n (`pt-BR`), tenancy (`caminhos.ts`), adaptadores Firebase/memória/sync incremental e kit de UI acessível com CSS Modules + tokens.
- `src/modulos/` — módulos independentes: `catalogo`, `estoque`, `origens`, `precificacao`, `promocoes`, `pagamentos`, `vendas`, `relatorios`, `equipe`, `empresa` e `admin`.
- `scripts/` — emulador isolado por instância, semente anonimizada, gerador de regras (`scripts/rules`), migrações (`scripts/migrations`), auditorias (`scripts/audit`), operação/backup/cota (`scripts/ops`), deploy com trava (`scripts/deploy`) e administração (`scripts/admin`).

---

## Desenvolvimento Local (Emulador)

> **Regra de segurança:** o servidor local (`npm run dev` e `vite preview`) **nunca** conecta na produção (`crodiloja-599eb`). Todo desenvolvimento e teste usa o Firebase Emulator Suite local.

### Pré-requisitos

- Node.js 24+ (npm 11.6.1) e Java 21+ (para o Firestore Emulator).
- Conta autenticada no `firebase-tools` (`firebase login`) apenas para comandos de leitura/deploy na nuvem.

### Subir o ambiente local

1. Instale as dependências:
   ```bash
   npm ci
   ```
2. Em um terminal, inicie o emulador (Firestore na porta `8180`, Auth na `9099`, UI em `http://127.0.0.1:4000`):
   ```bash
   npm run emu
   ```
3. Carregue a semente local anonimizada, no formato v2, que traz também uma empresa fictícia de duas lojas:
   ```bash
   npm run emu:seed -- --semente C:\Users\erick\crodiloja-dados\seed\teste-v2
   ```
   Sem `--semente`, o comando carrega a `seed\teste`, congelada no formato antigo, que o app não abre (ela serve ao `npm run test:golden`).
4. Em outro terminal, inicie o app apontando para o emulador:
   ```bash
   npm run dev
   ```
5. Para encerrar o emulador desta sessão com segurança (sem matar processos de outros projetos):
   ```bash
   npm run emu:parar
   ```

---

## Comandos Principais

| Comando | Finalidade |
|---|---|
| `npm run verify` | Gate completo: lint, Prettier, TypeScript (`strict`, `allowJs: false`), testes de unidade + cobertura ≥ 95% do domínio, dependency-cruiser, caminhos, tamanho, estilos, build e orçamento de bundle |
| `npm run knip` | Verifica código morto (arquivos, exports e dependências não usadas) |
| `npm run test:rules` | Suíte de regras v2 do Firestore no emulador (exige 100% de cobertura) |
| `npm run test:integracao` | Testes de integração de repositórios, casos de uso, concorrência e modo offline |
| `npm run test:e2e` | Testes E2E (Playwright) sobre o build servido em preview contra emulador próprio |
| `npm run test:visual` | Regressão visual (Playwright) nos temas claro/escuro e layouts tablet/celular |
| `npm run rules:gerar` | Regera `firestore.rules` a partir dos esquemas, ações e fragmentos dos módulos |
| `npm run audit:tudo` | Auditoria final completa: schema, invariantes, contadores, `verify`, `knip`, registro, gitleaks, regras e integração. Falha sem um backup para auditar, a menos que receba `-- --sem-dados` |
| `npm run audit:schema` / `audit:invariantes` / `audit:recalcular` | Auditoria offline sobre backup local (ou emulador); `audit:recalcular -- --env hml\|prod` grava o recálculo dos contadores, com simulação e código de confirmação (F11-T06.b) |
| `npm run check:segredos -- --historico` | Varredura de segredos com `gitleaks` em todo o histórico Git |
| `npm run check:registro` | Confere integridade de `docs/refatoracao/REGISTRO.md` e citações dos commits |
| `npm run backup:prod` | Backup somente leitura da produção (fora do repositório e do OneDrive): completo, só o que mudou (`-- --incremental`) ou de uma empresa (`-- --empresa <id>`) |
| `npm run ops:versao-minima` | Mostra e muda a versão mínima do app (`--env emulator\|hml\|prod`); simula por padrão |
| `npm run ops:cota` | Monitor somente leitura de consumo do Firestore vs cota do plano Spark |
| `npm run ops:contas` | Relatório somente leitura de contas do Auth (e-mails mascarados) |
| `npm run deploy:hml` | Build e publicação em homologação (`crodiloja-hml`) |
| `npm run deploy:prod` | Publicação travada em produção (`crodiloja-599eb`): exige commit limpo, backup prévio e `--confirmar <código>` |

---

## Runbooks e Documentação Operacional

Consulte o índice completo em [`docs/runbooks/README.md`](docs/runbooks/README.md):

- [Deploy e Rollback](docs/runbooks/deploy-e-rollback.md)
- [Backup e Restauração](docs/runbooks/backup-e-restauracao.md)
- [Migrações e Auditoria de Dados](docs/runbooks/migracao.md)
- [Resposta a Incidentes](docs/runbooks/incidente.md)
- [Usuários, Papéis e Convites](docs/runbooks/usuarios-e-papeis.md)
- [Empresas, Lojas, Planos, Exportação e Encerramento](docs/runbooks/empresas-lojas-planos.md)
- [Firebase App Check](docs/refatoracao/runbook-app-check.md)

Documentação histórica da refatoração v1 → v2 em [`docs/refatoracao/`](docs/refatoracao/): diagnóstico, plano, modelo de dados v2, matriz de verificação, mapa de rastreabilidade, registro, relatório final e revisão de segurança.
