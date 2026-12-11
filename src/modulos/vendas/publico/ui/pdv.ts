// A tela do PDV (F5-T03; D-72), à parte do `index.ts`: a raiz de composição importa o `index.ts` logo depois do login,
// e a tela (com as folhas de estilo) só entra no bloco do PDV, carregado sob demanda (F4-T04).
export * from '../../ui/pdv/PainelDoCatalogo';
export * from '../../ui/pdv/carrinho/CarrinhoDaVenda';
export * from '../../ui/pdv/carrinho/BlocoDeDescontos';
export * from '../../ui/pdv/carrinho/FechamentoDaVenda';
export * from '../../ui/pdv/useFinalizarVenda';
