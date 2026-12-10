import { describe, expect, it } from 'vitest';

import { criarComposicaoDoApp } from './composicao';
import { SEM_CONTAGEM_DE_USO } from '@plataforma/aplicacao/portas';
import { criarArmazenamentoEmMemoria, criarGeradorSequencial, criarRelogioManual } from '@plataforma/infra/adaptadores';
import { criarAutenticacaoEmMemoria } from '@plataforma/infra/auth/memoria';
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
  });
  return { app, banco, armazenamento };
}

const SESSAO = { uid: 'u1', empresaId: 'crodiloja', lojaId: 'principal' };

describe('raiz de composição', () => {
  it('a sessão grava nos caminhos de hoje (layout raiz) pelas coleções declaradas dos módulos', () => {
    const { app, banco } = composicaoEmMemoria();
    expect(app.colecoes.chaves()).toContain('loja/Vendas');
    const sessao = app.abrirSessao(SESSAO);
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
    expect(() => app.abrirSessao({ ...SESSAO, empresaId: 'outra' })).toThrow('não outra/principal');
  });

  it('o armazenamento da sessão usa chaves da conta, da empresa e da loja', () => {
    const { app, armazenamento } = composicaoEmMemoria();
    app.abrirSessao(SESSAO).armazenamento.gravarJson('pdv', 'carrinho', []);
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
