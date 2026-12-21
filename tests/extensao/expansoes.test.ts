// Encaixe das expansões (F6-T09; D-65; DoD-26; plano §2.6 e §4.8; AGENTS.md, regra 14). Para cada expansão
// preparada nesta fase, o teste registra uma entrada de mentira (uma forma, um tipo de movimento, um contribuidor,
// um adaptador de porta) e mostra que ela funciona sem editar o código de hoje. Nada aqui é ligado no app.
// As expansões cobertas em outros testes estão na tabela da T09 no plano (F6-T09, R-0129).
import { describe, expect, it } from 'vitest';

import { criarTiposDeProdutoV1, type ProdutoParaBaixa } from '@modulos/catalogo/publico/dominio';
import { criarFormasV1 } from '@modulos/pagamentos/publico/dominio';
import { criarTiposDeMovimentoV1, quantidadeValidaParaMovimento } from '@modulos/estoque/publico/dominio';
import { diferencaDoResumo, type VendaParaResumo } from '@modulos/relatorios/publico/dominio';
import {
  aplicarContribuidoresV2,
  criarRegistroDeContribuidoresDoLoteV2,
  registrarVendaV2,
  type ContribuidorDoLoteDeVendaV2,
} from '@modulos/vendas/publico/aplicacao';
import { VENDA_REGISTRADA, type VendaV2 } from '@modulos/vendas/publico/dominio';
import { ESQUEMA_DA_VENDA } from '@modulos/vendas/infra/esquemas';
import type {
  EmissorFiscal,
  Notificador,
  Periferico,
  ProvedorCobranca,
  ProvedorPagamento,
} from '@plataforma/aplicacao/portasDasExpansoes';
import type { Escritas } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { acessoPelaSituacao } from '@plataforma/assinatura/situacao';
import { sucesso } from '@plataforma/dominio/erros';
import type { EventoDeDominio } from '@plataforma/dominio/eventos';
import { quantidade } from '@plataforma/dominio/quantidade';
import { criarRegistroDeAssinantes, publicarEventos } from '@plataforma/eventos/registros';
import { COLECOES_RESERVADAS } from '@plataforma/modulo.dados';
import { criarAmbienteVendaV2, politicasFefoTeste } from '../suporte/ambienteVendaV2';
import { RESTO_DA_VENDA_V2 } from '../suporte/vendaV2';
import { conferirVenda } from '../../scripts/audit/lib/invariantesDeVenda';

const VENDA: VendaV2 = {
  ...RESTO_DA_VENDA_V2,
  status: 'ativa',
  registradaEm: new Date('2026-12-15T15:00:00Z'),
  vendedorUid: 'u1',
  origemId: 'feira',
  edicaoId: null,
  depositoId: 'd1',
  pagamentos: [{ forma: 'pix', valorCentavos: 5000, parcelas: 1, transacao: null }],
  itens: [
    {
      produtoId: 'p1',
      varianteId: 'p1',
      produtoVersao: 1,
      tipoProduto: 'simples',
      nome: 'Brinco',
      varianteDescricao: '',
      categoriaId: null,
      categoriaNome: null,
      colecaoId: null,
      colecaoNome: null,
      unidade: 'un',
      quantidade: 1,
      precoTabelaCentavos: 5000,
      precoUnitarioCentavos: 5000,
      origemPreco: 'TABELA',
      subtotalCentavos: 5000,
      descontoAlocadoCentavos: 0,
      totalCentavos: 5000,
    },
  ],
  subtotalCentavos: 5000,
  descontoCentavos: 0,
  totalCentavos: 5000,
  taxaCentavos: 0,
  comissaoCentavos: 0,
  itensQtd: 1,
  estoqueAplicado: [{ varianteId: 'p1', depositoId: 'd1', loteId: null, quantidade: 1 }],
};

