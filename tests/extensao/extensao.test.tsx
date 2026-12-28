// @vitest-environment jsdom
// Teste de extensibilidade (F4-T08.d; DoD-27): o módulo de exemplo entra no app sem editar `src/modulos/`.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  CONTRIBUICAO_DE_SLOT,
  DADOS_DO_EXEMPLO,
  FONTE_DE_ALERTA,
  LEVE_N_PAGUE_MENOS_UM,
  registrarExtensoesDoExemplo,
  UI_DO_EXEMPLO,
} from './moduloDeExemplo';
import { TelaDoExemplo } from './TelaDoExemplo';
import { criarComposicaoDoApp } from '@app/composicao';
import { MODULOS_DE_DADOS } from '@app/modulos';
import { MODULOS_DE_UI } from '@app/modulos.ui';
import { configDePagamentosDasFormas } from '@modulos/pagamentos/publico/dominio';
import { calcularPromocoesV1, criarEstrategiasV1 } from '@modulos/promocoes/publico/dominio';
import { conferirContratoDeRelatorios, criarRegistroDeRelatorios } from '@modulos/relatorios/publico/dominio';
import { aplicarDescontoNosItens, calcularCheckoutV2, criarEtapasDoCheckoutV2 } from '@modulos/vendas/publico/dominio';
import { resolverPermissoes } from '@plataforma/acesso/acesso';
import { avaliarAlertas, criarFontesDeAlerta } from '@plataforma/alertas/alertas';
import { centavos } from '@plataforma/dominio/dinheiro';
import { SEM_CONTAGEM_DE_USO } from '@plataforma/aplicacao/portas';
import { criarArmazenamentoEmMemoria, criarGeradorSequencial, criarRelogioManual } from '@plataforma/infra/adaptadores';
import { criarAutenticacaoEmMemoria } from '@plataforma/infra/auth/memoria';
import { criarFonteEmMemoria } from '@plataforma/infra/fonteDeDados';
import { criarParticipacoesEmMemoria } from '@plataforma/infra/participacoes/memoria';
import { criarBancoEmMemoria } from '@plataforma/infra/unidadeDeTrabalho/memoria';
import { montarAbas, montarSecoes, montarSlots, type ModuloUiDef } from '@plataforma/registros/modulo';
import { criarPontosDeSlot } from '@plataforma/registros/slots';
import { ProvedorDeSlots, Slot, type ComponenteDeSlot } from '@plataforma/ui/layout/Slots';
import { PermissaoGate } from '@plataforma/ui/sessao/PermissaoGate';
import { ProvedorDaSessao } from '@plataforma/ui/sessao/ProvedorDaSessao';
import { RecursoGate } from '@plataforma/ui/sessao/RecursoGate';
import { vendaDoPdvDeTeste } from '../suporte/vendaDoPdv';
import { REGISTROS, REGISTROS_DO_CHECKOUT } from '../suporte/registros';

const CONTA = { uid: 'u1', email: 'u1@teste.local' };
const LOJA = { empresaId: 'crodiloja', lojaId: 'principal' };
const GERENTE = { admin: false, permissoes: resolverPermissoes('gerente', {}) };
const SEM_ACESSO_A_VENDAS = { admin: false, permissoes: { empresa: [], lojas: { principal: ['pdv.vender'] } } };

function appComExemplo(recebidos: string[]) {
  const relogio = criarRelogioManual(new Date('2026-12-11T12:00:00Z'));
  const banco = criarBancoEmMemoria(relogio);
  const app = criarComposicaoDoApp(
    {
      criarFonteDeDados: (colecoes) => criarFonteEmMemoria(banco, colecoes),
      relogio,
      geradorDeId: criarGeradorSequencial(),
      armazenamento: criarArmazenamentoEmMemoria(),
      contadorDeUso: SEM_CONTAGEM_DE_USO,
      autenticacao: criarAutenticacaoEmMemoria([], CONTA),
      appVersao: '0.0.0+teste',
      participacoes: criarParticipacoesEmMemoria({}),
    },
    registrarExtensoesDoExemplo(recebidos),
    [...MODULOS_DE_DADOS, DADOS_DO_EXEMPLO],
  );
  return { app, banco };
}

