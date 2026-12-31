// Dados iniciais (F8-T09, F11-T07.b; F15-T05.h, AF-75): um contador do plano por lote, o lote já gravado é pulado e o
// primeiro que falha para a criação. O conjunto real dos módulos está em `tests/unidade/empresaV2.test.ts`.
import { describe, expect, it } from 'vitest';

import { erroApp, falha, sucesso } from '@plataforma/dominio/erros';
import { criarEntidadesV2 } from '@plataforma/infra/repositorioBaseV2';
import { declararColecao } from '@plataforma/registros/colecoes';
import { AGORA_V2, criarContextoV2EmMemoria, DA_EMPRESA } from '../../../../tests/suporte/contextoV2';
import type { DocumentoInicial } from './empresaRegras';
import { gravarIniciais, lotesDosIniciais, type GravacaoDosIniciais } from './inicializacao';

const inicial = (id: string, extra: Partial<DocumentoInicial> = {}): DocumentoInicial => ({
  modulo: 'exemplo',
  colecao: 'empresa/Exemplos',
  id,
  dados: { nome: id },
  ...extra,
});
const CONTA_NO_PLANO = { contadorDoPlano: 'depositos' as const };
const CONTADOR = { tipoDoc: 'contador' as const };

const DOCS = [
  inicial('a'),
  inicial('d1', CONTA_NO_PLANO),
  inicial('saldo1', CONTADOR),
  inicial('b'),
  inicial('d2', CONTA_NO_PLANO),
];

function preparar() {
  const { banco, ctx } = criarContextoV2EmMemoria([declararColecao('empresa', 'Exemplos', { dono: 'exemplo' })], {
    plano: {},
  });
  const g: GravacaoDosIniciais = {
    unidadeDeTrabalho: ctx.unidadeDeTrabalho,
    contadorDeUso: ctx.contadorDeUso,
    agora: AGORA_V2,
    ler: async (alvo) => sucesso(await ctx.leitor.lerDocumento(alvo)),
    entidadesDe: (item) =>
      criarEntidadesV2(item.colecao, ctx, { entidade: 'Exemplo', versionada: false, lojaId: null }),
    criarContador: (escritas, alvo, dados, ultimaOperacao) => escritas.criar(alvo, { ...dados, ultimaOperacao }),
  };
  return { banco, g, uso: () => banco.ler(`${DA_EMPRESA}/Uso/atual`)?.['depositos'] };
}

describe('dados iniciais da empresa e da loja (F15-T05.h)', () => {
  it('cada documento que conta no plano abre um lote; o contador fica com a entidade dele', () => {
    expect(lotesDosIniciais(DOCS).map((lote) => lote.map((d) => d.id))).toEqual([['a'], ['d1', 'saldo1', 'b'], ['d2']]);
    expect(lotesDosIniciais([])).toEqual([]);
  });

  it('grava tudo, com o uso e o contador ligado à auditoria; repetir não grava nem conta de novo', async () => {
    const t = preparar();
    expect(await gravarIniciais(t.g, DOCS)).toEqual(sucesso(undefined));
    expect(t.banco.ler(`${DA_EMPRESA}/Exemplos/saldo1`)).toEqual({ nome: 'saldo1', ultimaOperacao: 'Exemplo-d1-1' });
    expect(t.uso()).toBe(2);
    const antes = t.banco.caminhos();
    expect(await gravarIniciais(t.g, DOCS)).toEqual(sucesso(undefined));
    expect(t.banco.caminhos()).toEqual(antes);
    expect(t.uso()).toBe(2);
  });

  it('a leitura que falha para ali, e retomar termina o que faltou (AF-09)', async () => {
    const t = preparar();
    const semRede = falha(erroApp('rede.indisponivel'));
    const parcial = {
      ...t.g,
      ler: (alvo: Parameters<typeof t.g.ler>[0]) => (alvo.id === 'd2' ? Promise.resolve(semRede) : t.g.ler(alvo)),
    };
    expect(await gravarIniciais(parcial, DOCS)).toEqual(semRede);
    expect(t.uso()).toBe(1);
    expect(await gravarIniciais(t.g, DOCS)).toEqual(sucesso(undefined));
    expect(t.uso()).toBe(2);
  });
});
