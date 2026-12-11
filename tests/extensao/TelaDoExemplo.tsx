// Os componentes do módulo de exemplo (F4-T08.d): o ícone do menu e a tela da seção.

export function IconeDoExemplo({ size = 16 }: { size?: number }) {
  return <span data-tamanho={size}>★</span>;
}

/** A tela do exemplo: lê a sessão sozinha (aqui, só um texto). */
export function TelaDoExemplo() {
  return <p>Resumo de exemplo</p>;
}
