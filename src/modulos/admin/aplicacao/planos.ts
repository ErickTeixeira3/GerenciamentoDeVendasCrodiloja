// Regras de aplicação dos planos da plataforma (F8-T12; D-59).
import {
  aplicarPlanoNaAssinatura,
  LIMITES,
  PLANO_INTERNO,
  type Limites,
  type PlanoDef,
  type Recursos,
} from '@plataforma/assinatura/assinatura';
import { ehIdDeDocumento } from '@plataforma/dominio/ids';

export { aplicarPlanoNaAssinatura, PLANO_INTERNO, type Limites, type PlanoDef, type Recursos };

export interface PlanoCadastrado extends PlanoDef {
  readonly id: string;
  readonly versao: number;
}

export interface EntradaDePlano {
  readonly id: string;
  readonly nome: string;
  readonly publico: boolean;
  readonly limites: Partial<Record<(typeof LIMITES)[number], number | null>>;
  readonly recursos: Recursos;
  readonly testeDias: number;
  readonly ordem: number;
}

export function normalizarLimitesDoPlano(entrada: EntradaDePlano['limites']): Limites {
  const mapa: Record<string, number | null> = {};
  for (const chave of LIMITES) {
    const bruto = entrada[chave];
    if (bruto === null || bruto === undefined) {
      mapa[chave] = null;
    } else {
      const inteiro = Math.max(0, Math.floor(bruto));
      mapa[chave] = Number.isFinite(inteiro) ? inteiro : null;
    }
  }
  return mapa as Limites;
}

export function montarDadosDoPlano(entrada: EntradaDePlano) {
  const id = entrada.id.trim();
  const nome = entrada.nome.trim();
  if (!ehIdDeDocumento(id) || !nome) return { ok: false as const, erro: 'dadosInvalidos' as const };
  const recursosLimpos: Record<string, boolean> = {};
  for (const [k, v] of Object.entries(entrada.recursos)) {
    if (/^[a-z][\w.]*$/.test(k)) recursosLimpos[k] = Boolean(v);
  }
  return {
    ok: true as const,
    id,
    dados: {
      nome: nome.slice(0, 120),
      publico: Boolean(entrada.publico),
      limites: normalizarLimitesDoPlano(entrada.limites),
      recursos: recursosLimpos,
      testeDias: Math.max(0, Math.floor(entrada.testeDias || 0)),
      ordem: Math.max(0, Math.floor(entrada.ordem || 0)),
    },
  };
}
