// Recursos e limites do plano (F2-T12; D-59, D-62; plano §5.2 e §5.5; Q-30).
//
// O código pergunta "a empresa tem este recurso?" (`temRecurso`) e "cabe mais um?" (`verificarLimite`), nunca "qual é
// o plano?". Os planos são dados (`Planos/{planoId}`); a empresa guarda uma cópia resolvida (`assinatura`), que as
// regras leem sem custo extra. Os níveis e valores vêm depois (Q-30); a Crodiloja fica no plano `interno`.

/** Limites conhecidos hoje. Um limite novo é um campo novo nos planos; ausente, vale como sem limite. */
export const LIMITES = ['lojas', 'produtos', 'depositos', 'membros', 'fotos', 'vendasMes'] as const;
export type NomeDoLimite = (typeof LIMITES)[number];

/** Limites que só avisam: a venda nunca é bloqueada, só contada (D-59, Q-30). */
export const LIMITES_QUE_SO_AVISAM: readonly string[] = ['vendasMes'];

/** `null` (ou ausente) = sem limite. */
export type Limites = Readonly<Partial<Record<string, number | null>>>;
export type Recursos = Readonly<Partial<Record<string, boolean>>>;

export interface PlanoDef {
  readonly nome: string;
  /** Aparece para contratar. */
  readonly publico: boolean;
  readonly limites: Limites;
  readonly recursos: Recursos;
  readonly testeDias: number;
  readonly ordem: number;
}

/** Cópia resolvida do plano na empresa (`Empresas/{id}.assinatura`). */
export interface Assinatura {
  readonly planoId: string;
  readonly planoVersao: number;
  readonly limites: Limites;
  readonly recursos: Recursos;
  readonly testeAte: Date | null;
  readonly desde: Date;
}

/** O plano da Crodiloja: sem limites. Os recursos entram aqui quando existirem. */
export const PLANO_INTERNO: PlanoDef = {
  nome: 'Interno',
  publico: false,
  limites: Object.fromEntries(LIMITES.map((l) => [l, null])),
  recursos: {},
  testeDias: 0,
  ordem: 0,
};

/** Monta a cópia que a empresa guarda; o período de teste começa em `desde`, se o plano tiver. */
export function resolverAssinatura(planoId: string, planoVersao: number, plano: PlanoDef, desde: Date): Assinatura {
  const testeAte = plano.testeDias > 0 ? new Date(desde.getTime() + plano.testeDias * 86_400_000) : null;
  return { planoId, planoVersao, limites: { ...plano.limites }, recursos: { ...plano.recursos }, testeAte, desde };
}

/**
 * A assinatura que a empresa passa a ter ao mudar de plano (F8-T12; F14-T07.d, AF-53): a cópia resolvida do plano,
 * desde `agora`. Num plano com teste, o fim do teste que a empresa já tem continua valendo (trocar de plano não dá
 * outro período); sem ele, começa agora. Num plano sem teste, não há teste.
 */
export function aplicarPlanoNaAssinatura(
  planoId: string,
  plano: PlanoDef,
  planoVersao: number,
  agora: Date,
  testeAteAtual: Date | null,
): Assinatura {
  const resolvida = resolverAssinatura(planoId, planoVersao, plano, agora);
  return { ...resolvida, testeAte: plano.testeDias > 0 ? (testeAteAtual ?? resolvida.testeAte) : null };
}

/** Recurso ligado? Recurso que o plano não cita fica desligado. */
export const temRecurso = (assinatura: Pick<Assinatura, 'recursos'>, recurso: string): boolean =>
  assinatura.recursos[recurso] === true;

export type ResultadoDoLimite =
  | { readonly situacao: 'sem_limite'; readonly usoDepois: number }
  | {
      readonly situacao: 'dentro' | 'excedido';
      readonly limite: number;
      readonly usoDepois: number;
      /** Quanto ainda cabe depois da operação (nunca negativo). */
      readonly restante: number;
      /** Excedido num limite que bloqueia (os de cadastro); os que só avisam nunca bloqueiam. */
      readonly bloqueia: boolean;
    };

/**
 * Cabe a operação? Confere o uso **depois** dela (`usoAtual + acrescimo`), como as regras fazem com o `getAfter`.
 * Para a tela, "480 de 500 produtos" sai de `usoDepois − acrescimo` e `limite`.
 */
export function verificarLimite(
  assinatura: Pick<Assinatura, 'limites'>,
  nome: string,
  usoAtual: number,
  acrescimo = 1,
): ResultadoDoLimite {
  const limite = assinatura.limites[nome] ?? null;
  const usoDepois = usoAtual + acrescimo;
  if (limite === null) return { situacao: 'sem_limite', usoDepois };
  const excedido = usoDepois > limite;
  return {
    situacao: excedido ? 'excedido' : 'dentro',
    limite,
    usoDepois,
    restante: Math.max(0, limite - usoDepois),
    bloqueia: excedido && !LIMITES_QUE_SO_AVISAM.includes(nome),
  };
}

/** Atalho para quem só precisa saber se a operação pode seguir. */
export const cabeNoLimite = (
  assinatura: Pick<Assinatura, 'limites'>,
  nome: string,
  usoAtual: number,
  acrescimo = 1,
) => {
  const r = verificarLimite(assinatura, nome, usoAtual, acrescimo);
  return r.situacao === 'sem_limite' || !r.bloqueia;
};

/**
 * Os cadastros com limite no plano (F14-T03.b): os limites com número, fora os que só avisam. Vazio no plano `interno`:
 * sem limite de cadastro, a sessão não lê o uso.
 */
export const limitesDeCadastro = (limites: Limites): readonly NomeDoLimite[] =>
  LIMITES.filter((nome) => !LIMITES_QUE_SO_AVISAM.includes(nome) && typeof limites[nome] === 'number');
