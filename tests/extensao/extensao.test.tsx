// @vitest-environment jsdom
// Teste de extensibilidade (F4-T08.d; DoD-27): o módulo de exemplo entra no app sem editar `src/modulos/`. Desde a
// F14-T02.f (AF-29), tudo passa pela montagem do app: os registros pela raiz de composição, a interface pela
// `montarInterfaceDoApp`, a visibilidade pelas regras do shell e o provedor pelo registro dos provedores.
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import {
  DADOS_DO_EXEMPLO,
  LEVE_N_PAGUE_MENOS_UM,
  registrarExtensoesDoExemplo,
  registrarProvedorDoExemplo,
  UI_DO_EXEMPLO,
} from './moduloDeExemplo';
import { TelaDoExemplo } from './TelaDoExemplo';
import { observarAlertas } from '@app/alertasDaSessao';
import { criarComposicaoDoApp } from '@app/composicao';
import { podeVerAba, podeVerSecao } from '@app/layout/permissoesDeTela';
import { ComProvedoresDoShell } from '@app/layout/provedoresDoShell';
import { montarProvedoresDoShell } from '@app/layout/registroDosProvedores';
import { MODULOS_DE_DADOS } from '@app/modulos';
import { MODULOS_DE_UI, montarInterfaceDoApp } from '@app/modulos.ui';
import { ContextoDaConexao } from '@app/providers/conexao';
import { configDePagamentosDasFormas } from '@modulos/pagamentos/publico/dominio';
import { calcularPromocoesV1 } from '@modulos/promocoes/publico/dominio';
import { conferirContratoDeRelatorios } from '@modulos/relatorios/publico/dominio';
import { aplicarDescontoNosItens, calcularCheckoutV2, criarEtapasDoCheckoutV2 } from '@modulos/vendas/publico/dominio';
import { resolverPermissoes } from '@plataforma/acesso/acesso';
import type { Alerta } from '@plataforma/alertas/alertas';
import { centavos } from '@plataforma/dominio/dinheiro';
import { SEM_CONTAGEM_DE_USO } from '@plataforma/aplicacao/portas';
import { criarArmazenamentoEmMemoria, criarGeradorSequencial, criarRelogioManual } from '@plataforma/infra/adaptadores';
import { criarAutenticacaoEmMemoria } from '@plataforma/infra/auth/memoria';
import { criarFonteEmMemoria } from '@plataforma/infra/fonteDeDados';
import { criarParticipacoesEmMemoria } from '@plataforma/infra/participacoes/memoria';
import { criarBancoEmMemoria } from '@plataforma/infra/unidadeDeTrabalho/memoria';
import { conferirPartesDeUi } from '@plataforma/registros/modulo';
import { ProvedorDeSlots, Slot } from '@plataforma/ui/layout/Slots';
import { ProvedorDaSessao } from '@plataforma/ui/sessao/ProvedorDaSessao';
import { vendaDoPdvDeTeste } from '../suporte/vendaDoPdv';
import { REGISTROS, REGISTROS_DO_CHECKOUT } from '../suporte/registros';

const CONTA = { uid: 'u1', email: 'u1@teste.local' };
const LOJA = { empresaId: 'crodiloja', lojaId: 'principal' };
const GERENTE = { admin: false, permissoes: resolverPermissoes('gerente', {}) };
const SEM_ACESSO_A_VENDAS = { admin: false, permissoes: { empresa: [], lojas: { principal: ['pdv.vender'] } } };

/** A interface do app com o exemplo, montada como o app monta a dele. */
const INTERFACE = montarInterfaceDoApp([...MODULOS_DE_UI, UI_DO_EXEMPLO]);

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

/** Uma sessão do app com o exemplo, para o ator e os recursos do plano dados. */
function sessaoCom(ator: typeof GERENTE, recursos: Record<string, boolean>) {
  const { app, banco } = appComExemplo([]);
  const sessao = app.abrirSessao(CONTA, LOJA, ator);
  sessao.sessao.setState({ recursos });
  return { sessao, banco };
}