const REGISTRADA = VENDA_REGISTRADA.criar('v1', {
  valorTotal: 50,
  subtotal: 50,
  desconto: 0,
  naturezaDesconto: 'NENHUM',
  formaPagamento: 'pix',
  eventoNome: 'Feira',
});

function escritasFalsas() {
  const chamadas: string[] = [];
  const escritas: Escritas = {
    criar: (a) => chamadas.push(`criar ${a.colecao}/${a.id ?? ''}`),
    mesclar: (a) => chamadas.push(`mesclar ${a.colecao}/${a.id ?? ''}`),
    atualizarParcial: (a) => chamadas.push(`atualizar ${a.colecao}`),
    incrementar: (a) => chamadas.push(`incrementar ${a.colecao}`),
  };
  return { escritas, chamadas };
}

describe('coleções e campos reservados (E-01, E-05, E-10, E-15, E-19, E-29, E-30)', () => {
  it('as coleções reservadas estão declaradas, sem esquema, e a venda guarda só as referências', () => {
    expect(COLECOES_RESERVADAS.map((d) => `${d.escopo}/${d.nome}`).sort()).toEqual([
      'empresa/Clientes',
      'empresa/Fornecedores',
      'empresa/Inventarios',
      'empresa/Lancamentos',
      'empresa/Papeis',
      'loja/Caixas',
    ]);
    expect(COLECOES_RESERVADAS.every((d) => d.reservada === true)).toBe(true);
    // E-01 e E-30: o cliente fica só em `Clientes`; a venda guarda o id, hoje sempre nulo, e nenhum dado pessoal.
    const campos = Object.keys(ESQUEMA_DA_VENDA.def.shape);
    expect(campos).toEqual(expect.arrayContaining(['clienteId', 'caixaId', 'documentoFiscal', 'edicaoId']));
    expect(campos.filter((c) => /cpf|email|telefone|cliente(Nome|Documento)/i.test(c))).toEqual([]);
  });
});

describe('E-02 · nota fiscal', () => {
  it('um emissor de teste, assinante da VendaRegistrada, emite sem mudar o registro da venda', async () => {
    const pedidos: string[] = [];
    const emissor: EmissorFiscal = {
      emitir: (p) => {
        pedidos.push(p.vendaId);
        return Promise.resolve(
          sucesso({ modelo: 'NFCe', chave: '35…', numero: '1', emitidoEm: new Date('2026-12-15T15:00:01Z') }),
        );
      },
    };
    const assinantes = criarRegistroDeAssinantes().registrar('fiscal', {
      tipos: ['VendaRegistrada'],
      reagir: (e: EventoDeDominio) => {
        void emissor.emitir({
          empresaId: 'emp1',
          lojaId: 'loja1',
          vendaId: e.agregadoId,
          totalCentavos: 5000,
          documentoDoCliente: null,
        });
      },
    });
    publicarEventos(assinantes, [REGISTRADA], () => undefined);
    await Promise.resolve();
    expect(pedidos).toEqual(['v1']);
  });
});

describe('E-03 e E-04 · pagamento parcelado e integrado', () => {
  it('uma forma integrada com parcelas entra pelo registro e o provedor de teste devolve a transação', async () => {
    const formas = criarFormasV1()
      .registrar('pixIntegrado', {
        rotulo: 'Pix QR',
        rotuloCompleto: 'Pix com QR code',
        cor: 'var(--cor-forma-pix)',
        temTaxa: true,
        aceitaParcelas: false,
      })
      .registrar('creditoParcelado', {
        rotulo: 'Crédito 3x',
        rotuloCompleto: 'Crédito parcelado',
        cor: 'var(--cor-forma-credito)',
        temTaxa: true,
        aceitaParcelas: true,
      })
      .congelar();
    expect(formas.chaves()).toEqual(['pix', 'dinheiro', 'debito', 'credito', 'pixIntegrado', 'creditoParcelado']);
    const provedor: ProvedorPagamento = {
      iniciar: (p) => Promise.resolve(sucesso({ id: `t-${p.vendaId}`, situacao: 'pendente', qrCode: '000201…' })),
      consultar: (id) => Promise.resolve(sucesso({ id, situacao: 'aprovada', qrCode: null })),
    };
    const iniciada = await provedor.iniciar({ vendaId: 'v1', forma: 'pixIntegrado', valorCentavos: 5000, parcelas: 1 });
    expect(iniciada.ok && iniciada.valor.situacao).toBe('pendente');
    const consultada = await provedor.consultar('t-v1');
    expect(consultada.ok && consultada.valor.situacao).toBe('aprovada');
  });
});

