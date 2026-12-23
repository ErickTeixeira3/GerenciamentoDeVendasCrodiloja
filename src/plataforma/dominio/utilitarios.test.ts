import { describe, expect, it } from 'vitest';
import {
  dataDoInstante,
  dataIsoLocal,
  diaNoFuso,
  formatarMomentoDaVenda,
  limitesDoDiaLocal,
  mesNoFuso,
  periodoAteHoje,
  subtrairMeses,
} from './datas';
import { codigoCurto, ehIdDeDocumento } from './ids';
import { compararPorNome, compararTexto, naoExcluidosPorNome, ordenarPorNome } from './ordenacao';
import { contemTermo, contemTermoV1, existeNomeDuplicado, normalizarParaBusca } from './texto';

describe('datas', () => {
  it('lê Timestamp, { seconds }, texto e número; inválido vira null', () => {
    const d = new Date('2026-12-09T15:00:00Z');
    expect(dataDoInstante({ toDate: () => d })).toBe(d);
    expect(dataDoInstante({ seconds: d.getTime() / 1000 })?.getTime()).toBe(d.getTime());
    expect(dataDoInstante('2026-12-09T15:00:00Z')?.getTime()).toBe(d.getTime());
    expect(dataDoInstante(d.getTime())?.getTime()).toBe(d.getTime());
    expect(dataDoInstante(null)).toBeNull();
    expect(dataDoInstante('')).toBeNull();
    expect(dataDoInstante('não é data')).toBeNull();
    // Como hoje (getSaleDateObj): { seconds: 0 } cai no new Date(objeto), que é inválido.
    expect(dataDoInstante({ seconds: 0 })).toBeNull();
  });

  it('AAAA-MM-DD local, período padrão e limites do dia', () => {
    const agora = new Date(2026, 0, 5, 10, 30);
    expect(dataIsoLocal(agora)).toBe('2026-01-05');
    expect(periodoAteHoje(agora, 90)).toEqual({ inicio: '2025-10-07', fim: '2026-01-05' });
    const { inicio, fim } = limitesDoDiaLocal('2026-01-05');
    expect(inicio.getTime()).toBe(new Date(2026, 0, 5, 0, 0, 0, 0).getTime());
    expect(fim.getTime()).toBe(new Date(2026, 0, 5, 23, 59, 59, 999).getTime());
  });

  it('subtrai meses como o setMonth', () => {
    expect(dataIsoLocal(subtrairMeses(new Date(2026, 2, 31), 1))).toBe('2026-03-03');
    expect(dataIsoLocal(subtrairMeses(new Date(2026, 6, 15), 6))).toBe('2026-01-15');
  });

  it('momento da venda: hoje, outro dia ou sem data', () => {
    const agora = new Date(2026, 11, 9, 18, 0);
    const hora = (d: Date) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const hoje = new Date(2026, 11, 9, 9, 5);
    const ontem = new Date(2026, 11, 8, 9, 5);
    expect(formatarMomentoDaVenda(hoje, agora)).toBe(`Hoje, ${hora(hoje)}`);
    expect(formatarMomentoDaVenda(ontem, agora)).toBe(`08/12/2026 às ${hora(ontem)}`);
    expect(formatarMomentoDaVenda(null, agora)).toBe('Hoje');
  });

  it('dia e mês no fuso da loja', () => {
    const instante = new Date('2026-12-10T02:30:00Z'); // 23:30 de 09/12 em Brasília
    expect(diaNoFuso(instante, 'America/Sao_Paulo')).toBe('2026-12-09');
    expect(diaNoFuso(instante, 'UTC')).toBe('2026-12-10');
    expect(diaNoFuso(instante, 'America/Sao_Paulo')).toBe('2026-12-09');
    expect(mesNoFuso(new Date('2027-01-01T01:00:00Z'), 'America/Sao_Paulo')).toBe('2026-12');
  });
});

describe('texto', () => {
  it('normaliza e busca sem acento', () => {
    expect(normalizarParaBusca('  Ação Ç ')).toBe('acao c');
    expect(contemTermo('Camiseta Coração', 'coracao')).toBe(true);
    expect(contemTermo('Boné', '')).toBe(true);
    expect(contemTermo('Boné', 'x')).toBe(false);
  });

  it('a busca de hoje não ignora acentos', () => {
    expect(contemTermoV1('Coração', ' CORA ')).toBe(true);
    expect(contemTermoV1('Coração', 'coracao')).toBe(false);
  });

  it('existeNomeDuplicado compara normalizado e ignora o próprio id', () => {
    const itens = [{ id: '1', nome: 'Coleção Verão' }];
    expect(existeNomeDuplicado(itens, '   ')).toBe(false);
    expect(existeNomeDuplicado(itens, '  colecao verao ')).toBe(true);
    expect(existeNomeDuplicado(itens, 'Coleção Verão', '1')).toBe(false);
    expect(existeNomeDuplicado(itens, 'Outra', '2')).toBe(false);
  });
});

describe('ordenação', () => {
  it('pt-BR, ignorando maiúsculas e acentos, com nome ausente como ""', () => {
    expect(compararTexto('ação', 'Acao')).toBe(0);
    expect(compararTexto('b', 'a')).toBeGreaterThan(0);
    const lista = [{ nome: 'Ébano' }, { nome: 'abacate' }, {}, { nome: null }, { nome: 'Caju' }];
    expect(ordenarPorNome(lista).map((x) => x.nome)).toEqual([undefined, null, 'abacate', 'Caju', 'Ébano']);
    expect(lista[0]?.nome).toBe('Ébano');
    expect(compararPorNome({ nome: 'a' }, { nome: 'B' })).toBeLessThan(0);
  });

  it('F13-T04: só os não excluídos, por nome, sem mudar a lista', () => {
    const lista = [
      { id: 'z', nome: 'Zeta', excluido: false },
      { id: 'x', nome: 'Alfa', excluido: true },
      { id: 'b', nome: 'beta', excluido: false },
    ];
    expect(naoExcluidosPorNome(lista).map((x) => x.id)).toEqual(['b', 'z']);
    expect(lista.map((x) => x.id)).toEqual(['z', 'x', 'b']);
  });
});

describe('ids', () => {
  it('valida ids de documento', () => {
    expect(ehIdDeDocumento('abc123')).toBe(true);
    for (const invalido of ['', 'a/b', '.', '..', '__x__', 7, null, 'x'.repeat(1501)]) {
      expect(ehIdDeDocumento(invalido)).toBe(false);
    }
    expect(ehIdDeDocumento('x'.repeat(1500))).toBe(true);
  });

  it('código curto', () => {
    expect(codigoCurto('aB3dEf9xyz')).toBe('AB3DEF');
  });
});
