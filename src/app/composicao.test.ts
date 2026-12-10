import { describe, expect, it } from 'vitest';

import { criarComposicaoDoApp } from './composicao';
import { SEM_CONTAGEM_DE_USO } from '@plataforma/aplicacao/portas';
import { erroApp, falha } from '@plataforma/dominio/erros';
import { criarArmazenamentoEmMemoria, criarGeradorSequencial, criarRelogioManual } from '@plataforma/infra/adaptadores';
import { criarAutenticacaoEmMemoria } from '@plataforma/infra/auth/memoria';
import { criarParticipacoesEmMemoria } from '@plataforma/infra/participacoes/memoria';
import { resolverPermissoes } from '@plataforma/acesso/acesso';
import { criarFonteEmMemoria } from '@plataforma/infra/fonteDeDados';
import { criarBancoEmMemoria } from '@plataforma/infra/unidadeDeTrabalho/memoria';

function composicaoEmMemoria() {
  const relogio = criarRelogioManual(new Date('2026-12-10T12:00:00Z'));
  const banco = criarBancoEmMemoria(relogio);
  const armazenamento = criarArmazenamentoEmMemoria();
  const app = criarComposicaoDoApp({
    criarFonteDeDados: (colecoes) => criarFonteEmMemoria(banco, colecoes),
    relogio,
    geradorDeId: criarGeradorSequencial(),
    armazenamento,
    contadorDeUso: SEM_CONTAGEM_DE_USO,
    autenticacao: criarAutenticacaoEmMemoria([], { uid: 'u1', email: 'u1@teste.local' }),
    appVersao: '0.0.0+teste',
    participacoes: criarParticipacoesEmMemoria({
      u1: {
        admin: false,
        participacoes: [
          { empresaId: 'crodiloja', papelEmpresa: 'gerente', lojas: {}, permissoes: resolverPermissoes('gerente', {}) },
        ],
      },
    }),
  });
  return { app, banco, armazenamento };
}

const CONTA = { uid: 'u1', email: 'u1@teste.local' };
const LOJA = { empresaId: 'crodiloja', lojaId: 'principal' };

