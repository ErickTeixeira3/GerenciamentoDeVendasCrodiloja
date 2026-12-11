import { describe, expect, it } from 'vitest';

import { criarParticipacoesEmMemoria } from '@plataforma/infra/participacoes/memoria';
import { PARTICIPACOES_V1, participacoesV1 } from '@plataforma/infra/participacoes/v1';
import { pode as podeEm, resolverPermissoes, type Ator } from '@plataforma/acesso/acesso';
import {
  acessaLoja,
  lojasAcessiveis,
  atorNaEmpresa,
  ATOR_SEM_ACESSO,
  podeNaLoja as podeNaLojaEm,
} from '@plataforma/aplicacao/participacoes';
import { ACOES_DECLARADAS as ACOES } from '@app/modulos';

// Saiu de `src/plataforma/infra/participacoes/` na F4-T08.c: usa o registro das ações montado em `app/modulos.ts`.
const pode = (ator: Ator, acao: string, loja?: string) => podeEm(ator, acao, loja, ACOES);
const podeNaLoja = (ator: Ator, acao: string, loja: string) => podeNaLojaEm(ator, acao, loja, ACOES);

const TITULAR = 'Lul5uQB8UNNxoDjoSF8DfjFKvUE3';
const GERENTE = 'fnJCZrjfmma5cxMYS1PeC4bRq3b2';
const ADMIN = 'wItVVPfRweVF1eItgSFnXQOW1qk1';

/** As ações que as telas de hoje usam: as 3 contas da equipe podem todas (nada muda para elas, D-18). */
const ACOES_DAS_TELAS_DE_HOJE = [
  'catalogo.editar',
  'promocao.editar',
  'deposito.editar',
  'custo.ver',
  'origem.editar',
  'regraPreco.editar',
  'pagamento.configurar',
  'venda.registrar',
  'venda.descontoManual',
  'venda.desligarDesconto',
  'venda.verHistorico',
  'venda.editar',
  'venda.cancelar',
  'estoque.ajustar',
  'estoque.definir',
  'estoque.repor',
  'estoque.transferir',
];

describe('participações v1 (D-70)', () => {
  it('mar… é titular e cro… é gerente da empresa crodiloja; eri… é só admin da plataforma', async () => {
    expect(participacoesV1(TITULAR)).toEqual({
      admin: false,
      participacoes: [
        { empresaId: 'crodiloja', papelEmpresa: 'titular', lojas: {}, permissoes: resolverPermissoes('titular', {}) },
      ],
      lojasPorEmpresa: { crodiloja: ['principal'] },
    });
    expect(participacoesV1(GERENTE).participacoes[0]?.papelEmpresa).toBe('gerente');
    expect(participacoesV1(ADMIN)).toEqual({
      admin: true,
      participacoes: [],
      lojasPorEmpresa: { crodiloja: ['principal'] },
    });
    expect(await PARTICIPACOES_V1.daConta('desconhecida')).toEqual({
      ok: true,
      valor: { admin: false, participacoes: [] },
    });
  });

  it('as 3 contas da equipe entram só na loja principal da Crodiloja; a desconhecida, em nenhuma (F4-T06.a)', () => {
    for (const uid of [TITULAR, GERENTE, ADMIN]) {
      expect(lojasAcessiveis(participacoesV1(uid))).toEqual([{ empresaId: 'crodiloja', lojaId: 'principal' }]);
    }
    expect(lojasAcessiveis(participacoesV1('desconhecida'))).toEqual([]);
  });

  it('as 3 contas da equipe podem todas as ações das telas de hoje, na loja principal', () => {
    for (const uid of [TITULAR, GERENTE, ADMIN]) {
      const ator = atorNaEmpresa(participacoesV1(uid), 'crodiloja');
      expect(acessaLoja(ator, 'principal')).toBe(true);
      for (const acao of ACOES_DAS_TELAS_DE_HOJE) {
        expect(ACOES.tem(acao)).toBe(true);
        expect([uid, acao, podeNaLoja(ator, acao, 'principal')]).toEqual([uid, acao, true]);
      }
    }
  });

  it('só a titular gere lojas e a equipe da empresa (D-57)', () => {
    const titular = atorNaEmpresa(participacoesV1(TITULAR), 'crodiloja');
    const gerente = atorNaEmpresa(participacoesV1(GERENTE), 'crodiloja');
    expect(pode(titular, 'loja.criar')).toBe(true);
    expect(pode(gerente, 'loja.criar')).toBe(false);
    expect(pode(gerente, 'equipe.gerirEmpresa')).toBe(false);
  });
});

describe('ator na empresa e acesso à loja', () => {
  it('quem não participa da empresa fica sem acesso; o admin acessa qualquer uma', async () => {
    expect(atorNaEmpresa(participacoesV1(TITULAR), 'outra')).toBe(ATOR_SEM_ACESSO);
    expect(atorNaEmpresa(participacoesV1('desconhecida'), 'crodiloja')).toBe(ATOR_SEM_ACESSO);
    expect(acessaLoja(ATOR_SEM_ACESSO, 'principal')).toBe(false);
    expect(podeNaLoja(ATOR_SEM_ACESSO, 'venda.registrar', 'principal')).toBe(false);
    const admin = atorNaEmpresa(participacoesV1(ADMIN), 'qualquer');
    expect(admin.admin).toBe(true);
    expect(acessaLoja(admin, 'qualquer-loja')).toBe(true);
  });

  it('um vendedor só acessa a loja em que tem papel', async () => {
    const fonte = criarParticipacoesEmMemoria({
      v1: {
        admin: false,
        participacoes: [
          {
            empresaId: 'e1',
            papelEmpresa: null,
            lojas: { l1: 'vendedor' },
            permissoes: resolverPermissoes(null, { l1: 'vendedor' }),
          },
        ],
      },
    });
    const lidas = await fonte.daConta('v1');
    if (!lidas.ok) throw new Error('esperava sucesso');
    const ator = atorNaEmpresa(lidas.valor, 'e1');
    expect(acessaLoja(ator, 'l1')).toBe(true);
    expect(acessaLoja(ator, 'l2')).toBe(false);
    expect(podeNaLoja(ator, 'venda.registrar', 'l1')).toBe(true);
    expect(podeNaLoja(ator, 'catalogo.editar', 'l1')).toBe(false);
    expect(await fonte.daConta('ninguem')).toEqual({ ok: true, valor: { admin: false, participacoes: [] } });
  });
});
