# Relatório final da refatoração v2

**Data:** 2026-12-31 (F15-T05.i, R-0270). Substitui o de 2026-12-18 (F10-T03), que dava como cumpridos cinco critérios que não estavam (AF-41); a versão antiga está no git (`git show c33dfb6:docs/refatoracao/05-relatorio-final.md`).
**Código:** branch `refactor/arquitetura`, com a F14 e a F15 até a T05.i. A produção continua na R11 `v2.0.3`; o que está aqui sai na R12 `v2.1.0` (F15-T06).
**Dados:** backup de produção `C:\Users\erick\crodiloja-backups\2026-12-31-f15-auditoria-final` (incremental, com os 2.368 documentos; só leitura; SHA-256 do manifesto `821db8a3dbb5…`).

## 1. Resultado

Dos 29 critérios da definição de pronto (plano §1), **24 estão cumpridos**, e cinco dependem do usuário:

| Critério | O que falta |
|---|---|
| DoD-01 e DoD-24 | A UAT nos tablets, na F15-T06 |
| DoD-08 | Ligar o App Check obrigatório, adiado pelo usuário em 2026-12-18 |
| DoD-20 | As respostas à Q-39 (contraste dos três botões principais) e o teste com leitor de tela, na UAT |
| DoD-25 | A resposta à Q-40 (quem lê o estoque de outra loja). Sem efeito enquanto houver uma loja só |

Também espera o usuário a Q-41, com os textos finais dos Termos e da Política de Privacidade.

## 2. Verificações executadas em 2026-12-31

| Verificação | Comando | Resultado |
|---|---|---|
| Formato dos dados | `audit:schema` | 1.932 documentos v2, 0 erros. Os 436 da raiz v1 continuam arquivados |
| Invariantes (§5.3) | `audit:invariantes` | 0 erros e 0 avisos (198 vendas, 182 produtos, 123 movimentos, 7 resumos) |
| Contadores e resumos | `audit:recalcular` | 0 diferentes do recálculo |
| Restauração completa | `ops:restaurar --tudo`, no emulador, com o backup `2026-12-30-f15-completo` | 2.368 de 2.368 documentos iguais, em 14 s |
| Qualidade e build | `verify` | 276 arquivos e 1.570 testes; lint, Prettier, tipos, camadas, caminhos, tamanho e estilos sem ocorrências; total de 489,42 kB com gzip (limite de 490) |
| Código morto | `knip` | 0 |
| Registro | `check:registro` | sequência, índice e citações íntegros |
| Segredos no histórico | `check:segredos -- --historico` | 240 commits varridos, 0 vazamentos |
| Regras do Firestore | `test:rules` | 17 arquivos, 279 testes, 100% das 6.001 expressões |
| Integração | `test:integracao` | 15 arquivos, 118 testes |
| Ponta a ponta | `test:e2e` | 116 testes aprovados |
| Migrações | `test:migracoes` | 12 testes |
| Vendas recalculadas | `test:golden` | 118 vendas, 0 diferenças |
| Cota do Spark | `ops:cota` | Projeção no pico: 39,2% das leituras, 10,0% das escritas e 0,3% do armazenamento. Consumo real nos últimos 7 dias: até 10,4% das leituras |
| Dependências | `npm audit --omit=dev` | 0 vulnerabilidades no que vai para o app. Nas ferramentas de desenvolvimento, 13 (3 altas, 0 críticas) |
| Lighthouse, celular | Build local, no emulador | Desempenho de 92 a 96 em 3 rodadas, acessibilidade 100 e boas práticas 100, na tela de login |

## 3. Critérios

