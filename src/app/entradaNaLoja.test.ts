// A entrada na loja passa a cor da loja à sessão (F14-T06; D-53, AF-32): o `marca.tema` de `Lojas/{lojaId}`.
import { describe, expect, it } from 'vitest';

import { criarEntradaNaLoja, type OpcoesDaSessao } from './entradaNaLoja';
import { resolverPermissoes } from '@plataforma/acesso/acesso';
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { sucesso } from '@plataforma/dominio/erros';
import { criarRelogioManual } from '@plataforma/infra/adaptadores';
import type { DadosDaSessao } from '@plataforma/infra/fonteDeDados';
import { criarParticipacoesEmMemoria } from '@plataforma/infra/participacoes/memoria';

const CONTA = { uid: 'u1', email: 'u1@teste.local' };
const LOJA = { empresaId: 'crodiloja', lojaId: 'principal' };

/** A entrada com a empresa ativa e a loja lida como `loja`; devolve as opções com que a sessão seria aberta. */
async function entrarComALoja(loja: Dados | null): Promise<OpcoesDaSessao> {
  const entrada = criarEntradaNaLoja<OpcoesDaSessao>({
    participacoes: criarParticipacoesEmMemoria({
      u1: {
        admin: false,
        participacoes: [
          { empresaId: 'crodiloja', papelEmpresa: 'gerente', lojas: {}, permissoes: resolverPermissoes('gerente', {}) },
        ],
        lojasPorEmpresa: { crodiloja: ['principal'] },
      },
    }),
    leitorGlobal: {
      lerDocumento: () => Promise.resolve({ formatoDosDados: 2, situacao: 'ativa' }),
      lerDoCache: () => Promise.resolve(null),
      ouvirDocumento: () => () => undefined,
    },
    abrirDados: () => ({ leitor: { lerDocumento: () => Promise.resolve(loja) } }) as unknown as DadosDaSessao,
    relogio: criarRelogioManual(new Date('2026-12-29T12:00:00Z')),
    usuario: { salvarUltimoContexto: () => Promise.resolve(sucesso(undefined)) },
    acessoRegistrado: () => false,
    chaves: { empresas: 'Empresas', lojas: 'empresa/Lojas' },
    abrirSessao: (_conta, _onde, _ator, opcoes) => opcoes,
  });
  const r = await entrada.entrarNaLoja(CONTA, LOJA);
  if (!r.ok) throw new Error(`esperava entrar: ${r.erro.codigo}`);
  return r.valor;
}

describe('entrada na loja: cor da loja (D-53)', () => {
  it('a cor escolhida no perfil da loja vai para a sessão, com o fuso', async () => {
    const opcoes = await entrarComALoja({
      localizacao: { fusoHorario: 'America/Manaus' },
      marca: { logo: null, tema: 'verde' },
    });
    expect(opcoes).toMatchObject({ fusoHorario: 'America/Manaus', corDaLoja: 'verde' });
  });

  it('sem marca, ou com o tema vazio, a sessão fica sem cor (o shell usa a padrão)', async () => {
    expect(await entrarComALoja({ localizacao: { fusoHorario: 'America/Manaus' } })).not.toHaveProperty('corDaLoja');
    expect(await entrarComALoja({ marca: { logo: null, tema: '' } })).not.toHaveProperty('corDaLoja');
    expect(await entrarComALoja(null)).not.toHaveProperty('corDaLoja');
  });
});
