# Matriz de verificação

Liga cada item do checklist de regressão (diagnóstico §9) ao que o verifica: um teste E2E de caracterização, um passo de teste de aceitação (UAT) ou "pendente". Criada na F0-T12 (R-0027) e atualizada por toda tarefa que mexer num item (AGENTS.md §3, item 4).

Montada na F0-T12 a partir das marcas `@ID` nos títulos dos testes de `tests/e2e/`. Quem muda um teste ou um item atualiza as linhas tocadas no mesmo commit.

## Resumo

- Itens: 210 (os 203 do inventário original, o SHELL-27, o DADOS-09, o SHELL-28, o SHELL-29, o SHELL-30, o SHELL-31 e o SHELL-32).
- Com teste E2E: 91. Só com passo de UAT: 114. Pendentes: 0.
- Os testes rodam com `npm run test:e2e`: o build de produção (modo `emulator`) servido pelo `vite preview`, num emulador próprio, com os dados sintéticos de `tests/e2e/suporte/dados.ts`, recarregados antes de cada teste.
- Caracterização (D-18): os testes descrevem o comportamento de hoje, inclusive os bugs. Nenhum caso existente é alterado ou apagado sem uma decisão ou um bug que o justifique (AGENTS.md §2, regra 6, e §9).

## Bugs e decisões com teste de caracterização

Cada hotfix da F1 inverte o teste do seu bug: o teste passa a exigir o comportamento certo, no mesmo commit (plano §7, F1).

| Bug ou decisão | Teste | Tarefa que inverte |
|---|---|---|
| A5 (origem volta para a 1ª) | `shell.spec.ts` › [A5 corrigido] … | F1-T03: invertido (R-0034) |
| A7 (seed automático de promoções) | `regras.spec.ts` › [A7 corrigido] … | F1-T02: invertido (R-0031) |
| A8 (Enter salva a venda na edição) | `vendas.spec.ts` › [A8 corrigido] … | F1-T04: invertido (R-0035) |
| M1 (cancelamento estorna em dobro) | `vendas.spec.ts` › [M1 corrigido] … (2 casos: dois aparelhos e botão travado) | F1-T06: invertido (R-0036) |
| M5 (rótulo "PIX (R$ undefined)") | `pdv.spec.ts` › pix com desconto … [M5 corrigido] | F1-T07: invertido (R-0032) |
| M7 (trocar de aba perde carrinho, filtros e formulários) | `pdv.spec.ts` › o carrinho sobrevive à troca de aba e ao recarregamento; `shell.spec.ts` › [M7 corrigido] trocar de seção não perde o filtro digitado em Produtos | F4-T01.d e F4-T02.b: testes novos (R-0077, R-0079) |
| M15 (origem e depósito salvos sem validação) | `shell.spec.ts` › [M15 corrigido] origem salva … e `produtos.spec.ts` › [M15 corrigido] depósito salvo …; unidade: `src/plataforma/ui/dados/selecao.test.ts` e `src/app/composicao.test.ts` | F4-T01.b: teste novo (R-0076) |
| M9 (ReferenceError em "Limpar filtros") | `produtos.spec.ts` › [M9 corrigido] … | F1-T05: invertido (R-0037) |
| M13 (1ª categoria e coleção pré-selecionadas) | `produtos.spec.ts` › cadastrar … [BUG M13] | F7-T09 |
| M8 (erro de listener vira lista vazia em silêncio) | `shell.spec.ts` › [M8 corrigido] … e `src/app/colecoesDaSessao.test.ts` (unidade; até o R-0074, `src/services/firestoreService.test.ts`) | F1-T08: teste novo (R-0033) |
| M20 (dois `confirmDialog` seguidos deixam o 1º pendente) | unidade: `src/plataforma/ui/componentes/ConfirmDialog.test.tsx` (até o R-0102, `src/components/Common/ConfirmModal.test.tsx`) › [M20 corrigido] … e `src/plataforma/ui/confirmacao/fila.test.ts` | F4-T03.a: teste novo (R-0082) |
| M21 ("Carregar Produtos de Teste") | `regras.spec.ts` › [M21 corrigido] … | F1-T02: invertido (R-0031) |
| M10 (itens postos durante "Gravando..." apagados depois do `await`) | unidade: `src/modulos/vendas/ui/pdv/useFinalizarVenda.test.tsx` › [M10] o que entra durante a gravação fica no carrinho …, `src/modulos/vendas/dominio/checkout/checkout.test.ts` › [M10] (`descartarVendaEnviada`) e `src/modulos/vendas/ui/pdv/carrinho/CarrinhoDaVenda.test.tsx` › gravando … trava o carrinho todo | F5-T03.b1: teste novo (R-0109) |
| M12 (formulário reiniciado pelos snapshots) | unidade: `src/modulos/vendas/ui/historico/editar/EditarVendaModal.test.tsx` › [M12] uma venda nova da lista (mesma chave) não apaga o que está sendo editado; `src/modulos/precificacao/ui/precos/regra/RegraFormModal.test.tsx`, `src/modulos/promocoes/ui/promocoes/AbaDePromocoes.test.tsx` e `src/modulos/pagamentos/ui/formas/AbaDeFormas.test.tsx` › M12 | F5-T04.b: corrigido na edição de venda (R-0111); F5-T06: corrigido na regra de preço, na promoção e nas formas de pagamento (R-0115; `RegraFormModal.test.tsx` › M12, `AbaDePromocoes.test.tsx` › M12, `AbaDeFormas.test.tsx` › M12) |
| M6 (desconto manual sobrescrito) [DECIDIR] | `pdv.spec.ts` › o desconto manual é sobrescrito … | F7-T01 e F7-T02 (D-09) |

O M8 ganhou na F1-T08 (R-0033) um teste E2E com uma conta fora das regras de contenção, que faz os 9 listeners falharem sem mexer nas regras do emulador, e um teste de unidade dos 9 `subscribe*` com o Firestore simulado. O estado de carregamento continua faltando (F3-T03): os testes esperam os dados antes de agir, porque a tela vazia aparece também durante o carregamento.

## Passos de UAT

Executados pelo usuário nos tablets, na homologação. Cada passo precisa da sua aprovação para valer como cobertura (plano §1, DoD-01).

| Passo | O que conferir | Itens |
|---|---|---|
| UAT-01 | Layout e gestos: tablet em retrato e paisagem, celular deitado (altura ≤ 550) e janela de 1280 px. Conferir painel lateral, barra inferior e bottom sheet, layout compacto, header que se esconde e reaparece, e o carregamento inicial. | SHELL-01, SHELL-09, SHELL-11, SHELL-12, SHELL-20, SHELL-21, PDVCAT-05, PDVCAT-12, PDVVEN-30, PDVVEN-31, PDVVEN-32, PDVVEN-33, PDVVEN-34, PDVVEN-35 |
| UAT-02 | Componentes comuns: ESC, fundo e X no Confirm; toasts empilhados e fixos; MultiSelect com busca (mais de 5 opções), "Marcar todas", X e clique fora. | COMUM-03, COMUM-04, COMUM-05, COMUM-06, COMUM-07, COMUM-08, COMUM-09, COMUM-10, COMUM-11, COMUM-12 |
| UAT-03 | PDV, detalhes do catálogo e do carrinho: ordem dos chips por vendas de 6 meses, foto e lightbox, botão "−" no card, preço riscado, badges do cabeçalho, cores das formas, "Gravando..." e o que se mantém depois da venda. | PDVCAT-04, PDVCAT-10, PDVCAT-13, PDVCAT-14, PDVCAT-15, PDVCAT-16, PDVVEN-02, PDVVEN-07, PDVVEN-18, PDVVEN-22, PDVVEN-29 |
| UAT-04 | PDV, falhas: vender sem nenhuma origem cadastrada (aviso) e com a rede cortada (desde o R-0065, a venda é aceita na hora, sai do carrinho e sobe quando a rede volta; R-0117). | PDVVEN-21, PDVVEN-28 |
| UAT-05 | Vendas, lista: filtros de categoria e coleção (com "Sem categoria"), estados vazios, card completo (data, badges, itens, desconto e taxa), preço "sem regra", botão Editar e formato da moeda. | VENHIS-03, VENHIS-08, VENHIS-09, VENHIS-10, VENHIS-11, VENHIS-13 |
| UAT-06 | Edição de venda: select de origem, formas, −/+ e preço do item, remover item, desconto com "Zerar", totais e lucro, prévia de estoque e as duas validações. | VENEDI-02, VENEDI-03, VENEDI-05, VENEDI-07, VENEDI-08, VENEDI-09, VENEDI-10, VENEDI-11 |
| UAT-07 | Origens (modal): a lista rola a partir de 280 px de altura. Desde o R-0107, o resto do modal (depósito por linha, renomear, excluir e o rascunho) tem E2E e teste de unidade. | ORIG-02 |
| UAT-08 | Produtos: busca, filtros, "Organizar", badges, lucro %, miniatura, estoque legado com cores, editar (com foto WebP) e excluir. | PROD-04, PROD-05, PROD-06, PROD-07, PROD-08, PROD-09, PROD-10, PROD-11, PROD-12, PROD-14, PROD-16, PROD-17 |
| UAT-09 | Estoque: "Gerenciar Depósitos", KPIs, filtros rápidos e suas contagens, "Definir X", e a reposição em lote completa. | EST-02, EST-03, EST-04, EST-05, EST-09, EST-10, EST-11, EST-12, EST-13 |
| UAT-10 | Categorias, coleções e depósitos: busca e contagem, renomear, excluir com aviso de produtos, e o modal de depósitos (criar, padrão, vínculo de origens, excluir). | TAXDEP-02, TAXDEP-03, TAXDEP-04, TAXDEP-05, TAXDEP-06, TAXDEP-07 |
| UAT-11 | Regras de preço: botões do cabeçalho, KPIs, cards, modal da regra (4 abas, validações, salvar), aba de promoções e o modal de promoção completo. | REGRA-03, REGRA-04, REGRA-05, REGRA-06, REGRA-07, REGRA-08, REGRA-09, REGRA-10, REGRA-11, REGRA-12, REGRA-13, REGRA-14, REGRA-15, REGRA-16, REGRA-17, REGRA-18, REGRA-19, REGRA-21, REGRA-23, REGRA-24, REGRA-25, REGRA-26, REGRA-27, REGRA-28, REGRA-29, REGRA-31, DADOS-05 |
| UAT-12 | Shell: logout e troca de usuário encerram os listeners; o modal de origens fica montado; login com e-mail com espaços; mostrar/ocultar senha e "Entrando...". | SHELL-03, SHELL-13, SHELL-22, SHELL-25 |

