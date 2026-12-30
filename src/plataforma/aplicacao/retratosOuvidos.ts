// Os retratos das consultas que uma tela ouve (F14-T04.d; F15-T05.c, AF-62, AF-63): o listener mantém o último resultado
// de cada consulta, e o cálculo sobre a mesma consulta sai dele, sem a reler. `sincronizado` diz se o retrato está em dia
// com o servidor ou se é só o que o aparelho tem.

export interface RetratoOuvido<T> {
  readonly valor: T;
  readonly sincronizado: boolean;
}

/** Uma consulta aberta: o listener entrega cada retrato, e o fim dele libera quem ainda espera. */
export interface ConsultaOuvida<T> {
  entregar(valor: T, sincronizado: boolean): void;
  fechar(): void;
}

export interface RetratosOuvidos<T> {
  abrir(chave: string): ConsultaOuvida<T>;
  /**
   * O último retrato da consulta, esperando por ele até `esperaMs`. Por padrão, só o que está em dia com o servidor;
   * com `doAparelho`, também o que o aparelho tem. `null` se ninguém ouve a consulta, se o prazo vence ou se ela fecha.
   */
  ler(
    chave: string,
    opcoes: { readonly esperaMs: number; readonly doAparelho?: boolean },
  ): Promise<RetratoOuvido<T> | null>;
}

interface Ouvida<T> {
  ultimo: RetratoOuvido<T> | null;
  readonly esperando: Set<(retrato: RetratoOuvido<T> | null) => void>;
}

export function criarRetratosOuvidos<T>(): RetratosOuvidos<T> {
  const ouvidas = new Map<string, Ouvida<T>>();
  const avisar = (ouvida: Ouvida<T>, retrato: RetratoOuvido<T> | null) => {
    for (const quem of ouvida.esperando) quem(retrato);
  };
  return {
    abrir(chave) {
      const ouvida: Ouvida<T> = { ultimo: null, esperando: new Set() };
      ouvidas.set(chave, ouvida);
      return {
        entregar(valor, sincronizado) {
          ouvida.ultimo = { valor, sincronizado };
          avisar(ouvida, ouvida.ultimo);
        },
        fechar() {
          if (ouvidas.get(chave) === ouvida) ouvidas.delete(chave);
          avisar(ouvida, null);
        },
      };
    },
    ler(chave, { esperaMs, doAparelho = false }) {
      const ouvida = ouvidas.get(chave);
      const serve = (r: RetratoOuvido<T>) => doAparelho || r.sincronizado;
      if (!ouvida) return Promise.resolve(null);
      if (ouvida.ultimo && serve(ouvida.ultimo)) return Promise.resolve(ouvida.ultimo);
      return new Promise((resolver) => {
        const terminar = (retrato: RetratoOuvido<T> | null) => {
          clearTimeout(prazo);
          ouvida.esperando.delete(receber);
          resolver(retrato);
        };
        const receber = (retrato: RetratoOuvido<T> | null) => {
          if (retrato === null || serve(retrato)) terminar(retrato);
        };
        const prazo = setTimeout(() => terminar(null), esperaMs);
        ouvida.esperando.add(receber);
      });
    },
  };
}
