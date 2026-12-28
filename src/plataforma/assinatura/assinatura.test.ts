import { describe, expect, it } from 'vitest';
import {
  cabeNoLimite,
  LIMITES,
  limitesDeCadastro,
  PLANO_INTERNO,
  resolverAssinatura,
  temRecurso,
  verificarLimite,
  type PlanoDef,
} from './assinatura';

const desde = new Date('2026-12-09T12:00:00Z');
const basico: PlanoDef = {
  nome: 'Básico',
  publico: true,
  limites: { lojas: 1, produtos: 500, vendasMes: 1000, membros: null },
  recursos: { fotos: true, relatorios: false },
  testeDias: 14,
  ordem: 1,
};

describe('assinatura (D-59)', () => {
  it('plano interno: sem limites e sem teste', () => {
    const interno = resolverAssinatura('interno', 1, PLANO_INTERNO, desde);
    expect(interno.testeAte).toBeNull();
    for (const limite of LIMITES) {
      expect(verificarLimite(interno, limite, 1_000_000)).toEqual({ situacao: 'sem_limite', usoDepois: 1_000_001 });
    }
    expect(cabeNoLimite(interno, 'produtos', 10_000)).toBe(true);
  });

  it('cópia resolvida do plano, com o fim do teste', () => {
    const a = resolverAssinatura('basico', 3, basico, desde);
    expect(a).toMatchObject({ planoId: 'basico', planoVersao: 3, limites: basico.limites, recursos: basico.recursos });
    expect(a.testeAte?.toISOString()).toBe('2026-12-23T12:00:00.000Z');
    expect(a.limites).not.toBe(basico.limites);
  });

  it('limite de cadastro: confere o uso depois da operação; atingido bloqueia', () => {
    const a = resolverAssinatura('basico', 1, basico, desde);
    expect(verificarLimite(a, 'produtos', 480)).toEqual({
      situacao: 'dentro',
      limite: 500,
      usoDepois: 481,
      restante: 19,
      bloqueia: false,
    });
    expect(verificarLimite(a, 'produtos', 499)).toMatchObject({ situacao: 'dentro', restante: 0 });
    expect(verificarLimite(a, 'produtos', 500)).toMatchObject({ situacao: 'excedido', restante: 0, bloqueia: true });
    expect(verificarLimite(a, 'lojas', 0, 2)).toMatchObject({ situacao: 'excedido', bloqueia: true });
    expect(cabeNoLimite(a, 'produtos', 500)).toBe(false);
    expect(cabeNoLimite(a, 'produtos', 10)).toBe(true);
  });

  it('vendas do mês só avisam; limite nulo ou que o plano não cita não limita', () => {
    const a = resolverAssinatura('basico', 1, basico, desde);
    expect(verificarLimite(a, 'vendasMes', 1000)).toMatchObject({ situacao: 'excedido', bloqueia: false });
    expect(cabeNoLimite(a, 'vendasMes', 5000)).toBe(true);
    expect(verificarLimite(a, 'membros', 99).situacao).toBe('sem_limite');
    expect(verificarLimite(a, 'depositos', 99).situacao).toBe('sem_limite');
  });

  it('recurso: ligado só quando o plano liga', () => {
    const a = resolverAssinatura('basico', 1, basico, desde);
    expect(temRecurso(a, 'fotos')).toBe(true);
    expect(temRecurso(a, 'relatorios')).toBe(false);
    expect(temRecurso(a, 'fiscal')).toBe(false);
  });

  it('cadastros com limite: os limites com número, sem os que só avisam; nenhum no plano interno', () => {
    expect(limitesDeCadastro(PLANO_INTERNO.limites)).toEqual([]);
    expect(limitesDeCadastro(basico.limites)).toEqual(['lojas', 'produtos']);
    expect(limitesDeCadastro({ fotos: 0, membros: null, vendasMes: 10 })).toEqual(['fotos']);
  });
});
