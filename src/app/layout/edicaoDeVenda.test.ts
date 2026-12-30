// O que valia na venda, lido pela edição (F15-T05.b, AF-60; D-13, D-14, D-15, D-29; §5.7): a venda registrada pela
// sessão inteira, em memória, e reaberta pela `fonteDaEdicaoV2`. Uma regra pausada, excluída ou criada depois da venda
// não entra nela, e o produto incluído leva o custo da data da venda.
import { describe, expect, it } from 'vitest';

import { resolverPermissoes } from '@plataforma/acesso/acesso';
import { SEM_CONTAGEM_DE_USO } from '@plataforma/aplicacao/portas';
import { centavos } from '@plataforma/dominio/dinheiro';
import type { Result } from '@plataforma/dominio/erros';
import { criarArmazenamentoEmMemoria, criarGeradorSequencial } from '@plataforma/infra/adaptadores';
import { criarAutenticacaoEmMemoria } from '@plataforma/infra/auth/memoria';
import { criarFonteEmMemoria } from '@plataforma/infra/fonteDeDados';
import { criarParticipacoesEmMemoria } from '@plataforma/infra/participacoes/memoria';
import { criarBancoEmMemoria } from '@plataforma/infra/unidadeDeTrabalho/memoria';
import { calcularEdicaoV2, itemEditavelDaVenda, type VendaListada } from '@modulos/vendas/publico/dominio';
import { configDeTeste, dadosDaRegra, pct } from '../../../tests/suporte/entidades';
import { REGISTROS } from '../../../tests/suporte/registros';
import { vendaDoPdvDeTeste } from '../../../tests/suporte/vendaDoPdv';
import { criarComposicaoDoApp } from '../composicao';
import { fonteDaEdicaoV2 } from './edicaoDeVenda';

const CONTA = { uid: 'u1', email: 'u1@teste.local' };
const LOJA = { empresaId: 'crodiloja', lojaId: 'principal' };
const DA_LOJA = 'Empresas/crodiloja/Lojas/principal';
const DIA = (d: number) => new Date(`2026-12-${String(d).padStart(2, '0')}T12:00:00Z`);
const REGRA = dadosDaRegra('o1', { nome: 'Regra - Feira', comissao: pct(5), descontoPadrao: pct(10) });

const valor = <T>(r: Result<T>): T => {
  if (!r.ok) throw new Error(`recusado: ${r.erro.codigo}`);
  return r.valor;
};

function abrir(papel: 'gerente' | 'vendedor' = 'gerente') {
  let agora = DIA(10);
  const relogio = { agora: () => agora };
  const banco = criarBancoEmMemoria(relogio);
  const permissoes =
    papel === 'gerente' ? resolverPermissoes(papel, {}) : resolverPermissoes(null, { principal: papel });
  const app = criarComposicaoDoApp({
    criarFonteDeDados: (colecoes) => criarFonteEmMemoria(banco, colecoes),
    relogio,
    geradorDeId: criarGeradorSequencial(),
    armazenamento: criarArmazenamentoEmMemoria(),
    contadorDeUso: SEM_CONTAGEM_DE_USO,
    autenticacao: criarAutenticacaoEmMemoria([], CONTA),
    appVersao: '0.0.0+teste',
    participacoes: criarParticipacoesEmMemoria({
      u1: {
        admin: false,
        participacoes: [{ empresaId: 'crodiloja', papelEmpresa: 'gerente', lojas: {}, permissoes }],
        lojasPorEmpresa: { crodiloja: ['principal'] },
      },
    }),
  });
  const sessao = app.abrirSessao(CONTA, LOJA, { admin: false, permissoes });
  return { banco, sessao, noDia: (d: number) => (agora = DIA(d)) };
}

type Sessao = ReturnType<typeof abrir>['sessao'];

/** Uma venda de R$ 100,00 no Pix, sem regra, como o PDV a manda; devolve como o histórico a lista. */
async function vender({ banco, sessao }: Pick<ReturnType<typeof abrir>, 'banco' | 'sessao'>): Promise<VendaListada> {
  const registrada = valor(
    await sessao.casosDeUso.vendas.registrar(
      vendaDoPdvDeTeste({
        origem: { id: 'o1', nome: 'Feira' },
        deposito: { depositoId: 'd1', depositoNome: 'Loja' },
        linhas: [{ produtoId: 'p1', nome: 'Botton', quantidade: 1, precoCentavos: 10000 }],
      }),
    ),
  );
  valor(await registrada.noServidor);
  const caminho = `${DA_LOJA}/Vendas/${registrada.id}`;
  const gravada = banco.ler(caminho) as unknown as VendaListada;
  return {
    ...gravada,
    id: registrada.id,
    itens: gravada.itens.map((i) => ({ ...i, custoUnitarioCentavos: 0 })),
  };
}

/** Abre a edição e recalcula sem mudar nada (como corrigir só a observação). */
async function reabrir(sessao: Sessao, venda: VendaListada) {
  const contexto = await fonteDaEdicaoV2(sessao).carregarContexto(venda);
  const calculo = calcularEdicaoV2(
    {
      legado: venda.legado,
      versaoMotor: venda.versaoMotor,
      semContextoHistorico: contexto.semContextoHistorico,
      origemId: 'o1',
      origemOriginalId: 'o1',
      formaId: 'pix',
      formaOriginalId: 'pix',
      itens: venda.itens.map(itemEditavelDaVenda),
      descontoManual: null,
      descontoOriginalCentavos: centavos(venda.descontoCentavos),
      taxaOriginalCentavos: centavos(venda.taxaCentavos),
      comissaoOriginalCentavos: centavos(venda.comissaoCentavos),
      descontosDesligados: [],
      descontoEditadoManualmente: false,
      contexto,
    },
    REGISTROS,
  );
  return { contexto, calculo };
}

