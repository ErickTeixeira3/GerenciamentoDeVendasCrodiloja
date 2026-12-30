// Os fluxos que as regras recusam, no emulador com `firestore.rules` v2 (F15-T01; AF-35, DoD-15). Aqui a recusa vem do
// servidor, com o app inteiro na frente: o caso de uso deixou passar, porque o aparelho está desatualizado, e nada
// fica gravado. Cada caso tem o controle: sem o motivo da recusa, a mesma gravação entra. A recusa que o próprio caso
// de uso dá está nos testes dele e em `limites.test.ts`; a restauração que é aceita, em `correcoesF11.test.ts`; e cada
// regra, isolada, em `tests/rules/v2/`. Dados sintéticos.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import type { Result } from '@plataforma/dominio/erros';
import { centavos } from '@plataforma/dominio/dinheiro';
import { TETO_DO_ESTOQUE_DELTA } from '@plataforma/infra/esquemas/plataforma';
import {
  CONTA,
  EMPRESA,
  LOJA,
  criarAparelho,
  documentoDaEmpresa,
  limparEmulador,
  metaV2,
  type Aparelho,
} from './suporte';
import { dadosDaRegra } from '../suporte/entidades';
import { vendaDoPdvDeTeste } from '../suporte/vendaDoPdv';

/** O convite como a tela o tem. */
type Convite = Parameters<Aparelho['app']['convitePublico']['aceitarConvite']>[1];

const NEGADO = { ok: false, erro: { codigo: 'acesso.negado' } };
const SALDO = 20;

let a: Aparelho;
beforeAll(() => {
  a = criarAparelho();
});
afterAll(() => a.encerrar());
beforeEach(() => limparEmulador());

