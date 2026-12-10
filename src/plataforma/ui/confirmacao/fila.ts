// Fila de confirmações (F4-T03.a; corrige o M20): cada pedido espera a sua vez e recebe a própria resposta. Antes, um
// 2º `confirmDialog` aberto antes de responder o 1º substituía o diálogo, e a Promise do 1º ficava pendente para sempre.
// Sem React: o diálogo assina a fila e mostra o 1º pedido.

export interface Pedido<T> {
  readonly id: number;
  readonly dados: T;
}

export interface FilaDeConfirmacao<T> {
  /** Entra na fila; resolve com a resposta. Sem diálogo montado, `false` na hora (como antes). */
  pedir(dados: T): Promise<boolean>;
  /** Se há um diálogo montado para mostrar os pedidos. */
  temDialogo(): boolean;
  /** O pedido mostrado agora (o 1º da fila), ou `null`. */
  atual(): Pedido<T> | null;
  /** Responde o pedido atual e passa ao próximo. */
  responder(resposta: boolean): void;
  /** O diálogo assina ao montar; ao sair o último, os pedidos pendentes recebem `false`. */
  assinar(avisar: () => void): () => void;
}

export function criarFilaDeConfirmacao<T>(): FilaDeConfirmacao<T> {
  let pedidos: { readonly pedido: Pedido<T>; readonly resolver: (r: boolean) => void }[] = [];
  const ouvintes = new Set<() => void>();
  let proximoId = 1;
  let atual: Pedido<T> | null = null;

  const mudou = () => {
    atual = pedidos[0]?.pedido ?? null;
    ouvintes.forEach((avisar) => avisar());
  };

  return {
    pedir(dados) {
      if (ouvintes.size === 0) return Promise.resolve(false);
      return new Promise<boolean>((resolver) => {
        pedidos = [...pedidos, { pedido: { id: proximoId++, dados }, resolver }];
        mudou();
      });
    },
    temDialogo: () => ouvintes.size > 0,
    atual: () => atual,
    responder(resposta) {
      const [primeiro, ...resto] = pedidos;
      if (!primeiro) return;
      pedidos = resto;
      primeiro.resolver(resposta);
      mudou();
    },
    assinar(avisar) {
      ouvintes.add(avisar);
      return () => {
        ouvintes.delete(avisar);
        if (ouvintes.size > 0) return;
        const pendentes = pedidos;
        pedidos = [];
        pendentes.forEach((p) => p.resolver(false));
        mudou();
      };
    },
  };
}