describe('a edição usa a regra que valia na venda (AF-60)', () => {
  it('a venda gravada com a regra da origem usa a versão daquela data, mesmo mudada depois', async () => {
    const teste = abrir();
    valor(await teste.sessao.repositorios.regras.criar(REGRA));
    teste.noDia(11);
    const venda = {
      ...(await vender(teste)),
      contextoPreco: { regra: { id: 'o1', versao: 1 }, promocoes: [], pagamentos: null },
    };
    teste.noDia(12);
    valor(await teste.sessao.repositorios.regras.atualizar('o1', { ...REGRA, descontoPadrao: pct(50) }));
    const { calculo } = await reabrir(teste.sessao, venda);
    expect(calculo).toMatchObject({ totalCentavos: 9000, comissaoCentavos: 450 });
  });

  it.each([
    ['pausada antes da venda', async (s: Sessao) => valor(await s.repositorios.regras.alternarAtivo('o1', true))],
    ['excluída antes da venda', async (s: Sessao) => valor(await s.repositorios.regras.excluir('o1'))],
  ])('a regra %s não entra na venda gravada sem regra', async (_quando, mudar) => {
    const teste = abrir();
    valor(await teste.sessao.repositorios.regras.criar(REGRA));
    teste.noDia(11);
    await mudar(teste.sessao);
    teste.noDia(12);
    const venda = await vender(teste);
    expect(venda).toMatchObject({ contextoPreco: { regra: null }, totalCentavos: 10000 });
    const { contexto, calculo } = await reabrir(teste.sessao, venda);
    expect(contexto.regra).toBeNull();
    expect(calculo).toMatchObject({ totalCentavos: 10000, comissaoCentavos: 0, ajustes: [] });
    // Trocar de origem e voltar também não a traz: ela não valia naquele dia.
    const fonte = fonteDaEdicaoV2(teste.sessao);
    expect(await fonte.carregarRegraVigente('o1', venda.registradaEm, venda.legado)).toBeNull();
  });

  it('a regra e as formas de pagamento criadas depois não entram na venda', async () => {
    const teste = abrir();
    const venda = await vender(teste);
    teste.noDia(15);
    valor(await teste.sessao.repositorios.regras.criar(REGRA));
    const formas = configDeTeste({ pix: { desconto: { ativo: true, ajuste: pct(10) } } });
    valor(await teste.sessao.repositorios.formas.salvar(formas));
    const { contexto, calculo } = await reabrir(teste.sessao, venda);
    expect(contexto.regra).toBeNull();
    expect(contexto.pagamentos).toEqual({});
    expect(calculo).toMatchObject({ totalCentavos: 10000, comissaoCentavos: 0, ajustes: [] });
    const fonte = fonteDaEdicaoV2(teste.sessao);
    expect(await fonte.carregarRegraVigente('o1', venda.registradaEm, false)).toBeNull();
    expect(await fonte.carregarRegraVigente('o1', DIA(16), false)).toMatchObject({ versao: 1 });
  });

  it('a venda antiga, de antes do histórico de versões, usa a versão 1 da regra (S-04, S-05)', async () => {
    const teste = abrir();
    const venda: VendaListada = { ...(await vender(teste)), legado: true, contextoPreco: null };
    teste.noDia(15);
    valor(await teste.sessao.repositorios.regras.criar(REGRA));
    const { contexto } = await reabrir(teste.sessao, venda);
    expect(contexto).toMatchObject({ semContextoHistorico: true, regra: { id: 'o1', comissao: pct(5) } });
    const fonte = fonteDaEdicaoV2(teste.sessao);
    expect(await fonte.carregarRegraVigente('o1', venda.registradaEm, true)).toMatchObject({ versao: 1 });
  });
});

describe('o custo do produto incluído na edição (AF-60; D-29)', () => {
  const comCustos = (papel?: 'vendedor') => {
    const teste = abrir(papel);
    teste.banco.semear('Empresas/crodiloja/Produtos/p2', { nome: 'Adesivo', precoCentavos: 350, versao: 1 });
    teste.banco.semear('Empresas/crodiloja/ProdutosCustos/p2', {
      porVariante: {
        p2: {
          custoCentavos: 300,
          historico: [
            { desde: DIA(1), custoCentavos: 100 },
            { desde: DIA(20), custoCentavos: 300 },
          ],
        },
      },
    });
    return fonteDaEdicaoV2(teste.sessao);
  };

  it('é o vigente na data da venda, e não o de hoje', async () => {
    const fonte = comCustos();
    expect(await fonte.carregarProdutoVigente('p2', DIA(10))).toMatchObject({ custoUnitarioCentavos: 100 });
    expect(await fonte.carregarProdutoVigente('p2', DIA(21))).toMatchObject({ custoUnitarioCentavos: 300 });
    expect(await fonte.carregarProdutoVigente('p9', DIA(10))).toBeNull();
  });

  it('é 0 para quem não vê custo', async () => {
    expect(await comCustos('vendedor').carregarProdutoVigente('p2', DIA(10))).toMatchObject({
      custoUnitarioCentavos: 0,
    });
  });
});