## Itens

| Item | Comportamento | Coberto por |
|---|---|---|
| SHELL-01 | Enquanto o onAuthStateChanged não responde, aparece a tela "Carregando Crodiloja..."… Desde o R-0074, também enquanto a sessão da conta abre (participações). | UAT-01 (passo a aprovar); `src/app/composicao.test.ts` (abrir a sessão) |
| SHELL-02 | Sem usuário, renderiza o LoginScreen (recebe theme e toggleTheme). | E2E: `abre-no-emulador.spec.ts` › sem usuário, o app abre na tela de login conectado ao emulador |
| SHELL-03 | Após o login, abre os 9 listeners. Eles são cancelados no logout ou na troca de usuário. Desde o R-0074, abrem depois que a sessão da conta abre. | UAT-12 (passo a aprovar); E2E inteiro (todas as telas dependem dos listeners); `src/app/colecoesDaSessao.test.ts` (um listener por coleção, cancelados juntos) |
| SHELL-04 | Se nenhuma origem estiver selecionada, seleciona a 1ª (ordem A-Z); mudanças nas origens mantêm a escolhida (F1-T03)… | E2E: `shell.spec.ts` › origem atual: 1ª em A-Z, troca pela barra e fica salva no aparelho<br>`shell.spec.ts` › [A5 corrigido] numa sessão que começou sem origem salva, mudanças nas origens mantêm a escolhida; `src/plataforma/ui/dados/selecao.test.ts` (F4-T01.b) |
| SHELL-05 | A origem atual fica salva no aparelho, na chave da sessão desde a F4-T01.b (antes, `crodiloja_event_id`); id inválido → 1ª em A-Z (M15).… | E2E: `shell.spec.ts` › origem atual: 1ª em A-Z, troca pela barra e fica salva no aparelho; `shell.spec.ts` › [M15 corrigido] … e › a origem salva no aparelho antes da F4 passa para a chave da sessão |
| SHELL-06 | Padrão light, salvo em localStorage.crodiloja_theme. | E2E: `shell.spec.ts` › tema claro por padrão, alternância salva no aparelho; unidade: `src/app/providers/tema.test.tsx` (F4-T03.b) |
| SHELL-07 | Aplicado em <html data-theme> por um script anti-flash no index.html e também pelo App. | E2E: `shell.spec.ts` › tema claro por padrão, alternância salva no aparelho; unidade: `src/app/providers/tema.test.tsx` (F4-T03.b) |
| SHELL-08 | Toggle Sol/Lua no Navbar e no Login, com tooltip "Mudar para Modo Claro/Escuro". | E2E: `shell.spec.ts` › tema claro por padrão, alternância salva no aparelho |
| SHELL-09 | Logo invertido no tema escuro (.crodiloja-logo). | UAT-01 (passo a aprovar) |
| SHELL-10 | Abas pdv (padrão, não persistida), vendas, produtos e regras. Trocar de aba zera o… | E2E: `shell.spec.ts` › abas e versão na barra; `pdv.spec.ts` › o carrinho sobrevive à troca de aba e ao recarregamento (F4-T01.d); `shell.spec.ts` › [F4-T02] a seção fica na URL… e [F4-T02] sem login, qualquer caminho leva ao login… (F4-T02.a); [M7 corrigido] trocar de seção não perde o filtro… (F4-T02.b); [F4-T02] abas internas de Produtos e Preços na URL… (F4-T02.c) |
| SHELL-11 | Layout com 100dvh, em coluna e overflow: hidden. | UAT-01 (passo a aprovar) |
| SHELL-12 | O header só se esconde automaticamente com celular deitado (innerW>innerH &&… | UAT-01 (passo a aprovar) |
| SHELL-13 | O EventosModal fica sempre montado (desde o R-0107, o `OrigensModal` monta só aberto, com o rascunho na sessão: ORIG-06). Toast e Confirm só existem no ramo autenticado. | UAT-12 (passo a aprovar) |
| SHELL-14 | index.html: lang pt-BR, zoom desativado, viewport-fit=cover, título "Crodiloja - PDV… | E2E: `shell.spec.ts` › index.html: idioma, título e versão no login |
| SHELL-15 | Logo + "Crodiloja". | E2E: `shell.spec.ts` › abas e versão na barra |
| SHELL-16 | Select "Origem:" ordenado. Troca sem confirmação, mesmo com carrinho aberto. | E2E: `pdv.spec.ts` › trocar a origem recalcula o preço do carrinho pela regra<br>`shell.spec.ts` › origem atual: 1ª em A-Z, troca pela barra e fica salva no aparelho |
| SHELL-17 | "+ Criar 1ª Origem" quando não há origens. Botão "+" ("Adicionar nova origem") que… | E2E: `regras.spec.ts` › origens: criar seleciona a nova |
| SHELL-18 | 4 abas (PDV, Vendas, Produtos, Regras de Preço), com estilo de aba ativa. | E2E: `shell.spec.ts` › abas e versão na barra; [F4-T02] a seção fica na URL… (F4-T02.a) |
| SHELL-19 | Logout com tooltip "Sair (email)" e confirmDialog ("Sair do Sistema", "Deseja… | E2E: `shell.spec.ts` › logout pede confirmação |
| SHELL-20 | Oculta com isHeaderHidden: maxHeight 0, opacity 0, translateY(-100%), transição de 0,28 s. | UAT-01 (passo a aprovar); unidade: `useAutoOcultarCabecalho.test.tsx` (rolagem, dedo e roda; F5-T03.a, R-0108); visual: `pdv-cabecalho-oculto` |
| SHELL-21 | Sticky com z-index 40. Com altura ≤520 px em paisagem, o padding é compactado (index.css). | UAT-01 (passo a aprovar) |
| SHELL-22 | signInWithEmailAndPassword(email.trim(), senha). | UAT-12 (passo a aprovar)<br>unidade: `src/plataforma/infra/auth/autenticacao.test.ts` |
| SHELL-23 | Campos vazios: "Por favor, preencha o e-mail e a senha." | E2E: `shell.spec.ts` › mensagens de erro do login; unidade: `TelaDeLogin.test.tsx` (F5-T02.d, R-0106) |
| SHELL-24 | Mensagens de erro: | E2E: `shell.spec.ts` › mensagens de erro do login<br>unidade: `src/plataforma/infra/auth/autenticacao.test.ts` › mensagemDoLogin |
| SHELL-25 | Mostrar/ocultar senha. Botão "Entrando..." com opacidade 0,7. | unidade: `TelaDeLogin.test.tsx` (mostrar e ocultar, "Entrando..." travado; F5-T02.d, R-0106); UAT-12 (passo a aprovar) |
| SHELL-26 | Não existe recuperação de senha nem cadastro. | E2E: `shell.spec.ts` › index.html: idioma, título e versão no login |
| SHELL-27 | A versão do app (v<versão>+<SHA>, com .mod em build não commitado) aparece no rodapé… | E2E: `shell.spec.ts` › index.html: idioma, título e versão no login<br>`shell.spec.ts` › abas e versão na barra |
| SHELL-28 | Um erro de render numa seção fica nela: aviso com "Tentar de novo"; barra e outras seções seguem… | unidade: `src/app/gates/ErrorBoundary.test.tsx` (F4-T03.c) |
| SHELL-29 | Com rede e versão do app menor que Sistema/app.versaoMinimaApp: "Atualização necessária" e "Atualizar agora"… | unidade: `src/app/gates/VersionGate.test.tsx` e `src/plataforma/aplicacao/sistema.test.ts` (F4-T03.d) |
| SHELL-30 | Conta sem loja: "Sem acesso" e "Sair", sem ler dados; várias lojas: `/escolher`, com a última lembrada; uma só: entra direto… | E2E: `shell.spec.ts` › [F4-T06] conta sem participação<br>Unidade: `src/app/gates/EmpresaLojaGate.test.tsx`, `src/app/gates/entrada.test.ts`, `src/plataforma/aplicacao/participacoes.test.ts` e `tests/unidade/participacoes.test.ts` (F4-T06.a) |
| SHELL-31 | Sair espera os envios pendentes (sem rede: aviso e a conta fica); outra conta no aparelho: cache e chaves da anterior apagados antes de ler… | E2E: `pdv.spec.ts` › sem rede › [F4-T06] sair espera os envios pendentes<br>Unidade: `src/plataforma/aplicacao/aparelho.test.ts` e `src/plataforma/infra/firebase/cacheDoAparelho.test.ts` (F4-T06.b) |
| SHELL-32 | O login não baixa o banco nem as seções; depois dele, as seções abrem sem rede; carga que falha recarrega uma vez por versão… | E2E: `shell.spec.ts` › [F4-T04] o login não baixa o Firestore nem as seções e › [F4-T04] uma seção que falha ao carregar recarrega a página uma vez<br>Unidade: `src/app/recarga.test.ts`<br>Build: `npm run check:bundle` (`.size-limit.mjs`: abertura, depois do login e cada seção) (F4-T04) |
| COMUM-01 | await confirmDialog({title, message, confirmText, cancelText, danger}) devolve um… | E2E: `shell.spec.ts` › logout pede confirmação; unidade: `ConfirmDialog.test.tsx` (F4-T03.a; F5-T02.a, R-0103) |
| COMUM-02 | Valores padrão: "Confirmação", "Tem certeza que deseja prosseguir?", "Confirmar",… | E2E: `shell.spec.ts` › logout pede confirmação |
| COMUM-03 | ESC, clique no fundo e X cancelam. Confirmar tem autoFocus, então Enter confirma. | unidade: `ConfirmDialog.test.tsx` (ESC, fundo, X e o foco no confirmar; F5-T02.a, R-0103); UAT-02 (passo a aprovar) |
| COMUM-04 | Usa white-space: pre-line. Ícone AlertTriangle ou HelpCircle. Se não estiver montado,… | UAT-02 (passo a aprovar) |
| COMUM-05 | Métodos toast.success, error, warning e info(msg, duration), com durações padrão de… | UAT-02 (passo a aprovar) |
| COMUM-06 | Pilha no topo central, largura 90% com máximo de 440 px, z-index 9999, sem limite de… | UAT-02 (passo a aprovar) |
| COMUM-07 | Gatilho mostra o placeholder, o nome do item, "1 {singular}" ou "N {plural}", com… | unidade: `MultiSelect.test.tsx` (F5-T02.c, R-0105); UAT-02 (passo a aprovar) |
| COMUM-08 | X dentro do gatilho limpa a seleção. Seta gira ao abrir. | unidade: `MultiSelect.test.tsx` (F5-T02.c, R-0105); UAT-02 (passo a aprovar) |
| COMUM-09 | Clique fora fecha. | unidade: `MultiSelect.test.tsx` (F5-T02.c, R-0105); UAT-02 (passo a aprovar) |
| COMUM-10 | Busca interna só com mais de 5 opções. A busca persiste ao fechar. | unidade: `MultiSelect.test.tsx` (F5-T02.c, R-0105); UAT-02 (passo a aprovar) |
| COMUM-11 | allLabel limpa a seleção (vazio significa todos). "Marcar todas" ignora a busca. | unidade: `MultiSelect.test.tsx` (F5-T02.c, R-0105); UAT-02 (passo a aprovar) |
| COMUM-12 | Checkbox visual. count é opcional. | unidade: `MultiSelect.test.tsx` (F5-T02.c, R-0105); UAT-02 (passo a aprovar) |
| PDVCAT-01 | Só exibe produtos com ativo !== false. | E2E: `pdv.spec.ts` › mostra só ativos, agrupados por categoria em A-Z, com "Outros" no fim; unidade: `PainelDoCatalogo.test.tsx` (só ativos; F5-T03.a, R-0108) |
| PDVCAT-02 | Busca por nome com lowercase, trim e includes. Não ignora acentos, não tem debounce.… | E2E: `pdv.spec.ts` › busca por nome e filtro por categoria; unidade: `PainelDoCatalogo.test.tsx` (busca; F5-T03.a, R-0108) |
| PDVCAT-03 | Chips de categoria com multisseleção. "Todos (N ativos)" limpa a seleção. Chip… | E2E: `pdv.spec.ts` › busca por nome e filtro por categoria; unidade: `PainelDoCatalogo.test.tsx` (várias categorias e "Todos"; F5-T03.a, R-0108) |
| PDVCAT-04 | Chips e grupos são ordenados por quantidade vendida nos últimos 6 meses, com desempate… | UAT-03 (passo a aprovar); unidade: `PainelDoCatalogo.test.tsx` (ordem e títulos pelas vendas de 6 meses; F5-T03.a, R-0108) |
| PDVCAT-05 | "Ver todas" / "Recolher": recolhido é 1 linha com scroll horizontal; expandido quebra… | UAT-01 (passo a aprovar); unidade: `PainelDoCatalogo.test.tsx` ("Ver todas" e "Recolher"; F5-T03.a, R-0108); visual: `pdv-categorias-abertas` |
| PDVCAT-06 | Grupos por categoria com cabeçalho "Nome:" e "N item/itens". Produtos em ordem A-Z. | E2E: `pdv.spec.ts` › mostra só ativos, agrupados por categoria em A-Z, com "Outros" no fim; unidade: `PainelDoCatalogo.test.tsx` (grupos e "N item/itens"; F5-T03.a, R-0108) |
| PDVCAT-07 | Grupo "Outros" para produto sem categoria ou com categoria excluída. Só aparece sem… | E2E: `pdv.spec.ts` › mostra só ativos, agrupados por categoria em A-Z, com "Outros" no fim; unidade: `PainelDoCatalogo.test.tsx` ("Outros" só sem filtro; F5-T03.a, R-0108) |
| PDVCAT-08 | Sem produtos: "Nenhum produto cadastrado ainda" e "Ir para Cadastro de Produtos"; sem seed (F1-T02)… | E2E: `regras.spec.ts` › [M21 corrigido] PDV vazio só leva ao cadastro de produtos; unidade: `PainelDoCatalogo.test.tsx` (o convite ao cadastro; F5-T03.a, R-0108); unidade: `src/modulos/vendas/ui/pdv/TelaDoPdv.test.tsx` (o convite leva à seção de produtos; F5-T03.b2, R-0110) |
| PDVCAT-09 | Sem resultado no filtro: "Nenhum produto encontrado para o filtro selecionado." | E2E: `pdv.spec.ts` › busca por nome e filtro por categoria; unidade: `PainelDoCatalogo.test.tsx` (o aviso; F5-T03.a, R-0108) |
| PDVCAT-10 | Clique adiciona 1 unidade. Ao pressionar, escala para 0,98. | UAT-03 (passo a aprovar); unidade: `PainelDoCatalogo.test.tsx` (tocar no card ou no "+"; F5-T03.a, R-0108) |
| PDVCAT-11 | Borda primária quando o produto já está no carrinho, com badge de quantidade. | E2E: `pdv.spec.ts` › soma, diminui, remove e limpa sem confirmação; unidade: `PainelDoCatalogo.test.tsx` (a quantidade no card; F5-T03.a, R-0108) |
| PDVCAT-12 | Nome cortado em 2 linhas, com title. Grade minmax(180px), altura mínima de 130. | UAT-01 (passo a aprovar); visual: `pdv-*`; unidade: `useAutoOcultarCabecalho.test.tsx` (F5-T03.a, R-0108) |
| PDVCAT-13 | Foto vem de fotoUrl, foto, imagemUrl ou imagem. Miniatura de 56 px com lazy. | UAT-03 (passo a aprovar); unidade: `PainelDoCatalogo.test.tsx` (a foto do `fotoUrl`; F5-T03.a, R-0108) |
| PDVCAT-14 | Botão "−" aparece quando a quantidade é maior que 0 (com stopPropagation). O "+" é só… (desde o R-0108, o "+" é um botão com nome, para o teclado; o toque nele continua sendo o toque no card) | UAT-03 (passo a aprovar); unidade: `PainelDoCatalogo.test.tsx` (o "−" sem adicionar; F5-T03.a, R-0108) |
| PDVCAT-15 | Mostra o preço efetivo da regra. O preço de tabela aparece riscado sempre que for… | UAT-03 (passo a aprovar); unidade: `PainelDoCatalogo.test.tsx` (preço da regra e o de tabela riscado; F5-T03.a, R-0108) |
| PDVCAT-16 | Fecha com clique fora, X ou ESC. Mostra o nome e a imagem com no máximo 65vh. | UAT-03 (passo a aprovar); unidade: `PainelDoCatalogo.test.tsx` (foto ampliada e "Fechar"; F5-T03.a, R-0108) |
| PDVVEN-01 | addToCart: se o item já existe, soma 1 e recalcula o preço da linha. Se não existe,… | E2E: `pdv.spec.ts` › soma, diminui, remove e limpa sem confirmação; `pdv.spec.ts` › o carrinho sobrevive …; unidade: `src/modulos/vendas/ui/carrinho.test.ts` |
| PDVVEN-02 | Não verifica estoque nem mostra estoque no PDV. [DECIDIR] | UAT-03 (passo a aprovar) |
| PDVVEN-03 | updateQuantity ±1. Com quantidade ≤ 0, remove a linha. Não recalcula o preço. | E2E: `pdv.spec.ts` › soma, diminui, remove e limpa sem confirmação; unidade: `src/modulos/vendas/ui/pdv/carrinho/CarrinhoDaVenda.test.tsx` (− e +; F5-T03.b1, R-0109) |
| PDVVEN-04 | Troca da regra ou da origem recalcula o preço do carrinho todo. | E2E: `pdv.spec.ts` › trocar a origem recalcula o preço do carrinho pela regra |
| PDVVEN-05 | "Limpar" sem confirmação zera carrinho, desconto e refs. | E2E: `pdv.spec.ts` › soma, diminui, remove e limpa sem confirmação; unidade: `src/modulos/vendas/ui/pdv/carrinho/CarrinhoDaVenda.test.tsx` (limpar; F5-T03.b1, R-0109) |
| PDVVEN-06 | Linha do item: nome, "R$ x cada", botões −/qtd/+ de 32 px e subtotal. | E2E: `pdv.spec.ts` › soma, diminui, remove e limpa sem confirmação; unidade: `src/modulos/vendas/ui/pdv/carrinho/CarrinhoDaVenda.test.tsx` (linha do item; F5-T03.b1, R-0109) |
| PDVVEN-07 | Cabeçalho: "Venda Atual" com total de unidades, badge do depósito (se a origem tiver… | UAT-03 (passo a aprovar); unidade: `src/modulos/vendas/ui/pdv/carrinho/CarrinhoDaVenda.test.tsx` (unidades, depósito e regra; F5-T03.b1, R-0109) |
| PDVVEN-08 | Carrinho vazio: "Carrinho vazio" e "Toque nos produtos ao lado para adicionar à venda… | E2E: `pdv.spec.ts` › soma, diminui, remove e limpa sem confirmação; unidade: `src/modulos/vendas/ui/pdv/carrinho/CarrinhoDaVenda.test.tsx` (vazio; F5-T03.b1, R-0109) |
| PDVVEN-09 | Regra ativa: a primeira com origemId ou eventoId igual à origem atual e ativo !== false. | E2E: `pdv.spec.ts` › trocar a origem recalcula o preço do carrinho pela regra<br>`pdv.spec.ts` › regra da origem, promoção por lote e desconto do dinheiro (formato antigo) se acumulam |
| PDVVEN-10 | Prioridade de preço: produto > coleção > categoria > tabela. Aceita valor ≥ 0. | E2E: `pdv.spec.ts` › trocar a origem recalcula o preço do carrinho pela regra<br>`pdv.spec.ts` › regra da origem, promoção por lote e desconto do dinheiro (formato antigo) se acumulam |
| PDVVEN-11 | Promoções (motor no service): | E2E: `pdv.spec.ts` › regra da origem, promoção por lote e desconto do dinheiro (formato antigo) se acumulam |
| PDVVEN-12 | Desconto da forma de pagamento: lê cfg.desconto // cfg (formato novo ou antigo). | E2E: `pdv.spec.ts` › pix com desconto da forma de pagamento (formato novo) e baixa no depósito da origem [M5 corrigido]<br>`pdv.spec.ts` › regra da origem, promoção por lote e desconto do dinheiro (formato antigo) se acumulam |
| PDVVEN-13 | Desconto automático = round2(promo + pagamento). Ele preenche o campo de desconto (em… | E2E: `pdv.spec.ts` › pix com desconto da forma de pagamento (formato novo) e baixa no depósito da origem [M5 corrigido]<br>`pdv.spec.ts` › o desconto manual é sobrescrito quando o automático aumenta [DECIDIR M6]; unidade: `src/modulos/vendas/ui/pdv/carrinho/CarrinhoDaVenda.test.tsx` (o campo mostra o automático; F5-T03.b1, R-0109) |
| PDVVEN-14 | Botão "⚡ Auto (R$ X)" restaura o automático. Aparece quando o desconto foi editado à… | E2E: `pdv.spec.ts` › o desconto manual é sobrescrito quando o automático aumenta [DECIDIR M6]; unidade: `src/modulos/vendas/ui/pdv/carrinho/CarrinhoDaVenda.test.tsx` ("⚡ Auto"; F5-T03.b1, R-0109) |
| PDVVEN-15 | Botão "⚡ Aplicar X% / R$ X": aparece quando a regra tem descontoPadrao.valor > 0 e o… | E2E: `pdv.spec.ts` › desconto padrão da regra: botão "Aplicar" e natureza REGRA_ORIGEM; unidade: `src/modulos/vendas/ui/pdv/carrinho/CarrinhoDaVenda.test.tsx` ("⚡ Aplicar"; F5-T03.b1, R-0109) |
| PDVVEN-16 | Toggle R$/% marca o desconto como MANUAL. Input numérico, mínimo 0, vazio quando o… | E2E: `pdv.spec.ts` › desconto manual e taxa do débito (só no checkout); unidade: `src/modulos/vendas/ui/pdv/carrinho/CarrinhoDaVenda.test.tsx` (R$/%; F5-T03.b1, R-0109) |
| PDVVEN-17 | discountValue: | E2E: `pdv.spec.ts` › desconto padrão da regra: botão "Aplicar" e natureza REGRA_ORIGEM<br>`pdv.spec.ts` › desconto manual e taxa do débito (só no checkout) |
| PDVVEN-18 | Formas de pagamento: | UAT-03 (passo a aprovar); unidade: `src/modulos/vendas/ui/pdv/carrinho/CarrinhoDaVenda.test.tsx` (forma marcada e desconto no botão; F5-T03.b1, R-0109) |
| PDVVEN-19 | Resumo: Subtotal, "Desconto: - R$", uma linha por promoção, a linha "PIX (…)" do… | E2E: `pdv.spec.ts` › pix com desconto da forma de pagamento (formato novo) e baixa no depósito da origem [M5 corrigido]; unidade: `src/modulos/vendas/ui/pdv/carrinho/CarrinhoDaVenda.test.tsx` (resumo; F5-T03.b1, R-0109) |
| PDVVEN-20 | Taxa e comissão são calculadas só no checkout, sem aparecer na tela. | E2E: `pdv.spec.ts` › regra da origem, promoção por lote e desconto do dinheiro (formato antigo) se acumulam<br>`pdv.spec.ts` › desconto manual e taxa do débito (só no checkout) |
| PDVVEN-21 | Carrinho vazio: não faz nada. Sem origem: warning "Por favor, crie ou selecione uma… | UAT-04 (passo a aprovar); unidade: `src/modulos/vendas/ui/pdv/TelaDoPdv.test.tsx` (sem origem: aviso e nada gravado; F5-T03.b2, R-0110) |
| PDVVEN-22 | Durante o envio: botão desabilitado com "Gravando...". Desde a F3-T04 (A6), sem rede a venda fica no aparelho e sobe quando a rede volta. | UAT-03 (passo a aprovar); E2E: `pdv.spec.ts` › sem rede › [A6 corrigido] a venda é registrada no aparelho e chega ao banco quando a rede volta<br>integração: `tests/integracao/casosDeUso.test.ts`; unidade: `src/modulos/vendas/ui/pdv/carrinho/CarrinhoDaVenda.test.tsx` e `src/modulos/vendas/ui/pdv/useFinalizarVenda.test.tsx` ("Gravando...", carrinho travado e 2º toque ignorado, M10; F5-T03.b1, R-0109) |
| PDVVEN-23 | Natureza do desconto, por prioridade: REGRA_ORIGEM > MANUAL > COMBINADO >… | E2E: `pdv.spec.ts` › pix com desconto da forma de pagamento (formato novo) e baixa no depósito da origem [M5 corrigido]<br>`pdv.spec.ts` › regra da origem, promoção por lote e desconto do dinheiro (formato antigo) se acumulam<br>`pdv.spec.ts` › desconto padrão da regra: botão "Aplicar" e natureza REGRA_ORIGEM<br>`pdv.spec.ts` › desconto manual e taxa do débito (só no checkout) |
| PDVVEN-24 | Depósito da venda: o da origem; se não houver, o padrão; depois deposits[0]; por fim null. | E2E: `pdv.spec.ts` › pix com desconto da forma de pagamento (formato novo) e baixa no depósito da origem [M5 corrigido]<br>`pdv.spec.ts` › regra da origem, promoção por lote e desconto do dinheiro (formato antigo) se acumulam |
| PDVVEN-25 | Payload gravado: | E2E: `pdv.spec.ts` › pix com desconto da forma de pagamento (formato novo) e baixa no depósito da origem [M5 corrigido]<br>`pdv.spec.ts` › a venda grava a versão do app que a registrou |
| PDVVEN-26 | O estoque é baixado no mesmo batch da venda (com increment). Estoque negativo é permitido. | E2E: `pdv.spec.ts` › pix com desconto da forma de pagamento (formato novo) e baixa no depósito da origem [M5 corrigido]; `pdv.spec.ts` › sem rede › [A6 corrigido]; unidade: `src/modulos/vendas/aplicacao/registrarVenda.test.ts`<br>integração: `tests/integracao/casosDeUso.test.ts` |
| PDVVEN-27 | Sucesso: | E2E: `pdv.spec.ts` › pix com desconto da forma de pagamento (formato novo) e baixa no depósito da origem [M5 corrigido]; unidade: `src/modulos/vendas/ui/pdv/useFinalizarVenda.test.tsx` (aviso e o que sai do carrinho; F5-T03.b1, R-0109); unidade: `src/modulos/vendas/ui/pdv/TelaDoPdv.test.tsx` ("Venda Registrada!" com a forma, as unidades e o total; "Nova Venda" fecha; F5-T03.b2, R-0110) |
| PDVVEN-28 | Erro: toast "Houve um erro ao registrar a venda: {msg}". O carrinho é mantido. | UAT-04 (passo a aprovar); unidade: `src/modulos/vendas/ui/pdv/useFinalizarVenda.test.tsx` (aviso de erro e carrinho mantido; F5-T03.b1, R-0109) |
| PDVVEN-29 | Não são resetados após a venda: forma de pagamento, busca, filtros e expansão dos chips. | UAT-03 (passo a aprovar) |
| PDVVEN-30 | Largura ≥ 900 px: painel lateral de 380 px (máximo 40%). | UAT-01 (passo a aprovar); unidade: `src/modulos/vendas/ui/pdv/TelaDoPdv.test.tsx` (o carrinho no painel lateral; F5-T03.b2, R-0110); visual: `tests/visual/telas.spec.ts` › PDV (tablet) |
| PDVVEN-31 | Largura < 900 px em retrato: barra inferior (unidades, "Toque para fechar a venda",… | UAT-01 (passo a aprovar); unidade: `src/modulos/vendas/ui/pdv/TelaDoPdv.test.tsx` (a barra com unidades, convite, total e "Pagar", e a folha; F5-T03.b2, R-0110); visual: `tests/visual/telas.spec.ts` › PDV › com carrinho, folha e venda registrada (celular em pé) |
| PDVVEN-32 | Paisagem com altura ≤ 550 ou largura ≤ 899: painel de 48% (mínimo 300 px). | UAT-01 (passo a aprovar); visual: `tests/visual/telas.spec.ts` › PDV (celular deitado; F5-T03.b2, R-0110) |
| PDVVEN-33 | Altura ≤ 520: layout compacto. Os botões de pagamento perdem o ícone e o título some.… | UAT-01 (passo a aprovar); visual: `tests/visual/telas.spec.ts` › PDV › descontos promoções e desconto da regra (celular deitado; F5-T03.b1, R-0109) |
| PDVVEN-34 | Header escondido por gestos em celular deitado: | UAT-01 (passo a aprovar) |
| PDVVEN-35 | Padding inferior de 90 px na grade para a barra móvel. | UAT-01 (passo a aprovar) |
| VENHIS-01 | Origem: select com "Todas as Origens" (ALL) e as origens em A-Z. O valor inicial vem… | E2E: `vendas.spec.ts` › filtros de origem e período, KPIs e vendas canceladas fora da lista; unidade: `TelaDoHistorico.test.tsx` (a origem do topo no filtro; F5-T04.a, R-0112) |
| VENHIS-02 | Período: padrão dos últimos 90 dias até hoje. | E2E: `vendas.spec.ts` › filtros de origem e período, KPIs e vendas canceladas fora da lista; unidade: `TelaDoHistorico.test.tsx` (o período: sem vendas no filtro; F5-T04.a, R-0112; o padrão acompanha o dia com a tela aberta, R-0117) |
| VENHIS-03 | Categorias e coleções (MultiSelect): | UAT-05 (passo a aprovar) |
| VENHIS-04 | "Limpar filtros" aparece com origem, categoria ou coleção ativas. Não limpa as datas.… | E2E: `vendas.spec.ts` › filtros de origem e período, KPIs e vendas canceladas fora da lista; unidade: `TelaDoHistorico.test.tsx` ("Limpar filtros"; F5-T04.a, R-0112) |
| VENHIS-05 | Faturamento = Σ valorTotal. Entre parênteses, o faturamento "sem a regra de origem"… | E2E: `vendas.spec.ts` › filtros de origem e período, KPIs e vendas canceladas fora da lista; unidade: `TelaDoHistorico.test.tsx` (faturamento e o total sem a regra; F5-T04.a, R-0112) |
| VENHIS-06 | Ticket médio. Quantidade de vendas ("pedido"/"pedidos"). Itens vendidos ("un."). | E2E: `vendas.spec.ts` › filtros de origem e período, KPIs e vendas canceladas fora da lista; unidade: `TelaDoHistorico.test.tsx` (ticket, pedidos e itens; F5-T04.a, R-0112) |
| VENHIS-07 | Lucro bruto = Σ(valorTotal − Σ custo do snapshot × quantidade − taxaPagamento). Não… | E2E: `vendas.spec.ts` › filtros de origem e período, KPIs e vendas canceladas fora da lista; unidade: `TelaDoHistorico.test.tsx` (lucro menos custo e taxa; F5-T04.a, R-0112) |
| VENHIS-08 | Estados vazios: | UAT-05 (passo a aprovar); unidade: `TelaDoHistorico.test.tsx` (os dois avisos de lista vazia; F5-T04.a, R-0112) |
| VENHIS-09 | Card da venda: | UAT-05 (passo a aprovar); unidade: `TelaDoHistorico.test.tsx` (forma, taxa, origem, categoria, coleção, desconto e taxa da forma; F5-T04.a, R-0112) |
| VENHIS-10 | O preço "sem regra" é o precoOriginal. Se não houver, usa o prod.preco atual; senão, o… | UAT-05 (passo a aprovar); unidade: `TelaDoHistorico.test.tsx` (o riscado do total e do item; `diferencaDaVendaV1` com a última regra (M4); F5-T04.a, R-0112) |
| VENHIS-11 | "Editar" abre o EditSaleModal. | UAT-05 (passo a aprovar); unidade: `TelaDoHistorico.test.tsx` ("Editar" abre a edição; F5-T04.a, R-0112) |
| VENHIS-12 | "Cancelar": | E2E: `vendas.spec.ts` › cancelar estorna o estoque no depósito da venda e mantém o registro<br>`vendas.spec.ts` › [M1 corrigido] cancelar a mesma venda em dois aparelhos estorna o estoque uma vez só<br>`vendas.spec.ts` › [M1 corrigido] o botão "Cancelar" fica travado enquanto o cancelamento roda<br>unidade: `src/modulos/vendas/aplicacao/cancelarVenda.test.ts`<br>integração: `tests/integracao/casosDeUso.test.ts`; unidade: `TelaDoHistorico.test.tsx` (confirmação, o botão travado (M1) e a recusa; F5-T04.a, R-0112) |
| VENHIS-13 | Moeda formatada sem separador de milhar. O estado da tela se perde ao trocar de aba. | UAT-05 (passo a aprovar) |
| VENEDI-01 | Carrega a origem (eventoId), a forma de pagamento (padrão pix), as observações, o… | E2E: `vendas.spec.ts` › editar: adicionar produto e observação, com estoque recalculado no depósito original; unidade: `EditarVendaModal.test.tsx` (a venda carregada; F5-T04.b, R-0111) |
| VENEDI-02 | Select de origem com as ativas em A-Z (sem opção vazia). | UAT-06 (passo a aprovar); unidade: `EditarVendaModal.test.tsx` (a origem da venda no select; F5-T04.b, R-0111) |
| VENEDI-03 | 4 botões de forma de pagamento. | UAT-06 (passo a aprovar); unidade: `EditarVendaModal.test.tsx` (a forma da venda marcada; trocar para Pix; F5-T04.b, R-0111) |
| VENEDI-04 | Observações, salvas com trim(). | E2E: `vendas.spec.ts` › editar: adicionar produto e observação, com estoque recalculado no depósito original; unidade: `EditarVendaModal.test.tsx` (as observações carregadas e salvas; F5-T04.b, R-0111) |
| VENEDI-05 | Itens: −/qtd/+ (o − fica desabilitado com quantidade ≤ 1; valor inválido vira 1).… | UAT-06 (passo a aprovar); unidade: `EditarVendaModal.test.tsx` (−/+, o − desabilitado em 1, preço manual, "Remover" e o aviso da lista vazia; F5-T04.b, R-0111) |
| VENEDI-06 | Adicionar produto: | E2E: `vendas.spec.ts` › editar: adicionar produto e observação, com estoque recalculado no depósito original<br>`vendas.spec.ts` › [A8 corrigido] Enter na edição não salva a venda; só o botão salva; unidade: `EditarVendaModal.test.tsx` (a busca com o foco, o estoque e o produto que já está na venda; visual: `vendas-editar-busca`; F5-T04.b, R-0111) |
| VENEDI-07 | Desconto em R$ com botão "Zerar". Não existe desconto em %. | UAT-06 (passo a aprovar); unidade: `EditarVendaModal.test.tsx` (o desconto digitado e salvo; F5-T04.b, R-0111) |
| VENEDI-08 | Subtotal; "Valor Final" = max(0, subtotal − desconto); "Lucro Bruto Estimado" = total… | UAT-06 (passo a aprovar); unidade: `EditarVendaModal.test.tsx` (subtotal, desconto, valor final e lucro; F5-T04.b, R-0111) |
| VENEDI-09 | Prévia de estoque por produto: "N un. ➔ M un.", "+X estornará" ou "−X baixará". | UAT-06 (passo a aprovar); unidade: `EditarVendaModal.test.tsx` ("+1 estornará" e "-1 baixará"; visual: `vendas-editar-previa`; F5-T04.b, R-0111) |
| VENEDI-10 | Sem itens: "A venda precisa conter pelo menos 1 item…". | UAT-06 (passo a aprovar); unidade: `EditarVendaModal.test.tsx` (sem itens, o botão desabilitado; F5-T04.b, R-0111) |
| VENEDI-11 | Sem origem: "Por favor, selecione uma origem/feira para a venda." | UAT-06 (passo a aprovar); unidade: `EditarVendaModal.test.tsx` (sem origem: o aviso e nada salvo; F5-T04.b, R-0111) |
| VENEDI-12 | Payload: origem e nome atuais. taxaPagamento e taxaPagamentoConfig copiadas da venda… | E2E: `vendas.spec.ts` › editar: adicionar produto e observação, com estoque recalculado no depósito original; unidade: `EditarVendaModal.test.tsx` (o documento salvo (origem e nome, forma, preço manual, totais e `auditoriaDesconto`); F5-T04.b, R-0111) |
| VENEDI-13 | O service: | E2E: `vendas.spec.ts` › editar: adicionar produto e observação, com estoque recalculado no depósito original<br>`vendas.spec.ts` › [M2 corrigido] salvar a edição de uma venda cancelada em outro aparelho é recusado<br>unidade: `src/modulos/vendas/aplicacao/editarVenda.test.ts`<br>integração: `tests/integracao/casosDeUso.test.ts` |
| VENEDI-14 | Toasts "Venda atualizada com sucesso! O estoque foi recalculado." e de erro. Botão… Só o botão salva (F1-T04). | E2E: `vendas.spec.ts` › editar: adicionar produto e observação, com estoque recalculado no depósito original<br>`vendas.spec.ts` › [A8 corrigido] Enter na edição não salva a venda; só o botão salva<br>`vendas.spec.ts` › [M2 corrigido] salvar a edição de uma venda cancelada em outro aparelho é recusado; unidade: `EditarVendaModal.test.tsx` (Enter, ESC e o fundo; o aviso de sucesso e o da recusa; F5-T04.b, R-0111) |
| ORIG-01 | Criar: nome obrigatório ("Ex: Shinobi Spirit"). Select "Depósito de estoque" (só… | E2E: `regras.spec.ts` › origens: criar seleciona a nova; unidade: `OrigensModal.test.tsx` (criar com depósito, nome em branco, erro; F5-T07, R-0107) |
| ORIG-02 | Lista: A-Z, com máximo de 280 px. Vazia: "Nenhuma origem criada ainda." Clicar… | unidade: `OrigensModal.test.tsx` (A-Z, a atual marcada, clicar escolhe e fecha, vazia; F5-T07, R-0107); UAT-07 (passo a aprovar: a altura de 280 px) |
| ORIG-03 | Depósito por linha: select que grava na hora (setEventDeposit). Valor null significa o… | E2E: `regras.spec.ts` › origens: depósito por linha, renomear e excluir a atual; unidade: `OrigensModal.test.tsx` (grava na hora sem escolher; F5-T07, R-0107) |
| ORIG-04 | Renomear: inline com ✓ e X. Nome vazio é ignorado. | E2E: `regras.spec.ts` › origens: depósito por linha, renomear e excluir a atual; unidade: `OrigensModal.test.tsx` (✓, nome vazio ignorado, X; F5-T07, R-0107) |
| ORIG-05 | Excluir: confirmação "Excluir Origem" e soft delete. Se era a origem atual, seleciona… | E2E: `regras.spec.ts` › origens: depósito por linha, renomear e excluir a atual; unidade: `OrigensModal.test.tsx` (confirmação, a atual dá lugar à 1ª que sobra, erro; F5-T07, R-0107) |
| ORIG-06 | Os campos digitados persistem entre fechar e abrir o modal (ele está sempre montado). Desde o R-0107, o modal monta só aberto, e o rascunho fica na sessão. | E2E: `regras.spec.ts` › origens: o rascunho continua ao fechar e abrir; unidade: `OrigensModal.test.tsx` (X e ESC; F5-T07, R-0107) |
| PROD-01 | Título "Catálogo & Categorias". Largura máxima de 1050. | E2E: `produtos.spec.ts` › abas com contagens que incluem inativos; unidade: `src/modulos/catalogo/ui/TelaDeProdutos.test.tsx` (R-0114) |
| PROD-02 | 4 abas: "Produtos (N)", "Estoque", "Categorias (N)" e "Coleções (N)". As contagens… | E2E: `produtos.spec.ts` › abas com contagens que incluem inativos; `shell.spec.ts` › [F4-T02] abas internas de Produtos e Preços na URL… (F4-T02.c); unidade: `src/modulos/catalogo/ui/TelaDeProdutos.test.tsx` (R-0114) |
| PROD-03 | Botão "Novo Produto" só na aba Produtos. | E2E: `produtos.spec.ts` › abas com contagens que incluem inativos; unidade: `src/modulos/catalogo/ui/TelaDeProdutos.test.tsx` (R-0114) |
| PROD-04 | Ordem A-Z pt-BR. Busca por nome com X. | UAT-08 (passo a aprovar); unidade: `src/modulos/catalogo/ui/TelaDeProdutos.test.tsx` › busca (R-0114) |
| PROD-05 | Filtros múltiplos de categoria e coleção, com "Sem categoria" e "Sem coleção" (casam… | UAT-08 (passo a aprovar) |
| PROD-06 | "Mostrando X de Y". "Limpar filtros" não limpa o agrupamento. | UAT-08 (passo a aprovar) |
| PROD-07 | "Organizar: Por Categoria / Por Coleção" em 2 níveis. | UAT-08 (passo a aprovar) |
| PROD-08 | Badges de categoria, coleção e Ativo/Inativo. | UAT-08 (passo a aprovar) |
| PROD-09 | "Lucro: X%" = (preço − custo)/preço, só quando os dois são maiores que 0. | UAT-08 (passo a aprovar) |
| PROD-10 | Miniatura de 44 px com lightbox. | UAT-08 (passo a aprovar) |
| PROD-11 | "Estoque: N un" vem do legado (vermelho se < 0, âmbar se = 0). Borda vermelha se… | UAT-08 (passo a aprovar) |
| PROD-12 | Mostra preço de venda e custo. | UAT-08 (passo a aprovar) |
| PROD-13 | Switch ativo/inativo sem confirmação, com toast "(não aparecerá no PDV)". | E2E: `produtos.spec.ts` › inativar sem confirmação, com aviso; unidade: `src/modulos/catalogo/ui/TelaDeProdutos.test.tsx` (R-0114) |
| PROD-14 | Editar. Excluir com confirmação "Excluir Produto" e soft delete. Não há interface de… | UAT-08 (passo a aprovar) |
| PROD-15 | Novo: pré-seleciona a 1ª categoria e a 1ª coleção, ativo, estoque 0. [BUG M13] | E2E: `produtos.spec.ts` › cadastrar: validação, 1ª categoria e 1ª coleção pré-selecionadas [BUG M13]; unidade: `src/modulos/catalogo/ui/TelaDeProdutos.test.tsx` › validação (R-0114) |
| PROD-16 | Editar: preço e custo formatados. Categoria e coleção do produto, ou a primeira se não… | UAT-08 (passo a aprovar) |
| PROD-17 | Foto: | UAT-08 (passo a aprovar) |
| PROD-18 | Campos: | E2E: `produtos.spec.ts` › cadastrar: validação, 1ª categoria e 1ª coleção pré-selecionadas [BUG M13] |
| PROD-19 | Validação: "Informe o nome do produto e um preço de venda válido!". O custo não é… | E2E: `produtos.spec.ts` › cadastrar: validação, 1ª categoria e 1ª coleção pré-selecionadas [BUG M13] |
| PROD-20 | Botão "Salvando..." / "Atualizar Produto" / "Cadastrar Produto". Enter submete. Fecha… | E2E: `produtos.spec.ts` › cadastrar: validação, 1ª categoria e 1ª coleção pré-selecionadas [BUG M13] |
| EST-01 | Select "📦 Todos os depósitos" / "🏢 nome ★", salvo em… | E2E: `produtos.spec.ts` › estoque: ajuste de +1 só com um depósito escolhido, gravado no depósito; `produtos.spec.ts` › [M15 corrigido] depósito salvo que não existe mais … |
| EST-02 | "Gerenciar Depósitos (N)" abre o DepositosModal. | UAT-09 (passo a aprovar) |
| EST-03 | KPIs (só produtos ativos, no depósito selecionado): | UAT-09 (passo a aprovar) |
| EST-04 | Busca. Filtros rápidos: | UAT-09 (passo a aprovar) |
| EST-05 | Filtros de categoria e coleção, "Mostrando X de Y", "Limpar filtros" e "Organizar". | UAT-09 (passo a aprovar) |
| EST-06 | Estados vazios; "Limpar filtros" do segundo limpa busca e filtros (F1-T05). | E2E: `produtos.spec.ts` › [M9 corrigido] "Limpar filtros" do estado vazio do estoque limpa a busca e mostra os produtos |
| EST-07 | Badges; preço • custo (custo só se maior que 0); "ESTOQUE ATUAL" com cores; "no… | E2E: `produtos.spec.ts` › estoque: ajuste de +1 só com um depósito escolhido, gravado no depósito; unidade: `src/modulos/estoque/ui/estoque/AbaDeEstoque.test.tsx` (R-0114) |
| EST-08 | Os ajustes só aparecem com um depósito específico selecionado: | E2E: `produtos.spec.ts` › estoque: ajuste de +1 só com um depósito escolhido, gravado no depósito; unidade: `src/modulos/estoque/ui/estoque/AbaDeEstoque.test.tsx` › ajuste +1 e M16: a edição inline fica no depósito em que começou (R-0114) |
| EST-09 | Abertura: zera o mapa e os filtros. O destino é o depósito selecionado, senão o… | UAT-09 (passo a aprovar) |
| EST-10 | "Depósito de Destino:" (se houver depósitos). Busca, filtros e "Organizar". Lista com… | UAT-09 (passo a aprovar) |
| EST-11 | Linha: "Atual: N un" e "➔ Novo: N un (+q)". Botões +1, +5 e +10. Input com mínimo 0;… | UAT-09 (passo a aprovar) |
| EST-12 | Rodapé: "N produto(s) no lote", "Total a repor: +N unidades", "Limpar" e "Confirmar… | UAT-09 (passo a aprovar) |
| EST-13 | Confirmação não-danger, depois replenishStockBatch (writeBatch) e toast. O X descarta… | UAT-09 (passo a aprovar)<br>unidade: `src/modulos/estoque/aplicacao/ajustesDeEstoque.test.ts` (lotes de até 400)<br>integração: `tests/integracao/casosDeUso.test.ts` |
| TAXDEP-01 | Criar: obrigatório, toast "X" criada!. Aceita duplicados. | E2E: `produtos.spec.ts` › categorias: criar aceita nome duplicado; unidade: `src/modulos/catalogo/ui/TelaDeProdutos.test.tsx` › criar categoria (R-0114) |
| TAXDEP-02 | Busca (só se houver itens). Lista A-Z com "(N produtos)", contando inativos. | UAT-10 (passo a aprovar) |
| TAXDEP-03 | Renomear inline com ✓ e ✕. Toast "Categoria atualizada!". | UAT-10 (passo a aprovar) |
| TAXDEP-04 | Excluir: confirmação; se houver produtos vinculados, mostra "ATENÇÃO: Existem N… | UAT-10 (passo a aprovar) |
| TAXDEP-05 | Criar: nome obrigatório ("Informe o nome do depósito!") e descrição. | UAT-10 (passo a aprovar) |
| TAXDEP-06 | Vínculo de origens: | UAT-10 (passo a aprovar) |
| TAXDEP-07 | Lista com o padrão primeiro. | UAT-10 (passo a aprovar)<br>E2E: `produtos.spec.ts` › depósitos: "Tornar Padrão" troca o padrão de todos de uma vez<br>unidade: `src/modulos/estoque/aplicacao/depositoPadrao.test.ts`<br>integração: `tests/integracao/casosDeUso.test.ts` |
| REGRA-01 | Título "Regras de Preço". | E2E: `regras.spec.ts` › abas com contagens; abre em Preços por Origem; unidade: `TelaDePrecos.test.tsx` (F5-T06, R-0115) |
| REGRA-02 | Abas "Preços por Origem (N)", "Promoções e Combos (N)" e "Formas de Pagamento". Abre… | E2E: `regras.spec.ts` › abas com contagens; abre em Preços por Origem; `shell.spec.ts` › [F4-T02] abas internas de Produtos e Preços na URL… (F4-T02.c); unidade: `TelaDePrecos.test.tsx` (F5-T06, R-0115) |
| REGRA-03 | O botão do cabeçalho muda conforme a aba. "Nova Regra por Origem" fica desabilitado… | UAT-11 (passo a aprovar); unidade: `TelaDePrecos.test.tsx` (botão no cabeçalho, desligado com todas as origens com regra) (F5-T06, R-0115) |
| REGRA-04 | KPIs: regras configuradas (N ativas), origens vinculadas (configuradas/total),… | UAT-11 (passo a aprovar); unidade: `TelaDePrecos.test.tsx` (indicadores) (F5-T06, R-0115) |
| REGRA-05 | Ordem: ativas primeiro, depois por nome da origem. Estado vazio com o botão "Criar… | UAT-11 (passo a aprovar); unidade: `TelaDePrecos.test.tsx` (F5-T06, R-0115) |
| REGRA-06 | Criar sem origens: warning e abre o EventosModal. Com todas as origens configuradas: info. | UAT-11 (passo a aprovar); unidade: `TelaDePrecos.test.tsx` (sem origens: aviso e abre as origens) (F5-T06, R-0115) |
| REGRA-07 | Card: | UAT-11 (passo a aprovar); unidade: `TelaDePrecos.test.tsx` (cartão, pausar, PDV e excluir) (F5-T06, R-0115) |
| REGRA-08 | Resumo no card: | UAT-11 (passo a aprovar); unidade: `TelaDePrecos.test.tsx` (comissão, desconto e preços do cartão) (F5-T06, R-0115) |
| REGRA-09 | Título "Editar…" ou "Nova Regra de Preço por Origem". | UAT-11 (passo a aprovar); unidade: `RegraFormModal.test.tsx` (F5-T06, R-0115) |
| REGRA-10 | 4 abas: "1. Origem & Comissões", "2. Preço por Categoria", "3. Preço por Coleção" e… | UAT-11 (passo a aprovar); unidade: `RegraFormModal.test.tsx` (abas com contagem) (F5-T06, R-0115) |
| REGRA-11 | Origem: | UAT-11 (passo a aprovar); unidade: `RegraFormModal.test.tsx` (origem fixa na edição; 1ª origem livre; sem origem livre) (F5-T06, R-0115) |
| REGRA-12 | Comissão padrão e desconto padrão: checkbox, alternância %/R$ (limpa o valor) e valor. | UAT-11 (passo a aprovar); unidade: `RegraFormModal.test.tsx` (F5-T06, R-0115) |
| REGRA-13 | Preço por categoria e por coleção: | UAT-11 (passo a aprovar); unidade: `RegraFormModal.test.tsx` (remover o preço da categoria) (F5-T06, R-0115) |
| REGRA-14 | Produtos específicos: | UAT-11 (passo a aprovar); unidade: `RegraFormModal.test.tsx` (só ativos; diferença) (F5-T06, R-0115) |
| REGRA-15 | Rodapé com badges de resumo ou "Nenhuma alteração definida ainda". | UAT-11 (passo a aprovar); unidade: `RegraFormModal.test.tsx` (resumo) (F5-T06, R-0115) |
| REGRA-16 | Validações: origem obrigatória; comissão e desconto ativos exigem valor maior que 0… | UAT-11 (passo a aprovar); unidade: `RegraFormModal.test.tsx` (comissão sem valor volta à aba geral) (F5-T06, R-0115) |
| REGRA-17 | Salva só valores maiores que 0. nomeRegra é automático ("Regra - X"). Na edição,… | UAT-11 (passo a aprovar); unidade: `RegraFormModal.test.tsx` (documento gravado) (F5-T06, R-0115) |
| REGRA-18 | KPIs: cadastradas (N ativas), por categoria, por coleção e por produto. | UAT-11 (passo a aprovar); unidade: `AbaDePromocoes.test.tsx` (indicadores) (F5-T06, R-0115) |
| REGRA-19 | Ordem: ativas primeiro, depois por nome. | UAT-11 (passo a aprovar) |
| REGRA-20 | Estado vazio com o botão "Criar Promoção"; sem "Carregar Promoções Padrões" (F1-T02). | E2E: `regras.spec.ts` › [A7 corrigido] sem promoções, Regras de Preço não cria nenhuma e não oferece seed |
| REGRA-21 | Card: | UAT-11 (passo a aprovar); texto do card: `src/modulos/promocoes/dominio/promocoes.test.ts` (`descreverPromocao`, unidade; a tela usa desde a F2-T10d, R-0055); unidade: `AbaDePromocoes.test.tsx` (cartão) (F5-T06, R-0115) |
| REGRA-22 | Sem seed de promoções: abrir a tela sem promoções não grava nada (F1-T02)… | E2E: `regras.spec.ts` › [A7 corrigido] sem promoções, Regras de Preço não cria nenhuma e não oferece seed |
| REGRA-23 | Valores iniciais: categoria, quantidade 3, lote, R$5, todas as origens, ativa. | UAT-11 (passo a aprovar); unidade: `AbaDePromocoes.test.tsx` (valores iniciais) (F5-T06, R-0115) |
| REGRA-24 | 4 tipos de alvo. Trocar o tipo limpa os alvos. | UAT-11 (passo a aprovar); unidade: `AbaDePromocoes.test.tsx` (trocar o tipo limpa os alvos) (F5-T06, R-0115) |
| REGRA-25 | Seletor de alvos: "Selecionados: N", "Marcar todos" (só os filtrados, substitui a… | UAT-11 (passo a aprovar); unidade: `AbaDePromocoes.test.tsx` (selecionados) (F5-T06, R-0115) |
| REGRA-26 | Quantidade (mínimo 1). Regra "A cada N" ou "A partir de N". Desconto em R$ ou %. | UAT-11 (passo a aprovar); unidade: `AbaDePromocoes.test.tsx` (F5-T06, R-0115) |
| REGRA-27 | Origens: "Todas as origens" ou uma lista de checkboxes. Checkbox "Promoção ativa". | UAT-11 (passo a aprovar); unidade: `AbaDePromocoes.test.tsx` (origens) (F5-T06, R-0115) |
| REGRA-28 | Validações: nome; quantidade ≥ 1; valor > 0; % ≤ 100; pelo menos 1 alvo (exceto tipo… | UAT-11 (passo a aprovar); unidade: `AbaDePromocoes.test.tsx` (validações) (F5-T06, R-0115) |
| REGRA-29 | Payload: alvoIds:[] quando o tipo é geral; origemIds:['todas'] quando vale para todas.… | UAT-11 (passo a aprovar); unidade: `AbaDePromocoes.test.tsx` (documento gravado) (F5-T06, R-0115) |
| REGRA-30 | 4 cards: Pix, Dinheiro, Cartão de Débito e Cartão de Crédito. A borda fica colorida… | E2E: `regras.spec.ts` › formas de pagamento: lê o formato antigo e salva o novo com merge; unidade: `AbaDeFormas.test.tsx` (F5-T06, R-0115) |
| REGRA-31 | Seções "TAXA (CUSTO)" e "DESCONTO (PROMOÇÃO)": ativa/inativa, %/R$ e valor (≥ 0;… | UAT-11 (passo a aprovar); unidade: `AbaDeFormas.test.tsx` (F5-T06, R-0115) |
| REGRA-32 | Na leitura, converte o formato antigo para o novo. | E2E: `regras.spec.ts` › formas de pagamento: lê o formato antigo e salva o novo com merge; unidade: `AbaDeFormas.test.tsx` (formato antigo, M5) (F5-T06, R-0115) |
| REGRA-33 | "Salvar Configurações" grava o documento inteiro, com toasts. | E2E: `regras.spec.ts` › formas de pagamento: lê o formato antigo e salva o novo com merge; unidade: `AbaDeFormas.test.tsx` (gravação) (F5-T06, R-0115) |
| DADOS-01 | Soft delete em todas as entidades. Leituras filtram excluido. A função… | E2E: `vendas.spec.ts` › filtros de origem e período, KPIs e vendas canceladas fora da lista<br>`vendas.spec.ts` › cancelar estorna o estoque no depósito da venda e mantém o registro |
| DADOS-02 | historicoLogs em toda escrita. Ações: CRIACAO, EDICAO, CANCELAMENTO, ESTORNO_VENDA,… | E2E: `produtos.spec.ts` › cadastrar: validação, 1ª categoria e 1ª coleção pré-selecionadas [BUG M13]<br>`vendas.spec.ts` › cancelar estorna o estoque no depósito da venda e mantém o registro |
| DADOS-03 | criadoPor e atualizadoPor são preenchidos com o e-mail do usuário autenticado,… | E2E: `pdv.spec.ts` › pix com desconto da forma de pagamento (formato novo) e baixa no depósito da origem [M5 corrigido] |
| DADOS-04 | Os listeners normalizam o schema legado: | E2E: `pdv.spec.ts` › mostra só ativos, agrupados por categoria em A-Z, com "Outros" no fim |
| DADOS-05 | Promoções vêm ordenadas com as ativas primeiro e depois por nome. | UAT-11 (passo a aprovar) |
| DADOS-06 | Vendas são lidas com orderBy criadoEm desc. | E2E: `vendas.spec.ts` › filtros de origem e período, KPIs e vendas canceladas fora da lista |
| DADOS-07 | Formas de pagamento: setDoc com merge:true em Configuracoes/formasPagamento. | E2E: `regras.spec.ts` › formas de pagamento: lê o formato antigo e salva o novo com merge |
| DADOS-08 | replenishStockBatch, createSale e updateSale gravam em batch; deleteSale, numa transação (F1-T06). | E2E: `vendas.spec.ts` › cancelar estorna o estoque no depósito da venda e mantém o registro |
| DADOS-09 | Erro num listener: aviso fixo, um por código de erro na sessão; os dados já carregados ficam (F1-T08)… | E2E até o R-0096: `shell.spec.ts` › [M8 corrigido] conta fora das regras (desde o R-0097 essa conta para no "Sem acesso", SHELL-30)<br>Unidade: `src/services/firestoreService.test.ts` › listeners com erro (M8); unidade: `src/app/colecoesDaSessao.test.ts` (desde o R-0075) |