describe('extensibilidade: um módulo novo sem editar modulos/ (DoD-27)', () => {
  it('rota e menu: a seção do exemplo entra depois das de hoje, com a tela dele', () => {
    const secoes = montarSecoes([...MODULOS_DE_UI, UI_DO_EXEMPLO]);
    expect(secoes.map((s) => s.id)).toEqual([
      'pdv',
      'vendas',
      'produtos',
      'precos',
      'equipe',
      'empresa',
      'admin',
      'exemplo',
    ]);
    expect(secoes.at(-1)?.Tela).toBe(TelaDoExemplo);
  });

  it('aba: o exemplo põe uma aba na seção Produtos, depois das de hoje (F5-T05.a)', () => {
    const modulos = [...MODULOS_DE_UI, UI_DO_EXEMPLO];
    const abas = montarAbas(modulos, montarSecoes(modulos)).get('produtos') ?? [];
    expect(abas.at(-1)?.sub).toBe('exemplo');
  });

  it('coleção, contribuidor do lote e assinante: a venda grava o resumo no mesmo lote e avisa o exemplo', async () => {
    const recebidos: string[] = [];
    const { app, banco } = appComExemplo(recebidos);
    expect(app.colecoes.tem('loja/ResumosDeExemplo')).toBe(true);
    banco.semear('Empresas/crodiloja/Lojas/principal/ResumosDeExemplo/dia', { vendas: 2 });
    const sessao = app.abrirSessao(CONTA, LOJA, GERENTE);
    const dep = await sessao.repositorios.depositos.criar({ nome: 'Loja', padrao: true });
    if (!dep.ok) throw new Error(dep.erro.codigo);
    // F13-T06 (AF-25): a venda vai como o PDV a manda (`vendaDoPdvV2`).
    const r = await sessao.casosDeUso.vendas.registrar(
      vendaDoPdvDeTeste({
        origem: { id: 'o1', nome: 'Feira' },
        deposito: { depositoId: dep.valor.id, depositoNome: null },
        formaId: 'pix',
        linhas: [{ produtoId: 'p1', nome: 'Avulso', quantidade: 1, precoCentavos: 1000 }],
      }),
    );
    if (!r.ok) throw new Error(r.erro.codigo);
    await r.valor.noServidor;
    expect(banco.ler('Empresas/crodiloja/Lojas/principal/ResumosDeExemplo/dia')).toEqual({
      vendas: 1,
      ultima: r.valor.id,
      ultimaOperacao: `Venda-${r.valor.id}-1`,
    });
    expect(recebidos).toEqual([r.valor.id]);
  });

  it('ação e recurso: a tela aparece só com a permissão do exemplo e o recurso ligado no plano', () => {
    const { app } = appComExemplo([]);
    const tela = (ator: typeof GERENTE, recursos: Record<string, boolean>) => {
      const sessao = app.abrirSessao(CONTA, LOJA, ator);
      sessao.sessao.setState({ recursos });
      return (
        <ProvedorDaSessao store={sessao.sessao}>
          <PermissaoGate acao="exemplo.ver">
            <RecursoGate recurso={DADOS_DO_EXEMPLO.requerRecurso ?? ''}>
              <TelaDoExemplo />
            </RecursoGate>
          </PermissaoGate>
        </ProvedorDaSessao>
      );
    };
    const { rerender } = render(tela(GERENTE, { exemplo: true }));
    expect(screen.queryByText('Resumo de exemplo')).not.toBeNull();
    rerender(tela(GERENTE, {}));
    expect(screen.queryByText('Resumo de exemplo')).toBeNull();
    rerender(tela(SEM_ACESSO_A_VENDAS, { exemplo: true }));
    expect(screen.queryByText('Resumo de exemplo')).toBeNull();
  });

  it('slot: o exemplo contribui no slot de outro módulo e o app monta a lista com montarSlots, só com recurso ligado', () => {
    const slots = criarPontosDeSlot<string>('catalogo', ['catalogo.produto.card'])
      .contribuir('catalogo.produto.card', CONTRIBUICAO_DE_SLOT)
      .congelar();
    expect(slots.doSlot('catalogo.produto.card', (r) => r === 'exemplo').map((c) => c.componente)).toEqual([
      'ResumoNoCard',
    ]);
    expect(slots.doSlot('catalogo.produto.card', () => false)).toEqual([]);

    const SlotExemplo: ComponenteDeSlot = ({ dados }) => <span>{`Extra:${String(dados['id'])}`}</span>;
    const modExemplo: ModuloUiDef<(typeof MODULOS_DE_UI)[number]['secoes'][number]['icone'], ComponenteDeSlot> = {
      ...UI_DO_EXEMPLO,
      contribuicoesDeSlot: [
        {
          slot: 'catalogo.produto.card',
          contribuicao: { id: 'exemplo.extra', ordem: 99, componente: SlotExemplo, requerRecurso: 'exemplo' },
        },
      ],
    };
    const pontos = montarSlots([...MODULOS_DE_UI, modExemplo]);
    const { app } = appComExemplo([]);
    const sessao = app.abrirSessao(CONTA, LOJA, GERENTE);
    sessao.sessao.setState({ recursos: { exemplo: true } });
    const arvore = (
      <ProvedorDaSessao store={sessao.sessao}>
        <ProvedorDeSlots valor={pontos}>
          <Slot nome="catalogo.produto.card" dados={{ id: 'p1' }} />
        </ProvedorDeSlots>
      </ProvedorDaSessao>
    );
    const { rerender } = render(arvore);
    expect(screen.queryByText('Extra:p1')).not.toBeNull();
    sessao.sessao.setState({ recursos: {} });
    rerender(arvore);
    expect(screen.queryByText('Extra:p1')).toBeNull();
  });

  it('fonte de alerta: roda ligada na configuração e com o recurso do plano', () => {
    const fontes = criarFontesDeAlerta<{ vendasDoDia: number }>()
      .registrar('exemplo.movimento', FONTE_DE_ALERTA)
      .congelar();
    const ligada = { 'exemplo.movimento': true };
    expect(avaliarAlertas(fontes, ligada, { vendasDoDia: 120 }, (r) => r === 'exemplo')).toEqual([
      { fonte: 'exemplo.movimento', nivel: 'info', mensagem: '120 vendas hoje' },
    ]);
    expect(avaliarAlertas(fontes, ligada, { vendasDoDia: 120 }, () => false)).toEqual([]);
    expect(avaliarAlertas(fontes, {}, { vendasDoDia: 120 })).toEqual([]);
  });

  it('tipo de promoção: "leve 3, pague 2" entra no registro de estratégias e o cálculo de hoje o usa', () => {
    const estrategias = criarEstrategiasV1().registrar('exemplo.leveNPagueMenosUm', LEVE_N_PAGUE_MENOS_UM).congelar();
    const promocao = {
      id: 'p1',
      nome: 'Leve 3, pague 2',
      ativo: true,
      tipoAlvo: 'geral',
      alvoIds: [],
      quantidadeMinima: 3,
      modoAplicacao: 'exemplo.leveNPagueMenosUm',
      desconto: { modo: 'valor' as const, centavos: centavos(1) },
      origemIds: null,
    };
    const linhas = [
      { produtoId: 'a', categoriaId: null, colecaoId: null, quantidade: 3, subtotalCentavos: centavos(3000) },
    ];
    expect(calcularPromocoesV1(linhas, [promocao], null, estrategias).totalCentavos).toBe(1000);
    expect(LEVE_N_PAGUE_MENOS_UM.descreverCondicao(3)).toBe('Leve 3, pague 2');
  });

  it('um módulo que depende de outro inexistente é recusado na montagem', () => {
    expect(() =>
      criarComposicaoDoApp(appComExemplo([]).app.adaptadores, undefined, [
        ...MODULOS_DE_DADOS,
        { ...DADOS_DO_EXEMPLO, dependeDe: ['moduloInexistente'] },
      ]),
    ).toThrow('exemplo: depende de moduloInexistente, que não existe');
  });

  it('etapa da cascata (E-01 / F7-T01): fidelidade entra pelo registro sem editar o motor', () => {
    const etapas = criarEtapasDoCheckoutV2()
      .registrar('exemplo.fidelidade@1', {
        id: 'exemplo.fidelidade@1',
        ordem: 350,
        executar(estado) {
          const baseCentavos = estado.restantePorItem.reduce((a, b) => centavos(a + b), centavos(0));
          const valorCentavos = centavos(Math.min(baseCentavos, 500));
          const proximo = aplicarDescontoNosItens(
            estado,
            estado.itens.map((_, i) => i),
            valorCentavos,
          );
          return {
            ...estado,
            ...proximo,
            ajustes: [
              ...estado.ajustes,
              {
                chave: 'exemplo:fidelidade',
                tipo: 'FIDELIDADE',
                refId: null,
                nome: 'Fidelidade',
                config: { modo: 'valor', centavos: centavos(500) },
                baseCentavos,
                valorCentavos,
                automatico: true,
                desligado: false,
              },
            ],
          };
        },
      })
      .congelar();
    const r = calcularCheckoutV2(
      [
        {
          produtoId: 'p1',
          nome: 'Produto',
          quantidade: 1,
          preco: {
            precoUnitarioCentavos: centavos(5000),
            precoTabelaCentavos: centavos(5000),
            origemPreco: 'TABELA',
            regraId: null,
            regraNome: null,
          },
          precoCustoCentavos: centavos(0),
          categoriaId: null,
          colecaoId: null,
        },
      ],
      {
        ...REGISTROS_DO_CHECKOUT,
        contexto: {
          origemId: null,
          regra: null,
          promocoes: [],
          pagamentos: configDePagamentosDasFormas({}, REGISTROS.formasDePagamento),
          formaId: 'pix',
        },
        descontoManual: { modo: 'valor', centavos: centavos(300) },
        descontosDesligados: [],
      },
      etapas,
    );
    expect(r.ajustes.map((a) => [a.tipo, a.valorCentavos])).toEqual([
      ['FIDELIDADE', 500],
      ['MANUAL', 300],
    ]);
    expect(r.totalCentavos).toBe(4200);
  });

  it('relatórios (E-14 / F9-T02): relatório customizado entra pelo registro sem editar relatorios/', () => {
    const registro = criarRegistroDeRelatorios()
      .registrar('exemplo.margemPorLoja', {
        id: 'exemplo.margemPorLoja',
        titulo: 'Margem por loja',
        escopo: 'empresa',
        permissao: 'auditoria.empresa',
        fonte: 'resumos',
        requerRecurso: 'relatoriosAvancados',
      })
      .congelar();
    expect(conferirContratoDeRelatorios(registro)).toEqual([]);
    expect(registro.tem('exemplo.margemPorLoja')).toBe(true);
  });
});
