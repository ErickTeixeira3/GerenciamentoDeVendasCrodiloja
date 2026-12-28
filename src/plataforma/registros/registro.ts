// Base de todos os pontos de extensão (F2-T14; D-63, D-73; plano §4.8).
//
// Um registro é um mapa tipado: cada entrada tem uma chave única. Ele é montado uma vez, na raiz de composição
// (`app/registrosDoDominio.ts` desde a F14-T02.b), e depois congelado: o módulo dono dá só a fábrica com as próprias
// entradas, e as extensões registram antes de congelar. O domínio o recebe por parâmetro.

export interface Registro<T> {
  /** Nome do ponto de extensão, para as mensagens de erro (ex.: `promocoes.estrategias`). */
  readonly nome: string;
  /** Acrescenta uma entrada. Chave repetida, chave vazia ou registro congelado são erro. */
  registrar(chave: string, entrada: T): this;
  obter(chave: string): T | undefined;
  /** Como `obter`, mas lança um erro que cita o registro quando a chave não existe. */
  exigir(chave: string): T;
  tem(chave: string): boolean;
  /** Chaves na ordem de registro. */
  chaves(): readonly string[];
  /** Pares [chave, entrada] na ordem de registro. */
  entradas(): readonly (readonly [string, T])[];
  /** Impede novos registros. Devolve o próprio registro. */
  congelar(): this;
  readonly congelado: boolean;
}

/** Entrada que só vale quando a empresa tem um recurso do plano (D-59). */
export interface ExigeRecurso {
  readonly requerRecurso?: string;
}

export function criarRegistro<T>(nome: string): Registro<T> {
  const mapa = new Map<string, T>();
  let congelado = false;
  const registro: Registro<T> = {
    nome,
    registrar(chave, entrada) {
      if (congelado) throw new Error(`Registro ${nome} congelado: não aceita "${chave}"`);
      if (!chave) throw new Error(`Registro ${nome}: chave vazia`);
      if (mapa.has(chave)) throw new Error(`Registro ${nome}: chave repetida "${chave}"`);
      mapa.set(chave, entrada);
      return this;
    },
    obter: (chave) => mapa.get(chave),
    exigir(chave) {
      const entrada = mapa.get(chave);
      if (entrada === undefined) throw new Error(`Registro ${nome}: "${chave}" não registrado`);
      return entrada;
    },
    tem: (chave) => mapa.has(chave),
    chaves: () => [...mapa.keys()],
    entradas: () => [...mapa.entries()],
    congelar() {
      congelado = true;
      return this;
    },
    get congelado() {
      return congelado;
    },
  };
  return registro;
}

/** Entradas cujo recurso exigido está ligado (as que não exigem recurso sempre valem). */
export function entradasDisponiveis<T extends ExigeRecurso>(
  registro: Registro<T>,
  temRecurso: (recurso: string) => boolean,
): readonly (readonly [string, T])[] {
  return registro.entradas().filter(([, e]) => e.requerRecurso === undefined || temRecurso(e.requerRecurso));
}

/**
 * Kit de contrato (plano §4.4): roda as regras do dono do registro em cada entrada e devolve as violações
 * (`chave: mensagem`). Uma regra devolve a mensagem do problema, ou `null` quando a entrada está certa.
 */
export function conferirContrato<T>(
  registro: Registro<T>,
  regras: readonly ((chave: string, entrada: T) => string | null)[],
): string[] {
  const violacoes: string[] = [];
  for (const [chave, entrada] of registro.entradas()) {
    for (const regra of regras) {
      const problema = regra(chave, entrada);
      if (problema) violacoes.push(`${chave}: ${problema}`);
    }
  }
  return violacoes;
}