describe('E-05 · caixa', () => {
  it('um contribuidor de teste cria o lançamento do caixa no mesmo lote da venda, ao lado do resumo', () => {
    const caixa: ContribuidorDoLoteDeVendaV2 = {
      contribuir: ({ vendaId, anterior }, escritas) => {
        if (anterior === null) escritas.criar({ colecao: 'loja/Caixas', id: `mov-${vendaId}` }, {});
      },
    };
    const resumo: ContribuidorDoLoteDeVendaV2 = {
      contribuir: (_m, escritas) => escritas.mesclar({ colecao: 'loja/Resumos', id: '2026-12-15' }, {}),
    };
    const contribuidores = criarRegistroDeContribuidoresDoLoteV2()
      .registrar('relatorios.resumoDoDia', resumo)
      .registrar('caixa', caixa)
      .congelar();
    const { escritas, chamadas } = escritasFalsas();
    aplicarContribuidoresV2(
      contribuidores,
      { vendaId: 'v1', anterior: null, nova: VENDA, operacao: 'Venda-v1-1' },
      escritas,
    );
    expect(chamadas).toEqual(['mesclar loja/Resumos/2026-12-15', 'criar loja/Caixas/mov-v1']);
  });
});

describe('E-09, E-14 e E-25 · vendedor e edição no resumo do dia', () => {
  it('uma venda com edicaoId entra no porEdicao, e toda venda no porVendedor', () => {
    const comEdicao: VendaParaResumo = { ...VENDA, edicaoId: 'feira-2027-01' };
    const [dia] = diferencaDoResumo(null, comEdicao, 'America/Sao_Paulo');
    expect(dia?.deltas).toMatchObject({
      porEdicao: { 'feira-2027-01': { vendas: 1, totalCentavos: 5000 } },
      porVendedor: { u1: { vendas: 1, totalCentavos: 5000 } },
    });
  });
});

describe('E-10 · entrada de compra', () => {
  it('o tipo ENTRADA_COMPRA entra pelo registro de movimentos e só aceita entrada', () => {
    const tipos = criarTiposDeMovimentoV1()
      .registrar('ENTRADA_COMPRA', { sinal: 'entrada', exigeMotivo: false, acao: 'estoque.repor' })
      .congelar();
    const compra = tipos.obter('ENTRADA_COMPRA');
    expect(compra && quantidadeValidaParaMovimento(compra, 10)).toBe(true);
    expect(compra && quantidadeValidaParaMovimento(compra, -1)).toBe(false);
  });
});

describe('E-16 · cobrança da assinatura', () => {
  it('a situação que o provedor de teste devolve vale pelas mesmas regras de acesso (D-59)', async () => {
    const cobranca: ProvedorCobranca = {
      consultar: () => Promise.resolve(sucesso({ situacao: 'suspensa', pagaAte: new Date('2026-12-01T00:00:00Z') })),
    };
    const r = await cobranca.consultar('emp1');
    if (!r.ok) throw new Error('falhou');
    const acesso = acessoPelaSituacao(
      { situacao: r.valor.situacao, testeAte: null, situacaoLojas: { loja1: 'ativa' } },
      'loja1',
      false,
      new Date('2026-12-15T15:00:00Z'),
    );
    expect(acesso).toEqual({ entra: true, soLeitura: true, avisos: ['empresa.suspensa'] });
  });
});

