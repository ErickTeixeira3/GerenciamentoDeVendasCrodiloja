# Roteiro de Teste de Aceitação Final (UAT nos Tablets) — F10-T05

Este roteiro consolida os 12 passos de UAT da [matriz de verificação](04-matriz-verificacao.md) (DoD-01 e DoD-24) e os fluxos novos das Fases 7, 8 e 9 para validação prática nos tablets (Samsung Galaxy Tab S6 Lite e celular), primeiro em homologação (`https://crodiloja-hml.web.app`) e depois em produção (`https://crodiloja-599eb.web.app`).

Marque cada bloco como **Aprovado** ou **Reprovado** (anotando a versão `v<versão>+<SHA>` exibida no rodapé/barra em caso de falha).

---

## Blocos do Checklist de Regressão (`UAT-01` a `UAT-12`)

- [ ] **UAT-01 · Layout e gestos** (`SHELL-01, 09, 11, 12, 20, 21`, `PDVCAT-05, 12`, `PDVVEN-30..35`)
  - Abrir no tablet (retrato e paisagem) e celular (em pé e deitado). Conferir painel lateral do carrinho em telas largas, barra inferior + folha deslizante no celular, cabeçalho ocultando/reaparecendo ao rolar no celular deitado e logo invertido no tema escuro.
- [ ] **UAT-02 · Componentes comuns** (`COMUM-03..12`)
  - Testar ESC, clique fora e botão X no diálogo de confirmação; toasts empilhados no topo; `MultiSelect` com busca, "Marcar todas", X e clique fora.
- [ ] **UAT-03 · PDV (catálogo, carrinho e `checkout@2`)** (`PDVCAT-04, 10, 13..16`, `PDVVEN-02, 07, 18, 22, 29`)
  - Conferir chips de categoria ordenados por vendas recentes, miniatura + lightbox ao tocar na foto, toque no card / botões `−` e `+`, preço riscado quando a regra reduz o preço, cascata de descontos (promoção → regra → forma de pagamento → manual somado), interruptores individuais e "Desligar/Religar todos", e venda finalizada.
- [ ] **UAT-04 · PDV sem rede e PWA** (`PDVVEN-21, 28`, DoD-18, DoD-19)
  - Instalar/abrir como PWA; ativar modo avião, registrar 1 venda, conferir selos **"Sem conexão"** e **"1 pendente"**, religar a internet e confirmar sincronização automática sem duplicidade no Histórico.
- [ ] **UAT-05 · Histórico de vendas e KPIs** (`VENHIS-03, 08..11, 13`)
  - Conferir paginação ("Carregar mais"), filtros por período/origem/categoria/coleção (incluindo "Sem categoria"), KPIs (faturamento, ticket, itens e lucro para titular/gerente; lucro oculto para vendedor) e formato de moeda.
- [ ] **UAT-06 · Edição e cancelamento de venda** (`VENEDI-02, 03, 05, 07..11`)
  - Editar uma venda: trocar origem (conferir preservação dos preços até clicar "Reaplicar preços"), alterar quantidade/forma de pagamento, conferir prévia de estoque, salvar (confirmar que Enter não submete). Cancelar uma venda de teste e confirmar estorno no depósito correto.
- [ ] **UAT-07 · Modal de Origens** (`ORIG-02`)
  - Criar, renomear, vincular depósito e rolar lista de origens; fechar com rascunho digitado e reabrir confirmando preservação.
- [ ] **UAT-08 · Produtos** (`PROD-04..12, 14, 16, 17`)
  - Cadastrar produto (conferir que começa sem categoria e sem coleção — M13 corrigido), enviar foto (WebP/JPEG), editar produto usando atalho **"Definir estoque"** (sem campo absoluto na edição — A4 corrigido), conferir opacidade de inativo e exclusão lógica.
- [ ] **UAT-09 · Estoque, transferências e movimentos** (`EST-02..05, 09..13`)
  - Conferir "Todos" com soma real dos depósitos, ajuste rápido `±1`, "Definir X", reposição em lote, transferência entre depósitos e histórico de movimentos por produto.
- [ ] **UAT-10 · Categorias, coleções e depósitos** (`TAXDEP-02..07`)
  - Buscar, criar, renomear e excluir categoria/coleção; gerenciar depósitos (trocar padrão sem mover estoque — A3 corrigido; tentar excluir depósito com saldo conferindo opções transferir/zerar; excluir o depósito padrão: o padrão passa ao destino da transferência ou ao primeiro outro depósito ativo em ordem alfabética, as origens ligadas ficam sem depósito, e o último depósito da loja não sai — F11-T07.a, D-95 e D-96).
- [ ] **UAT-11 · Regras de preço, promoções e pagamentos** (`REGRA-03..19, 21, 23..29, 31`, `DADOS-05`)
  - Conferir abas Origens, Promoções e Pagamentos, criação/edição com validações (% ≤ 100%, desconto ≤ subtotal), e preservação de formulário durante atualizações em tempo real (M12).
- [ ] **UAT-12 · Shell, contas, equipe e empresa** (`SHELL-03, 13, 22, 25`)
  - Login com espaços nas pontas, mostrar/ocultar senha, "Esqueci minha senha", troca de tema, seção Equipe/convite, seção Empresa (exportação JSON/CSV) e logout com confirmação.

---

## Registro de Aceite (DoD-24)

- **Responsável:** _(preencher após execução nos tablets)_
- **Data:** _(AAAA-MM-DD)_
- **Versão validada:** _(ex.: `v2.0.0+<SHA>`)_
- **Parecer:** `[ ] Aprovado para encerramento (v2.0.0)` · `[ ] Reprovado (listar pendências)`
