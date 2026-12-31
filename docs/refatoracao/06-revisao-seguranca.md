# Revisão Completa de Segurança — Fase 10 (F10-T07, D-40)

**Data:** 2026-12-18
**Branch:** `refactor/arquitetura` (produção em `crodiloja-599eb`, homologação em `crodiloja-hml`)
**Escopo:** histórico Git, visibilidade do repositório, regras do Firestore (v2 + M015), autenticação, Firebase App Check, cabeçalhos HTTP do Hosting, vulnerabilidades de dependências (`npm audit`) e testes de tentativa de acesso entre empresas e entre lojas da mesma empresa.

> **Conferido de novo em 2026-12-31 (F15-T05.i, R-0270).** Os números das §1, §2, §4, §6 e §7 são os de hoje. Onde ajuda a comparar, os de 2026-12-18, a data da revisão, aparecem ao lado.

---

## 1. Histórico Git e Segredos (DoD-09, D-40)

- **Ferramenta:** `gitleaks 8.30.1` (SHA-256 verificado) via `npm run check:segredos -- --historico`, ativo também no pre-commit (`lefthook.yml`) e no CI (`.github/workflows/verify.yml`).
- **Resultado em 2026-12-31:** 240 commits varridos, 0 vazamentos (em 2026-12-18, 151 commits e 0 vazamentos).
- **Dados sensíveis fora do repositório:** backups em `C:\Users\erick\crodiloja-backups\`, sementes/emulador/golden/capturas em `C:\Users\erick\crodiloja-dados\` (fora do Git e do OneDrive). Nenhum e-mail completo de usuário, senha, chave privada ou token consta no repositório.
- **Variáveis públicas em `.env.production` e `.env.hml`:** contêm apenas identificadores públicos do Firebase Web App (`apiKey`, `projectId`, `appId`) e chaves públicas de site do reCAPTCHA Enterprise (`VITE_APP_CHECK_CHAVE_SITE`), concebidas pelo Google/Firebase para distribuição no frontend.
- **Recomendação sobre visibilidade do repositório (decisão do usuário na D-40):**
  - **Estado atual:** público no GitHub (`origin`), sem nenhum segredo ou dado sensível no histórico.
  - **Recomendação técnica:** **tornar o repositório privado** após o encerramento da refatoração caso o sistema passe a atender clientes pagantes (reduz exposição de regras de negócio internas, nomes de coleções e plano de arquitetura a terceiros). Caso o proprietário deseje mantê-lo público como portfólio, é seguro mantê-lo público porque 0 segredos/e-mails existem no histórico e toda autorização é garantida no servidor pelas regras do Firestore. **Decisão final: do usuário.**
  - **Endurecimento complementar recomendado (no Google Cloud Console):** restringir a chave de API Web do Firebase (`HTTP referrers`) aos domínios `crodiloja-599eb.web.app` / `crodiloja-599eb.firebaseapp.com` (produção) e `crodiloja-hml.web.app` / `crodiloja-hml.firebaseapp.com` (homologação).

---

## 2. Regras do Firestore e Isolamento Multiempresa / Multi-loja (DoD-06, DoD-25, DoD-28)

- **Fonte única:** `firestore.rules` (`1.584` linhas na branch, com a F14 e a F15; a produção ainda tem as da F12, até a R12) gerado automaticamente por `npm run rules:gerar` a partir dos esquemas Zod v2, ações declaradas e fragmentos `regras.rules` dos módulos.
- **Princípios verificados:**
  - Negação padrão em todo caminho não declarado.
  - Proibição total de exclusão definitiva (`delete` negado em 100% das coleções).
  - Isolamento por `Empresas/{empresaId}` e `Lojas/{lojaId}` validado pelo documento `Membros/{uid}` ativo e `permissoes` resolvidas (`permissoesCoerentes`).
  - Custo isolado em `ProdutosCustos` e `VendasCustos` (somente `custo.ver`; vendedor sempre negado).
  - Contadores (`Estoques`, `Resumos`, `Uso/atual`, `Uso/{AAAA-MM}`) amarrados atomicamente à auditoria da operação no mesmo lote (`ultimaOperacao`), impedindo adulteração de limites do plano.
  - Limites de acessos (`get`/`exists`/`getAfter`/`existsAfter`) respeitados estaticamente (`≤ 10` por documento, `≤ 20` por lote; o cabeçalho gerado do arquivo dá, no pior caso, `13/20` na venda e `17/20` no lote que cria ou encerra uma loja; a maior venda real usa `3` no emulador).
  - **M015 (F10-T01):** as 9 coleções da raiz v1 (`Categorias`, `Colecoes`, `Configuracoes`, `Depositos`, `Eventos`, `Produtos`, `Promocoes`, `RegrasPreco`, `Vendas`) passam a arquivo somente leitura exclusivamente para `ehAdmin()`, com escrita e exclusão negadas para todos (inclusive admin). Publicada em homologação e em produção em 2026-12-18 (R-0182).
- **Cobertura de testes (`npm run test:rules`):** **`17` arquivos, `279` testes aprovados, `100,0%` das `6.001` expressões avaliadas (`0` linhas nunca avaliadas)**, em 2026-12-31. Desde a F15-T05.i, os testes provam também que o `delete` é negado em cada coleção e que o autor e a hora não podem ser forjados (`autoria.test.ts`, AF-80). Na revisão de 2026-12-18, eram `7` arquivos, `187` testes e `5.218` expressões.

---

## 3. Tentativas de Acesso Indevido (Entre Empresas e Entre Lojas)

Verificadas tanto no nível de servidor (regras do Firestore) quanto ponta a ponta no app (E2E):

1. **Regras (`tests/rules/v2/isolamento.test.ts`, `matriz.test.ts`, `situacao.test.ts`, `equipeDaLoja.test.ts`, `autoria.test.ts`):**
   - Membro de outra empresa (`TITULAR_B`, `VENDEDOR_B`): **negado** em leitura e escrita de 100% das coleções da empresa A e de suas lojas.
   - Vendedor de outra loja da mesma empresa (`VENDEDOR_L2`): **negado** em leitura e escrita de todas as coleções da loja 1 (`Origens`, `RegrasPreco`, `Vendas`, `VendasCustos`, `Resumos`, `Configuracoes/*`). **Exceção em aberto (Q-40, AF-71):** o estoque é da empresa (D-58), e as regras ainda deixam um membro de outra loja ler os depósitos, os saldos e os movimentos. Sem efeito enquanto houver uma loja só; gravar o movimento de outra loja já é negado (R-0266).
   - Conta sem empresa (`SEM_EMPRESA`), membro inativo (`INATIVO`) e não autenticado (`null`): **negados** em toda empresa e na raiz arquivada (M015).
   - Coleções reservadas (`Clientes`, `Fornecedores`, `Lancamentos`, `Papeis`, `Inventarios`, `Caixas`): **negadas** até para `titular` e `admin`.
   - Empresa `suspensa` / loja `encerrada`: somente leitura; empresa `encerrada`: apenas `admin`.
   - `Membros` por `collectionGroup`: cada conta lê somente documentos cujo `uid == request.auth.uid`.
2. **E2E (`tests/e2e/fase8.spec.ts` e `tests/e2e/shell.spec.ts`):**
   - Nova empresa começa vazia, opera ponta a ponta e não enxerga nada da Crodiloja; vendedor da 2ª loja vê o catálogo mas não as vendas da 1ª loja; troca de conta limpa IndexedDB e chaves locais do aparelho (`SHELL-31`).

---

## 4. Autenticação (`crodiloja-599eb`) (DoD-07)

Verificação somente leitura via `npm run ops:contas` em 2026-12-31, com o mesmo resultado de 2026-12-18:

| Conta | UID | Situação | Claim | Papel na empresa `crodiloja` |
|---|---|---|---|---|
| `mar…` | `Lul5uQ…` | Ativa | — | `titular` |
| `cro…` | `fnJCZr…` | Ativa | — | `gerente` (empresa) |
| `eri…` | `wItVVP…` | Ativa | `plataformaAdmin: true` | Admin da plataforma (sem vínculo de membro) |

- Conta desconhecida `fir…` (`BjmRm6OV…`): **excluída definitivamente** em produção (R-0165).
- Cadastro público de contas: **desligado** em produção (R-0006).
- Proteção contra exclusão do banco Firestore: **ligada** (R-0006).

---

## 5. Firebase App Check (F8-T04 / DoD-08)

- **Estado atual:** SDK `@firebase/app-check` com `ReCaptchaEnterpriseProvider` configurado e publicado em homologação (`a659f4fdbc54663d`) e produção (`f8bf8f0fb5156a01`, R-0175/R-0176), com TTL de 1 dia, operando em **modo de monitoramento**.
- **Aplicação obrigatória (*Enforce*):** **adiada por decisão explícita do usuário em 2026-12-18** até a conclusão da janela de observação de 1–2 semanas de tráfego verificado dos tablets no Firebase Console, conforme [runbook-app-check.md](runbook-app-check.md).

---

## 6. Cabeçalhos de Segurança do Hosting (DoD-09)

Conferidos por teste unitário (`tests/unidade/cabecalhosDeSeguranca.test.ts`) e por requisição `HEAD` somente leitura em `https://crodiloja-599eb.web.app/` (2026-12-31, com o mesmo resultado de 2026-12-18):

| Cabeçalho | Valor ativo em produção | Status |
|---|---|---|
| `Content-Security-Policy` | `default-src 'self'; script-src 'self' https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/; ... worker-src 'self'; manifest-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'` (sem `'unsafe-inline'` em `script-src`, sem Google Fonts) | OK |
| `Strict-Transport-Security` | `max-age=31556926; includeSubDomains; preload` | OK |
| `X-Content-Type-Options` | `nosniff` | OK |
| `X-Frame-Options` | `DENY` | OK |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | OK |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=()` | OK |
| `Cache-Control` (`/` e rotas) | `no-cache` (`immutable` de 1 ano em `/assets/**`) | OK |

---

## 7. Dependências (`npm audit`)

- **Antes da revisão F10-T07:** `39` vulnerabilidades (`22 moderate, 14 high, 3 critical`), incluindo `6` em dependências de produção (`firebase`/`@grpc/grpc-js`, `websocket-driver` crítica e `re2js` alta) e RCE crítica no servidor dev do `vite`.
- **Remediação aplicada:** `npm audit fix` (atualizações não-disruptivas em `package-lock.json`, atualizando `firebase` para `13.5.1`, `vite` para patch seguro, `cross-spawn`, `undici`, `ws`, etc.), validado com `npm run verify`, `test:rules`, `test:integracao` e `test:e2e`.
- **Estado após remediação:**
  - **Dependências de produção (`npm audit --omit=dev`):** **`0` vulnerabilidades** (`found 0 vulnerabilities`).
  - **Dependências de desenvolvimento (`npm audit` total):** `17` vulnerabilidades residuais (`16 moderate, 1 high`, **`0 critical`**), exclusivamente em ferramentas locais/build (`firebase-tools@15.x` → `minimatch`/`uuid`/`tar`, e `workbox-build` → `glob`/`minimatch`), cujo fix exige upgrade major `firebase-tools@16` (breaking change). Nenhuma dessas bibliotecas vai para o bundle de produção nem executa com entrada não confiável em runtime.
- **Em 2026-12-31 (R-0270):** 0 vulnerabilidades nas dependências de produção, e 13 nas de desenvolvimento (10 moderadas, 3 altas, 0 críticas), que vêm do `firebase-tools` e do `vite-plugin-pwa`.
- **Ação futura sugerida (fora do escopo da F10):** planejar upgrade de `firebase-tools` para `16.x` em tarefa própria após validar compatibilidade da CLI com os scripts de `scripts/ops/` e emulador.