describe('E-20 · notificações', () => {
  it('um assinante de teste notifica pela porta, e a falha dele não afeta os outros', async () => {
    const enviadas: string[] = [];
    const notificador: Notificador = {
      enviar: (n) => {
        enviadas.push(`${n.canal}:${n.modelo}:${String(n.dados['vendaId'])}`);
        return Promise.resolve(sucesso(undefined));
      },
    };
    const falhas: string[] = [];
    const assinantes = criarRegistroDeAssinantes()
      .registrar('quebrado', {
        tipos: ['VendaRegistrada'],
        reagir: () => {
          throw new Error('fora do ar');
        },
      })
      .registrar('notificacoes', {
        tipos: ['VendaRegistrada'],
        reagir: (e) => {
          void notificador.enviar({
            canal: 'push',
            destino: 'u1',
            modelo: 'venda.registrada',
            dados: { vendaId: e.agregadoId },
          });
        },
      });
    publicarEventos(assinantes, [REGISTRADA], (_erro, assinante) => falhas.push(assinante));
    await Promise.resolve();
    expect(enviadas).toEqual(['push:venda.registrada:v1']);
    expect(falhas).toEqual(['quebrado']);
  });
});

describe('E-21 · periféricos', () => {
  it('impressora, leitor e balança de teste atendem pela mesma porta, cada um com a sua operação', async () => {
    const impressas: string[] = [];
    let aoLer: ((codigo: string) => void) | undefined;
    const perifericos: Periferico[] = [
      {
        tipo: 'impressora',
        imprimir: (linhas) => {
          impressas.push(...linhas.map((l) => l.texto));
          return Promise.resolve(sucesso(undefined));
        },
      },
      {
        tipo: 'leitor',
        ouvir: (f) => {
          aoLer = f;
          return () => (aoLer = undefined);
        },
      },
      { tipo: 'balanca', pesar: () => Promise.resolve(sucesso(1250)) },
    ];
    const lidos: string[] = [];
    const pesos: unknown[] = [];
    for (const p of perifericos) {
      if (p.tipo === 'impressora')
        await p.imprimir([{ texto: 'Crodiloja', destaque: true }, { texto: 'Total R$ 50,00' }]);
      if (p.tipo === 'leitor') p.ouvir((c) => lidos.push(c));
      if (p.tipo === 'balanca') pesos.push(await p.pesar());
    }
    expect(pesos).toEqual([sucesso(1250)]); // gramas (E-12)
    aoLer?.('7891234567895');
    expect(impressas).toEqual(['Crodiloja', 'Total R$ 50,00']);
    expect(lidos).toEqual(['7891234567895']);
  });
});