describe('raiz de composição', () => {
  it('a sessão grava nos caminhos de hoje (layout raiz) pelas coleções declaradas dos módulos', () => {
    const { app, banco } = composicaoEmMemoria();
    expect(app.colecoes.chaves()).toContain('loja/Vendas');
    const sessao = app.abrirSessao(CONTA, LOJA);
    const lote = sessao.unidadeDeTrabalho.lote();
    lote.criar({ colecao: 'loja/Vendas', id: sessao.geradorDeId.novoId() }, { total: 1 });
    lote.mesclar({ colecao: 'loja/Configuracoes/formasPagamento' }, { pix: {} });
    expect(lote.enviar().ok).toBe(true);
    expect(banco.caminhos()).toEqual(['Configuracoes/formasPagamento', 'Vendas/id-1']);
    expect(sessao.dados.caminhos.layout).toBe('raiz');
    expect(sessao.relogio.agora()).toEqual(new Date('2026-12-10T12:00:00Z'));
    expect(sessao.contadorDeUso).toBe(SEM_CONTAGEM_DE_USO);
  });

  it('recusa abrir sessão de outra empresa ou loja enquanto os dados estão na raiz', () => {
    const { app } = composicaoEmMemoria();
    expect(() => app.abrirSessao(CONTA, { ...LOJA, empresaId: 'outra' })).toThrow('não outra/principal');
  });

  it('entrar na loja resolve as participações: a sessão tem a conta, o contexto e o ator (F4-T01.a)', async () => {
    const { app } = composicaoEmMemoria();
    const membro = await app.entrarNaLoja(CONTA, LOJA);
    if (!membro.ok) throw new Error('esperava sucesso');
    const estado = membro.valor.sessao.getState();
    expect(estado.contexto).toEqual({ uid: 'u1', ...LOJA });
    expect(membro.valor.contexto).toEqual(estado.contexto);
    expect(estado.ator.permissoes.empresa).toContain('pdv.vender');
    // Quem não participa entra sem acesso (o gate da F4-T06 mostra "sem acesso"); sem ator, também.
    const estranho = await app.entrarNaLoja({ uid: 'u9', email: null }, LOJA);
    expect(estranho.ok && estranho.valor.sessao.getState().ator.permissoes.empresa).toEqual([]);
    expect(app.abrirSessao(CONTA, LOJA).sessao.getState().ator.admin).toBe(false);
  });

  it('se as participações falham, não abre a sessão', async () => {
    const { app } = composicaoEmMemoria();
    const comFalha = criarComposicaoDoApp({
      ...app.adaptadores,
      participacoes: { daConta: () => Promise.resolve(falha(erroApp('rede.indisponivel'))) },
    });
    expect(await comFalha.entrarNaLoja(CONTA, LOJA)).toMatchObject({
      ok: false,
      erro: { codigo: 'rede.indisponivel' },
    });
  });

  it('seleções da sessão: as chaves antigas passam para as da sessão e são validadas contra as listas (F4-T01.b)', () => {
    const { app, armazenamento } = composicaoEmMemoria();
    armazenamento.gravar('crodiloja_event_id', 'beta');
    armazenamento.gravar('crodiloja_selected_deposit', 'deposito-excluido');
    const { selecoes, colecoes } = app.abrirSessao(CONTA, LOJA);
    expect(armazenamento.ler('crodiloja_event_id')).toBeNull();
    expect(armazenamento.ler('origens:u1:crodiloja:principal:atual')).toBe('"beta"');
    expect(selecoes.origemAtual.getState().valor).toBe('beta');
    expect(selecoes.depositoSelecionado.getState().valor).toBe('deposito-excluido');
    colecoes.origens.receber([{ id: 'alfa' }, { id: 'beta' }]);
    colecoes.depositos.receber([{ id: 'feira' }]);
    expect(selecoes.origemAtual.getState().valor).toBe('beta');
    expect(selecoes.depositoSelecionado.getState().valor).toBe('all');
  });

  it('sem nada guardado, o depósito começa em "todos" e a origem, vazia até as origens chegarem', () => {
    const { app } = composicaoEmMemoria();
    const { selecoes, colecoes } = app.abrirSessao(CONTA, LOJA);
    expect(selecoes.depositoSelecionado.getState().valor).toBe('all');
    expect(selecoes.origemAtual.getState().valor).toBe('');
    colecoes.origens.receber([{ id: 'alfa' }]);
    expect(selecoes.origemAtual.getState().valor).toBe('alfa');
  });

  it('o armazenamento da sessão usa chaves da conta, da empresa e da loja', () => {
    const { app, armazenamento } = composicaoEmMemoria();
    app.abrirSessao(CONTA, LOJA).armazenamento.gravarJson('pdv', 'carrinho', []);
    expect(armazenamento.chaves()).toEqual(['pdv:u1:crodiloja:principal:carrinho']);
  });
});

describe('raiz de composição: eventos e extensões (F3-T10)', () => {
  it('registra os eventos declarados pelos módulos e congela os registros de extensão vazios', () => {
    const { app } = composicaoEmMemoria();
    expect(app.eventos.chaves()).toEqual([
      'EstoqueAjustado@1',
      'VendaRegistrada@1',
      'VendaEditada@1',
      'VendaCancelada@1',
    ]);
    expect(app.extensoes.assinantesDeEventos.chaves()).toEqual([]);
    expect(app.extensoes.contribuidoresDoLoteDeVenda.congelado).toBe(true);
  });

  it('aceita entradas de teste do app antes de congelar e recusa assinante de evento que não existe', () => {
    const adaptadores = composicaoEmMemoria().app.adaptadores;
    const app = criarComposicaoDoApp(adaptadores, (r) => {
      r.assinantesDeEventos.registrar('avisoDeTeste', { tipos: ['VendaRegistrada'], reagir: () => undefined });
      r.contribuidoresDoLoteDeVenda.registrar('resumoDeTeste', { contribuir: () => undefined });
    });
    expect(app.extensoes.assinantesDeEventos.chaves()).toEqual(['avisoDeTeste']);
    expect(app.extensoes.contribuidoresDoLoteDeVenda.chaves()).toEqual(['resumoDeTeste']);
    expect(() => app.extensoes.assinantesDeEventos.registrar('tarde', { tipos: [], reagir: () => undefined })).toThrow(
      'congelado',
    );
    expect(() =>
      criarComposicaoDoApp(adaptadores, (r) => {
        r.assinantesDeEventos.registrar('errado', { tipos: ['VendaSumiu'], reagir: () => undefined });
      }),
    ).toThrow('errado: VendaSumiu');
  });
});