| Critério | Situação | Evidência |
|---|---|---|
| **DoD-01** Checklist | **Espera a UAT** | [Matriz](04-matriz-verificacao.md): 222 itens, nenhum pendente. 110 com teste E2E, 6 só com teste de unidade ou integração e 106 com passo de UAT, que dependem da aprovação do usuário |
| **DoD-02** Dados no formato v2 | Cumprido | `audit:schema`: 0 erros |
| **DoD-03** Invariantes | Cumprido | `audit:invariantes`: 0 erros. Desde a R-0266, a auditoria também acusa referência órfã, valor desconhecido e coleção não declarada (AF-72) |
| **DoD-04** Fim do formato v1 no app | Cumprido | Formato de tela v1 removido na F13 (R-0213 a R-0219), com o código v1 só em `scripts/migrations/lib/v1/`; raiz v1 só leitura em produção (M015, R-0182) |
| **DoD-05** Backup e restauração | Cumprido | Backup completo, incremental e por empresa (R-0254); restauração completa de um backup de produção v2 ensaiada no emulador (R-0270) |
| **DoD-06** Regras | Cumprido | 17 arquivos, 279 testes, 100% das 6.001 expressões. O `delete` negado em cada coleção e o autor e a hora forjados têm teste (AF-80). A leitura do estoque entre lojas está no DoD-25 |
| **DoD-07** Contas | Cumprido | `ops:contas`: 3 contas; 2 membros ativos e o admin da plataforma; cadastro público desligado (R-0006) |
| **DoD-08** App Check obrigatório | **Adiado pelo usuário** | Em monitoramento na homologação e na produção (R-0175, R-0176); passos em [runbook-app-check.md](runbook-app-check.md) |
| **DoD-09** Cabeçalhos e segredos | Cumprido | Cabeçalhos conferidos na produção em 2026-12-31; gitleaks: 240 commits varridos, 0 vazamentos |
| **DoD-10** Auditoria no mesmo lote | Cumprido | Exigida pelas regras, e só com a entidade gravada no lote (`tests/rules/v2/conferencia.test.ts`, R-0202); autor e hora em `autoria.test.ts` |
| **DoD-11** Camadas e módulos | Cumprido | `check:dependencias`: 0 violações e 0 ciclos |
| **DoD-12** TypeScript estrito | Cumprido | `typecheck`, com `allowJs: false` |
| **DoD-13** Tamanho e estilo | Cumprido | `check:tamanho` e `check:estilos`: 0, com as listas de exceções vazias |
| **DoD-14** Lint e código morto | Cumprido | `lint:base` e `knip`: 0, sem a máscara do `publico/` (AF-34). O código usado só por testes saiu na R-0268, menos o que está reservado |
| **DoD-15** Cobertura e testes | Cumprido | Domínio puro com 97,95% de branches e 100% de linhas; piso de 95% em cada módulo (R-0253); contrato das portas em memória e no emulador (R-0252); integração e E2E acima |
| **DoD-16** JavaScript na abertura | Cumprido | Abertura com 141,59 kB com gzip (limite de 250) |
| **DoD-17** Cota até 40% | Cumprido, com pouca folga | 39,2% das leituras no pico da escala-alvo (300 vendas por dia), com o custo de cada fluxo medido no emulador (`tests/e2e/custoDeLeituras.spec.ts`, plano §10) |
| **DoD-18** Vender sem rede | Cumprido | `pdvSemRede.spec.ts` (vende e sincroniza sem duplicar) e `appInstalado.spec.ts` (o app instalado abre já logado, sem rede) |
| **DoD-19** PWA e Lighthouse | Cumprido | Desempenho de 92 a 96 em 3 rodadas, acessibilidade 100 e boas práticas 100, na tela de login |
| **DoD-20** Acessibilidade | **Falta a Q-39 e o leitor de tela** | axe em cada tela, aba e janela, nos dois temas, sem violação séria ou crítica; uso só com o teclado em cada seção (`acessibilidade`, `acessibilidadeDasJanelas` e `teclado.spec.ts`, R-0260). O axe não mede texto sobre degradê: o branco sobre azul-claro dos três botões principais fica abaixo do mínimo |
| **DoD-21** Commits no REGISTRO | Cumprido | `check:registro`: sequência, índice e citações íntegros |
| **DoD-22** MAPA | Cumprido | Cada destino conferido contra a árvore de arquivos (R-0261), e as funções citadas (R-0270) |
| **DoD-23** README e runbooks | Cumprido | Comandos e telas conferidos com o código (R-0267 e R-0270) |
| **DoD-24** Aceite nos tablets | **Espera o usuário** | [Roteiro](07-roteiro-uat-final.md), que a F15-T06 atualiza para a `v2.1.0` |
| **DoD-25** Isolamento | **Falta a Q-40** | Entre empresas: cumprido (`isolamento.test.ts`, `matriz.test.ts`, `fase8.spec.ts`; `check:caminhos` 0). Entre lojas da mesma empresa: cumprido, menos a leitura do estoque, que um membro de outra loja ainda consegue pelas regras. A tela já não mostra (R-0266) |
| **DoD-26** Expansões preparadas | Cumprido | `tests/extensao/` (`expansoes`, `edicaoV2`, `cancelamentoV2`, `estoqueMinimo` e `importacaoDePlanilha`) e testes de domínio |
| **DoD-27** Extensão sem editar módulos | Cumprido | O módulo de exemplo (`tests/extensao/extensao.test.tsx`) acrescenta seção, ação, recurso, coleção, contribuidor da venda, slot, assinante, alerta, promoção, relatório, provedor e etapa da cascata. Os outros registros são cobertos pelos testes da DoD-26. Os que nenhuma tela lê ainda estão na D-107 |
| **DoD-28** Assinatura e limites | Cumprido | Limite recusado pelas regras e pelo app em produto, depósito, foto, loja e membro (`tests/integracao/limites.test.ts`, `tests/e2e/limites.spec.ts`); a venda nunca é barrada; `audit:recalcular`: 0 diferenças |
| **DoD-29** Auditoria de conformidade | Cumprido | Auditoria nova e independente em 2026-12-30 (R-0262). Os 80 achados estão no [fechamento](08-auditoria-de-conformidade.md#7-fechamento-2026-12-31-f15-t05i-r-0270), cada um com a entrada e o teste ou a decisão. Os dois restos são a Q-40, e o leitor de tela com a Q-41 |

## 4. O que depende do usuário

1. **Q-39:** trocar o degradê azul-claro dos três botões principais pelos tokens do tema, para o texto branco ter contraste. Recomendação: trocar.
2. **Q-40:** quem lê o estoque de outra loja da mesma empresa. Recomendação: só quem tem papel nela, decidido antes de abrir a segunda loja.
3. **Q-41:** os textos finais dos Termos de Uso e da Política de Privacidade.
4. **R12 (F15-T06):** confirmar a publicação da `v2.1.0`, pelo protocolo do AGENTS.md §6, e fazer a UAT nos tablets.
5. **App Check obrigatório (DoD-08):** decidir quando ligar.
6. **Push da `main` e das tags, e visibilidade do repositório** (D-40): ver [06-revisao-seguranca.md](06-revisao-seguranca.md).
