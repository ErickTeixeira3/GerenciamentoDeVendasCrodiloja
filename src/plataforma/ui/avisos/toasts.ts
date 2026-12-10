// Os avisos rápidos (toasts) da tela (F4-T03.b): uma store sem React atrás da fachada `toast` das telas antigas. O
// `ToastContainer` assina e mostra a lista. Como antes: sem ninguém assinando, o aviso se perde; com duração 0, fica
// até ser fechado; quem assina por último leva a lista ao sair.

export type TipoDeAviso = 'success' | 'error' | 'warning' | 'info';

export interface Aviso {
  readonly id: number;
  readonly message: string;
  readonly type: TipoDeAviso;
  readonly duration: number;
}

export interface Avisos {
  mostrar(message: string, type: TipoDeAviso, duration: number): void;
  remover(id: number): void;
  lista(): readonly Aviso[];
  assinar(avisar: () => void): () => void;
}

export type Agendar = (fazer: () => void, ms: number) => void;

export function criarAvisos(agendar: Agendar = (fazer, ms) => void setTimeout(fazer, ms)): Avisos {
  let lista: readonly Aviso[] = [];
  const ouvintes = new Set<() => void>();
  let proximoId = 1;

  const trocar = (nova: readonly Aviso[]) => {
    lista = nova;
    ouvintes.forEach((avisar) => avisar());
  };
  const remover = (id: number) => {
    if (lista.some((a) => a.id === id)) trocar(lista.filter((a) => a.id !== id));
  };

  return {
    mostrar(message, type, duration) {
      if (ouvintes.size === 0) return;
      const aviso: Aviso = { id: proximoId++, message, type, duration };
      trocar([...lista, aviso]);
      if (duration > 0) agendar(() => remover(aviso.id), duration);
    },
    remover,
    lista: () => lista,
    assinar(avisar) {
      ouvintes.add(avisar);
      return () => {
        ouvintes.delete(avisar);
        if (ouvintes.size === 0) lista = [];
      };
    },
  };
}
