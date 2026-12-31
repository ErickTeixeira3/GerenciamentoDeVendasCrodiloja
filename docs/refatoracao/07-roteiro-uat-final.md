# Roteiro de teste de aceite nos tablets (UAT) — `v2.1.0` (F15-T06)

São os 12 passos da [matriz de verificação](04-matriz-verificacao.md) (DoD-01 e DoD-24), atualizados até a R12, e 4 passos só da `v2.1.0`. Substitui o roteiro da `v2.0.0` (F10-T05), que não chegou a ser feito.

## Antes de começar

- **Onde:** na homologação, `https://crodiloja-hml.web.app`. Os dados são de teste: pode criar, vender, cancelar e excluir à vontade. **Na produção, não registre vendas de teste.**
- **Versão:** a tela de entrada mostra `v2.1.0+<código>`. Anote-a.
- **Contas:** as da homologação têm e-mails `usuarioN@teste.local`. Se você não tiver a senha, defina outra com `npm run hml:contas` (a senha vem da variável `CRODILOJA_HML_SENHA`, com 12 caracteres ou mais, e não é gravada).
- **Aparelhos:** o tablet, em pé e deitado, e um celular, em pé e deitado.
- **Tempo:** cerca de uma hora e meia. Dá para parar e continuar depois.
- **Se algo falhar:** anote o passo, o aparelho, a versão e o que apareceu na tela. Cada falha vira uma tarefa, e a release espera (plano §7.0).

## Os 12 passos

- [ ] **UAT-01 · Tela e gestos** (`SHELL-01, 09, 11, 12, 20, 21`, `PDVCAT-05, 12`, `PDVVEN-30..35`)
  - No tablet, o carrinho fica no painel ao lado. No celular em pé, vira a barra de baixo, que abre a folha do carrinho.
  - No celular deitado, o cabeçalho some ao rolar para baixo e volta ao rolar para cima.
  - No tema escuro, o logo aparece claro.
- [ ] **UAT-02 · Avisos e confirmações** (`COMUM-03..12`)
  - Numa confirmação, tocar fora e tocar no X cancelam.
  - Vários avisos seguidos ficam empilhados no topo.
  - Nos filtros com várias opções: buscar, "Marcar todas", limpar no X e fechar tocando fora.
- [ ] **UAT-03 · PDV** (`PDVCAT-04, 10, 13..16`, `PDVVEN-02, 07, 18, 22, 29`)
  - As categorias vêm na ordem das mais vendidas. Tocar na foto a abre grande.
  - Tocar no card soma um; os botões `−` e `+` funcionam. O preço que a regra reduziu aparece com o antigo riscado.
  - Os descontos somam em sequência: promoção, regra, forma de pagamento e manual. Cada um desliga sozinho, e "Desligar todos" e "Religar todos" valem para todos.
  - No celular deitado, com todos os descontos desligados, os interruptores continuam na tela.
  - Ao finalizar, a venda aparece em Vendas.
- [ ] **UAT-04 · PDV sem internet** (`PDVVEN-21, 28`)
  - Em modo avião, registrar uma venda: aparecem "Sem conexão" e "1 pendente".
  - Voltar a internet: a venda sobe sozinha e aparece uma vez só em Vendas.
  - Com a internet desligada, fechar o app e abrir de novo: ele abre já dentro da loja.
- [ ] **UAT-05 · Vendas** (`VENHIS-03, 08..11, 13`)
  - A tela abre nos **últimos 31 dias**. Mudar o início do período mostra as vendas mais antigas.
  - Filtrar por origem, categoria (com "Sem categoria") e coleção, também juntas. "Carregar mais" traz o resto.
  - Titular e gerente veem o botão **"Calcular lucro"**, para períodos de até 92 dias. O vendedor não vê lucro.
- [ ] **UAT-06 · Editar e cancelar venda** (`VENEDI-02, 03, 05, 07..11`)
  - Trocar a origem mantém os preços, até tocar em "Reaplicar preços da nova origem".
  - Mudar a quantidade e a forma de pagamento; a prévia mostra o que muda no estoque. O Enter não salva a venda.
  - Editar e salvar sem mudar nada mantém o total.
  - Cancelar devolve o estoque ao depósito certo.
- [ ] **UAT-07 · Origens** (`ORIG-02`)
  - Com muitas origens, a lista rola. Tocar numa a escolhe e fecha a janela.
- [ ] **UAT-08 · Produtos** (`PROD-04..12, 14, 16, 17`)
  - Um produto novo começa sem categoria e sem coleção. Enviar uma foto.
  - Em "Definir estoque", o Enter aplica a quantidade e não fecha o formulário. O campo vazio é recusado.
  - No celular deitado, o formulário rola até "Salvar" e "Fechar".
  - O produto inativo fica com borda tracejada e a foto esmaecida, com os textos legíveis.
- [ ] **UAT-09 · Estoque** (`EST-02..05, 09..13`)
  - "Todos os depósitos" mostra a soma. Testar `−1`, `+1` e "Definir X".
  - Repor vários produtos de uma vez e transferir entre depósitos.
  - **"Histórico de movimentos"** de um produto abre e mostra o que você acabou de fazer.
- [ ] **UAT-10 · Categorias, coleções e depósitos** (`TAXDEP-02..07`)
  - Buscar, renomear e excluir uma categoria e uma coleção.
  - Trocar o depósito principal não muda o estoque de nenhum.
  - Excluir um depósito com saldo pergunta se é para transferir ou zerar. O último depósito não pode ser excluído.
- [ ] **UAT-11 · Preços, promoções e pagamentos** (`REGRA-03..19, 21, 23..29, 31`, `DADOS-05`)
  - Criar e editar uma regra, uma promoção e uma forma de pagamento. Percentual acima de 100% é recusado.
  - A regra ou a promoção pausada fica com borda tracejada, com os textos legíveis.
- [ ] **UAT-12 · Conta, equipe e empresa** (`SHELL-03, 13, 22, 25`)
  - Entrar com espaços em volta do e-mail; mostrar e ocultar a senha; "Esqueci minha senha"; trocar o tema; sair, com a confirmação.
  - Em Equipe, convidar um e-mail que já tem conta: o convite aparece como "Pendente".
  - Em Empresa, exportar em JSON e em CSV. O CSV abre no Excel com datas e números certos.

## Só da `v2.1.0`

- [ ] **Novo 1 · Atualizar o app instalado.** Num tablet com o app instalado na versão anterior, abrir com internet: aparece o aviso de versão nova. Ao aceitar, a versão da barra passa a ser a `v2.1.0`.
- [ ] **Novo 2 · Leitor de tela (AF-78).** Ligar o TalkBack no tablet e, só por ele: entrar, pôr um produto no carrinho, finalizar a venda e abrir Vendas. Cada botão deve dizer o que faz, e a janela aberta deve ser anunciada.
- [ ] **Novo 3 · Só pelo teclado,** se tiver um teclado para o tablet. Com Tab, Enter e Esc: registrar uma venda e editar um produto.
- [ ] **Novo 4 · Mais de uma loja.** Só quando houver uma conta com duas lojas: "Trocar de loja" volta à escolha, e uma loja não mostra as vendas da outra.

## Aceite (DoD-24)

- **Responsável:** _(preencher)_
- **Data:** _(AAAA-MM-DD)_
- **Versão testada:** _(`v2.1.0+<código>`)_
- **Parecer:** `[ ] Aprovado` · `[ ] Reprovado` (passos e o que aconteceu)