describe('F6-T09.b · encaixes pelos casos de uso v2', () => {
  it('E-11: kit registrado nos tipos baixa os dois componentes em Estoques e Auditoria na venda', () => {
    const tipos = criarTiposDeProdutoV1().registrar('kit', {
      baixa: (p, _v, qtd) =>
        p.componentes.map((c) => ({ varianteId: c.varianteId, quantidade: quantidade(qtd * c.quantidade) })),
    });
    const { banco, deps } = criarAmbienteVendaV2({ tipos });
    const kit: ProdutoParaBaixa = {
      tipo: 'kit',
      controlaEstoque: true,
      componentes: [
        { varianteId: 'comp-a', quantidade: quantidade(2) },
        { varianteId: 'comp-b', quantidade: quantidade(1) },
      ],
    };
    const res = registrarVendaV2(
      deps,
      {
        ...VENDA,
        itens: [{ ...VENDA.itens[0]!, produtoId: 'kit-1', varianteId: 'kit-1', tipoProduto: 'kit', quantidade: 3 }],
      },
      new Map([['kit-1', kit]]),
    );
    expect(res.ok).toBe(true);
    const id = res.ok ? res.valor.id : '';
    expect(banco.ler('Empresas/emp1/Estoques/d1')?.['porVariante']).toEqual({ 'comp-a': -6, 'comp-b': -3 });
    expect(banco.ler(`Empresas/emp1/Lojas/loja1/Vendas/${id}`)?.['estoqueAplicado']).toEqual([
      { varianteId: 'comp-a', depositoId: 'd1', loteId: null, quantidade: 6 },
      { varianteId: 'comp-b', depositoId: 'd1', loteId: null, quantidade: 3 },
    ]);
    expect(banco.ler(`Empresas/emp1/Auditoria/Venda-${id}-1`)?.['estoqueDelta']).toEqual([
      { varianteId: 'comp-a', depositoId: 'd1', loteId: null, delta: -6 },
      { varianteId: 'comp-b', depositoId: 'd1', loteId: null, delta: -3 },
    ]);
  });

  it('E-02, E-03 e E-14: venda com dois pagamentos e edicaoId passa pelo domínio, resumo e invariantes', () => {
    const { banco, deps } = criarAmbienteVendaV2();
    const res = registrarVendaV2(deps, {
      ...VENDA,
      liquidoCentavos: 5000,
      edicaoId: 'ed-2026',
      pagamentos: [
        { forma: 'pix', valorCentavos: 3000, parcelas: 1, transacao: null },
        { forma: 'dinheiro', valorCentavos: 2000, parcelas: 1, transacao: null },
      ],
    });
    expect(res.ok).toBe(true);
    const id = res.ok ? res.valor.id : '';
    const gravada = banco.ler(`Empresas/emp1/Lojas/loja1/Vendas/${id}`) as Record<string, unknown>;
    expect(gravada['pagamentos']).toHaveLength(2);
    const achados = { erros: [] as string[], avisos: [] as string[] };
    conferirVenda(`Vendas/${id}`, gravada as unknown as Parameters<typeof conferirVenda>[1], achados);
    expect(achados.erros).toEqual([]);
    const resumo = banco.ler('Empresas/emp1/Lojas/loja1/Resumos/2026-12-15') as Record<string, unknown>;
    expect(resumo['porEdicao']).toEqual({
      'ed-2026': { vendas: 1, itensQtd: 1, totalCentavos: 5000, subtotalTabelaCentavos: 5000, semRegraCentavos: 5000 },
    });
  });

  it('E-13: política FEFO repartindo entre lotes grava estoqueAplicado e porLote na venda', () => {
    const { banco, deps } = criarAmbienteVendaV2({
      lotes: {
        controlaLote: (v) => v === 'p1',
        lotesDisponiveis: () => [
          { loteId: 'L2', validade: new Date('2027-03-01'), disponivel: quantidade(5) },
          { loteId: 'L1', validade: new Date('2027-01-01'), disponivel: quantidade(2) },
        ],
        politica: 'fefo',
        politicas: politicasFefoTeste(),
      },
    });
    const res = registrarVendaV2(deps, {
      ...VENDA,
      itens: [{ ...VENDA.itens[0]!, quantidade: 4, subtotalCentavos: 20000, totalCentavos: 20000 }],
      subtotalCentavos: 20000,
      totalCentavos: 20000,
      pagamentos: [{ forma: 'pix', valorCentavos: 20000, parcelas: 1, transacao: null }],
    });
    expect(res.ok).toBe(true);
    const id = res.ok ? res.valor.id : '';
    expect(banco.ler(`Empresas/emp1/Lojas/loja1/Vendas/${id}`)?.['estoqueAplicado']).toEqual([
      { varianteId: 'p1', depositoId: 'd1', loteId: 'L1', quantidade: 2 },
      { varianteId: 'p1', depositoId: 'd1', loteId: 'L2', quantidade: 2 },
    ]);
    expect(banco.ler('Empresas/emp1/Estoques/d1')?.['porLote']).toEqual({ p1: { L1: -2, L2: -2 } });
  });
});