const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i + 1}`);
const usoAtual = async () => a.ler(`${EMPRESA}/Uso/atual`);

/** O depósito padrão da loja, com saldo dos produtos `p1` a `pN`. */
async function semearEstoque(produtos: number) {
  await a.semear(`${EMPRESA}/Depositos/d1`, { ...metaV2(), nome: 'Loja', descricao: '', lojaIds: ['principal'] });
  await a.semear(`${EMPRESA}/Estoques/d1`, {
    atualizadoEm: new Date(),
    ultimaOperacao: 'semente',
    schemaVersao: 2,
    lojaIds: ['principal'],
    porVariante: Object.fromEntries(ids(produtos).map((id) => [id, SALDO])),
    porLote: {},
  });
  await a.semear(`${LOJA}/Configuracoes/estoque`, { ...metaV2(), depositoPadraoId: 'd1' });
}

/** Uma venda no pix com uma unidade de `n` produtos, a R$ 5 cada, no depósito d1. */
const venda = (n: number) =>
  vendaDoPdvDeTeste({
    origem: { id: 'o1', nome: 'Feira' },
    deposito: { depositoId: 'd1', depositoNome: null },
    formaId: 'pix',
    linhas: ids(n).map((id) => ({ produtoId: id, nome: `Produto ${id}`, quantidade: 1, precoCentavos: 500 })),
  });

/** Registra a venda no aparelho e devolve o id e a resposta do servidor. */
async function registrar(aparelho: Aparelho, n: number): Promise<{ readonly id: string; readonly r: Result<void> }> {
  const envio = await aparelho.sessao.casosDeUso.vendas.registrar(venda(n));
  if (!envio.ok) throw new Error(envio.erro.codigo);
  return { id: envio.valor.id, r: await envio.valor.noServidor };
}

const saldos = async () => (await a.ler(`${EMPRESA}/Estoques/d1`))?.['porVariante'] as Record<string, number>;
const saldosIguais = (n: number, valor: number) => Object.fromEntries(ids(n).map((id) => [id, valor]));

describe('teto de estoque por lote (D-88)', () => {
  it('a venda com o teto de pares é aceita; com um par a mais, o servidor recusa tudo', async () => {
    const acima = TETO_DO_ESTOQUE_DELTA + 1;
    await semearEstoque(acima);
    const recusada = await registrar(a, acima);
    expect(recusada.r).toMatchObject(NEGADO);
    expect(await a.ler(`${LOJA}/Vendas/${recusada.id}`)).toBeNull();
    expect(await a.ler(`${EMPRESA}/Auditoria/Venda-${recusada.id}-1`)).toBeNull();
    expect(await saldos()).toEqual(saldosIguais(acima, SALDO));

    const aceita = await registrar(a, TETO_DO_ESTOQUE_DELTA);
    expect(aceita.r).toEqual({ ok: true, valor: undefined });
    expect(await saldos()).toEqual({ ...saldosIguais(TETO_DO_ESTOQUE_DELTA, SALDO - 1), [`p${acima}`]: SALDO });
  });
});

describe('recriar depois de excluir (AF-01, D-87)', () => {
  it('o aparelho que não sabe da regra excluída não grava uma regra nova por cima dela', async () => {
    const excluida = { ...metaV2(3), excluido: true, excluidoEm: new Date(), excluidoPorUid: CONTA.uid };
    await a.semear(`${LOJA}/Origens/o1`, { ...metaV2(), nome: 'Feira', nomeBusca: 'feira', depositoId: null });
    await a.semear(`${LOJA}/RegrasPreco/o1`, { ...excluida, origemId: 'o1', nome: 'Antiga' });
    const semCache = criarAparelho();
    try {
      expect(await semCache.sessao.repositorios.regras.criar(dadosDaRegra('o1', { nome: 'Nova' }))).toMatchObject(
        NEGADO,
      );
      expect(await a.ler(`${LOJA}/RegrasPreco/o1`)).toMatchObject({ nome: 'Antiga', versao: 3, excluido: true });
    } finally {
      await semCache.encerrar();
    }
  });
});

describe('limite do plano (D-59, AF-28)', () => {
  it('a sessão aberta antes da troca do plano não conhece o limite: quem recusa é o servidor', async () => {
    await a.semear(EMPRESA, documentoDaEmpresa({ limites: { produtos: 1 } }));
    const criar = (nome: string) => a.sessao.repositorios.produtos.criar({ nome, precoCentavos: centavos(500) });
    expect(await criar('Botton')).toMatchObject({ ok: true });
    expect(await criar('Chaveiro')).toMatchObject(NEGADO);
    expect(await usoAtual()).toMatchObject({ produtos: 1 });
    expect(await a.sessao.dados.leitor.contarColecao('empresa/Produtos')).toBe(1);
  });
});

describe('só leitura (AF-14, AF-17, D-89)', () => {
  const gravacoes = {
    venda: async () => (await registrar(a, 1)).r,
    estoque: () =>
      a.sessao.casosDeUso.estoque.ajustar({
        produtoId: 'p1',
        delta: 1,
        depositoId: 'd1',
        estoqueNaTela: SALDO,
        temEntrada: true,
      }),
    origem: () => a.sessao.repositorios.origens.criar('Feira', null),
    produto: () => a.sessao.repositorios.produtos.criar({ nome: 'Botton', precoCentavos: centavos(500) }),
  };

  it('controle: com a empresa e a loja ativas, as mesmas gravações entram', async () => {
    await semearEstoque(1);
    for (const [nome, gravar] of Object.entries(gravacoes)) {
      expect({ nome, r: await gravar() }).toMatchObject({ nome, r: { ok: true } });
    }
    expect(await saldos()).toEqual({ p1: SALDO });
  });

  it('empresa suspensa: a sessão aberta antes lê, e nenhuma gravação dela entra', async () => {
    await semearEstoque(1);
    await a.semear(EMPRESA, documentoDaEmpresa({ situacao: 'suspensa' }));
    for (const [nome, gravar] of Object.entries(gravacoes)) {
      expect({ nome, r: await gravar() }).toMatchObject({ nome, r: NEGADO });
    }
    expect(await saldos()).toEqual({ p1: SALDO });
    expect(await usoAtual()).toMatchObject({ produtos: 0 });
    expect(await a.sessao.dados.leitor.lerDoServidor({ colecao: 'empresa/Depositos', id: 'd1' })).toMatchObject({
      nome: 'Loja',
    });
  });

  it('loja encerrada: nada da loja entra, e o cadastro da empresa continua', async () => {
    await semearEstoque(1);
    await a.semear(EMPRESA, documentoDaEmpresa({ situacaoLojas: { principal: 'encerrada', filial: 'ativa' } }));
    for (const nome of ['venda', 'estoque', 'origem'] as const) {
      expect({ nome, r: await gravacoes[nome]() }).toMatchObject({ nome, r: NEGADO });
    }
    expect(await saldos()).toEqual({ p1: SALDO });
    expect(await gravacoes.produto()).toMatchObject({ ok: true });
  });

  it('empresa encerrada: nem a leitura', async () => {
    await semearEstoque(1);
    await a.semear(EMPRESA, documentoDaEmpresa({ situacao: 'encerrada' }));
    await expect(a.sessao.dados.leitor.lerDoServidor({ colecao: 'empresa/Depositos', id: 'd1' })).rejects.toMatchObject(
      { codigo: 'acesso.negado' },
    );
    expect(await gravacoes.produto()).toMatchObject(NEGADO);
  });
});

describe('convite (F8-T11, D-90)', () => {
  const CONVIDADO = { uid: 'u-convidado', email: 'convidado@teste.local' };
  const EMPRESA_ID = 'crodiloja';
  const MEMBRO = `${EMPRESA}/Membros/${CONVIDADO.uid}`;
  let convidado: Aparelho;
  beforeAll(() => {
    convidado = criarAparelho(undefined, { conta: CONVIDADO });
  });
  afterAll(() => convidado.encerrar());

  /** O titular convida, e o convidado abre o link: o convite como a tela o tem, pendente. */
  async function convidar(quem: Aparelho = convidado): Promise<Convite> {
    const criado = await a.sessao.repositorios.equipe.criarConvite({
      email: CONVIDADO.email,
      papelEmpresa: null,
      lojas: { principal: 'vendedor' },
    });
    if (!criado.ok) throw new Error(criado.erro.codigo);
    const aberto = await quem.app.convitePublico.lerConvite(EMPRESA_ID, criado.valor.id);
    if (!aberto.ok || !aberto.valor) throw new Error('o convite não abriu');
    expect(aberto.valor.situacao).toBe('pendente');
    return aberto.valor;
  }
  const aceitar = (convite: Convite, quem: Aparelho = convidado) =>
    quem.app.convitePublico.aceitarConvite(EMPRESA_ID, convite, CONVIDADO, 'Convidado');
  const situacaoDe = async (c: Convite) => (await a.ler(`${EMPRESA}/Convites/${c.id}`))?.['situacao'];

  it('aceito uma vez, com o membro e o uso; de novo, com a página ainda aberta, é recusado', async () => {
    const convite = await convidar();
    expect(await aceitar(convite)).toEqual({ ok: true, valor: undefined });
    expect(await a.ler(MEMBRO)).toMatchObject({ lojas: { principal: 'vendedor' }, ativo: true, versao: 1 });
    expect(await situacaoDe(convite)).toBe('aceito');
    expect(await usoAtual()).toMatchObject({ membros: 2 });

    expect(await aceitar(convite)).toMatchObject(NEGADO);
    expect(await a.ler(MEMBRO)).toMatchObject({ versao: 1 });
    expect(await usoAtual()).toMatchObject({ membros: 2 });
  });

  it('cancelado enquanto a página estava aberta: recusado, sem criar o membro', async () => {
    const convite = await convidar();
    expect(await a.sessao.repositorios.equipe.cancelarConvite(convite)).toEqual({ ok: true, valor: undefined });
    expect(await aceitar(convite)).toMatchObject(NEGADO);
    expect(await a.ler(MEMBRO)).toBeNull();
    expect(await situacaoDe(convite)).toBe('cancelado');
    expect(await usoAtual()).toMatchObject({ membros: 1 });
  });

  it('vencido para o servidor, com o relógio do aparelho atrasado: recusado', async () => {
    const atrasado = criarAparelho(undefined, {
      conta: CONVIDADO,
      relogio: { agora: () => new Date(Date.now() - 30 * 86_400_000) },
    });
    try {
      const convite = await convidar(atrasado);
      const gravado = { ...(await a.ler(`${EMPRESA}/Convites/${convite.id}`)), ...metaV2() };
      const comPrazo = async (expiraEm: Date) => {
        await a.semear(`${EMPRESA}/Convites/${convite.id}`, { ...gravado, expiraEm });
        return aceitar({ ...convite, expiraEm }, atrasado);
      };
      expect(await comPrazo(new Date(Date.now() - 3_600_000))).toMatchObject(NEGADO);
      expect(await a.ler(MEMBRO)).toBeNull();
      expect(await comPrazo(new Date(Date.now() + 3_600_000))).toEqual({ ok: true, valor: undefined });
    } finally {
      await atrasado.encerrar();
    }
  });

  it('a conta com outro e-mail não abre o convite nem o aceita', async () => {
    const convite = await convidar();
    const outra = criarAparelho(undefined, { conta: { uid: CONVIDADO.uid, email: 'outra@teste.local' } });
    try {
      expect(await outra.app.convitePublico.lerConvite(EMPRESA_ID, convite.id)).toMatchObject(NEGADO);
      // Mesmo com o convite em mãos e o e-mail dele na tela, a leitura antes de gravar é negada.
      expect(await aceitar(convite, outra)).toMatchObject(NEGADO);
      expect(await a.ler(MEMBRO)).toBeNull();
    } finally {
      await outra.encerrar();
    }
  });

  it('plano sem vaga para mais um membro: recusado, e o convite continua pendente', async () => {
    const convite = await convidar();
    await a.semear(EMPRESA, documentoDaEmpresa({ limites: { membros: 1 } }));
    expect(await aceitar(convite)).toMatchObject(NEGADO);
    expect(await a.ler(MEMBRO)).toBeNull();
    expect(await situacaoDe(convite)).toBe('pendente');
    expect(await usoAtual()).toMatchObject({ membros: 1 });
    await a.semear(EMPRESA, documentoDaEmpresa({ limites: { membros: 2 } }));
    expect(await aceitar(convite)).toEqual({ ok: true, valor: undefined });
  });
});