describe('extensibilidade: um módulo novo sem editar modulos/ (DoD-27)', () => {
  it('rota, menu e aba: a montagem da interface do app junta a seção e a aba do exemplo, com o recurso do módulo', () => {
    expect(INTERFACE.secoes.map((s) => s.id)).toEqual([
      'pdv',
      'vendas',
      'produtos',
      'precos',
      'equipe',
      'empresa',
      'admin',
      'exemplo',
    ]);
    const secao = INTERFACE.secoes.at(-1);
    expect([secao?.Tela, secao?.requerRecurso]).toEqual([TelaDoExemplo, 'exemplo']);
    const aba = INTERFACE.abas.get('produtos')?.at(-1);
    expect([aba?.sub, aba?.requerRecurso]).toEqual(['exemplo', 'exemplo']);
    expect(conferirPartesDeUi([...MODULOS_DE_DADOS, DADOS_DO_EXEMPLO], [...MODULOS_DE_UI, UI_DO_EXEMPLO])).toEqual([]);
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

  it('ação, recurso e provedor: o shell mostra a seção e a aba só com a permissão e o recurso, e o provedor chega à tela', () => {
    const secao = INTERFACE.secoes.find((s) => s.id === 'exemplo');
    const aba = INTERFACE.abas.get('produtos')?.find((a) => a.sub === 'exemplo');
    if (!secao || !aba) throw new Error('o exemplo não entrou na interface');
    const estado = (ator: typeof GERENTE, recursos: Record<string, boolean>) =>
      sessaoCom(ator, recursos).sessao.sessao.getState();
    expect(podeVerSecao(secao, estado(GERENTE, { exemplo: true }))).toBe(true);
    expect(podeVerSecao(secao, estado(GERENTE, {}))).toBe(false);
    expect(podeVerSecao(secao, estado(SEM_ACESSO_A_VENDAS, { exemplo: true }))).toBe(false);
    expect(podeVerAba(aba, estado(GERENTE, { exemplo: true }))).toBe(true);
    expect(podeVerAba(aba, estado(GERENTE, {}))).toBe(false);

    // O provedor do exemplo, registrado no shell, chega à tela, por dentro dos provedores de hoje montados da sessão.
    const { sessao } = sessaoCom(GERENTE, { exemplo: true });
    const contexto = { sessao, onde: LOJA, errosApp: undefined, admin: undefined, abrirOrigens: () => undefined };
    render(
      <MemoryRouter>
        <ContextoDaConexao.Provider value={{ online: true, relogioDesajustado: false, desvioMs: 0 }}>
          <ProvedorDaSessao store={sessao.sessao}>
            <ComProvedoresDoShell provedores={montarProvedoresDoShell(registrarProvedorDoExemplo)} contexto={contexto}>
              <TelaDoExemplo />
            </ComProvedoresDoShell>
          </ProvedorDaSessao>
        </ContextoDaConexao.Provider>
      </MemoryRouter>,
    );
    expect(screen.getByText('Resumo de exemplo da loja principal')).toBeTruthy();
  });

  it('slot: o exemplo contribui no slot de outro módulo pela montagem do app, só com o recurso ligado', () => {
    const { sessao } = sessaoCom(GERENTE, { exemplo: true });
    const arvore = (
      <ProvedorDaSessao store={sessao.sessao}>
        <ProvedorDeSlots valor={INTERFACE.slots}>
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

  it('fonte de alerta: registrada na montagem, roda na sessão quando a configuração da empresa a liga e com o recurso', async () => {
    const produtos = [
      { id: 'a', excluido: false },
      { id: 'b', excluido: false },
      { id: 'c', excluido: true },
    ] as never;
    const avaliar = (recursos: Record<string, boolean>) => {
      const { sessao, banco } = sessaoCom(GERENTE, recursos);
      banco.semear('Empresas/crodiloja/Configuracoes/alertas', { 'exemplo.produtos': { ativo: true, acimaDe: 1 } });
      expect(sessao.alertas.fontes.chaves()).toEqual(['exemplo.produtos']);
      sessao.colecoes.produtos.receber(produtos);
      const recebidos: (readonly Alerta[])[] = [];
      const parar = observarAlertas(sessao.alertas, sessao.colecoes, (a) => recebidos.push(a), vi.fn());
      return { recebidos, parar };
    };
    const ligada = avaliar({ exemplo: true });
    await vi.waitFor(() =>
      expect(ligada.recebidos).toEqual([
        [{ fonte: 'exemplo.produtos', nivel: 'info', mensagem: '2 produtos no catálogo' }],
      ]),
    );
    ligada.parar();
    const semRecurso = avaliar({});
    await new Promise((r) => setTimeout(r, 0));
    expect(semRecurso.recebidos).toEqual([]);
    semRecurso.parar();
  });

  it('tipo de promoção: "leve 3, pague 2" entra pela montagem, e o cálculo de hoje o usa com o registro da sessão', () => {
    const { sessao } = sessaoCom(GERENTE, {});
    const estrategias = sessao.registros.estrategiasDePromocao;
    expect(estrategias.congelado).toBe(true);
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

  it('relatórios (E-14 / F9-T02): relatório customizado entra pela montagem, com a permissão de uma ação declarada', () => {
    const { sessao } = sessaoCom(GERENTE, {});
    expect(conferirContratoDeRelatorios(sessao.registros.relatorios)).toEqual([]);
    expect(sessao.registros.relatorios.tem('exemplo.margemPorLoja')).toBe(true);
  });
});
