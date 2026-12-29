import { describe, expect, it, vi } from 'vitest';

import { observarAlertas } from './alertasDaSessao';
import { criarComposicaoDoApp } from './composicao';
import { criarFormasV1 } from '@modulos/pagamentos/publico/dominio';
import { centavos } from '@plataforma/dominio/dinheiro';
import { SEM_CONTAGEM_DE_USO } from '@plataforma/aplicacao/portas';
import { erroApp, falha } from '@plataforma/dominio/erros';
import { criarArmazenamentoEmMemoria, criarGeradorSequencial, criarRelogioManual } from '@plataforma/infra/adaptadores';
import { criarAutenticacaoEmMemoria } from '@plataforma/infra/auth/memoria';
import { criarParticipacoesEmMemoria } from '@plataforma/infra/participacoes/memoria';
import { resolverPermissoes } from '@plataforma/acesso/acesso';
import { criarFonteEmMemoria } from '@plataforma/infra/fonteDeDados';
import { criarBancoEmMemoria } from '@plataforma/infra/unidadeDeTrabalho/memoria';

/** `membro`: a conta também é membro da `crodiloja` (padrão: só quem não é admin). */
function composicaoEmMemoria(
  opcoes: { readonly admin?: boolean; readonly membro?: boolean; readonly falhaAoLer?: 'empresa' | 'loja' } = {},
) {
  const relogio = criarRelogioManual(new Date('2026-12-10T12:00:00Z'));
  const banco = criarBancoEmMemoria(relogio);
  const armazenamento = criarArmazenamentoEmMemoria();
  const app = criarComposicaoDoApp({
    criarFonteDeDados: (colecoes) => {
      const fonte = criarFonteEmMemoria(banco, colecoes);
      const semRede = () => Promise.reject(erroApp('rede.indisponivel'));
      // A leitura da empresa (F12-T06, AF-21) ou da loja (F14-T05, AF-51) falha: sem rede e sem cache, ou regra que nega.
      if (opcoes.falhaAoLer === 'empresa') {
        const leitor = fonte.leitorGlobal();
        return { ...fonte, leitorGlobal: () => ({ ...leitor, lerDocumento: semRede }) };
      }
      if (opcoes.falhaAoLer !== 'loja') return fonte;
      return {
        ...fonte,
        abrirSessao: (contexto) => {
          const sessao = fonte.abrirSessao(contexto);
          const lerDocumento: typeof sessao.leitor.lerDocumento = (alvo) =>
            alvo.colecao.endsWith('Lojas') ? semRede() : sessao.leitor.lerDocumento(alvo);
          return { ...sessao, leitor: { ...sessao.leitor, lerDocumento } };
        },
      };
    },
    relogio,
    geradorDeId: criarGeradorSequencial(),
    armazenamento,
    contadorDeUso: SEM_CONTAGEM_DE_USO,
    autenticacao: criarAutenticacaoEmMemoria(
      [],
      opcoes.admin ? { uid: 'u1', email: 'u1@teste.local', admin: true } : { uid: 'u1', email: 'u1@teste.local' },
    ),
    appVersao: '0.0.0+teste',
    participacoes: criarParticipacoesEmMemoria({
      u1: {
        admin: Boolean(opcoes.admin),
        participacoes: !(opcoes.membro ?? !opcoes.admin)
          ? []
          : [
              {
                empresaId: 'crodiloja',
                papelEmpresa: 'gerente',
                lojas: {},
                permissoes: resolverPermissoes('gerente', {}),
              },
            ],
        lojasPorEmpresa: { crodiloja: ['principal', 'filial'] },
      },
    }),
  });
  return { app, banco, armazenamento, relogio };
}

const CONTA = { uid: 'u1', email: 'u1@teste.local' };
const LOJA = { empresaId: 'crodiloja', lojaId: 'principal' };

describe('raiz de composição (v2)', () => {
  it('a sessão grava no layout empresas (Empresas/{empresaId}/…) pelas coleções declaradas', () => {
    const { app, banco } = composicaoEmMemoria();
    expect(app.colecoes.chaves()).toContain('loja/Vendas');
    const sessao = app.abrirSessao(CONTA, LOJA);
    const lote = sessao.unidadeDeTrabalho.lote();
    lote.criar({ colecao: 'loja/Vendas', id: sessao.geradorDeId.novoId() }, { total: 1 });
    lote.mesclar({ colecao: 'loja/Configuracoes/formasPagamento' }, { pix: {} });
    expect(lote.enviar().ok).toBe(true);
    expect(banco.caminhos()).toEqual([
      'Empresas/crodiloja/Lojas/principal/Configuracoes/formasPagamento',
      'Empresas/crodiloja/Lojas/principal/Vendas/id-1',
    ]);
    expect(sessao.dados.caminhos.layout).toBe('empresas');
    expect(sessao.relogio.agora()).toEqual(new Date('2026-12-10T12:00:00Z'));
    expect(sessao.contadorDeUso).toBe(SEM_CONTAGEM_DE_USO);
  });

  it('aceita abrir sessão de outra empresa e outra loja (D-25, D-56)', () => {
    const { app } = composicaoEmMemoria();
    const s = app.abrirSessao(CONTA, { empresaId: 'outra', lojaId: 'l2' });
    expect(s.contexto).toEqual({ uid: 'u1', empresaId: 'outra', lojaId: 'l2' });
  });

  it('entrar na loja resolve participações, situação (D-83), fuso da loja e ultimoContexto', async () => {
    const { app, banco } = composicaoEmMemoria();
    banco.semear('Empresas/crodiloja', {
      situacao: 'em_teste',
      assinatura: {
        limites: { lojas: null, produtos: null, depositos: null, membros: null, fotos: null, vendasMes: null },
        recursos: { lotes: true },
        testeAte: new Date('2026-12-01T00:00:00Z'),
      },
      formatoDosDados: 2,
      situacaoLojas: { principal: 'ativa', filial: 'encerrada' },
    });
    banco.semear('Empresas/crodiloja/Lojas/principal', { localizacao: { fusoHorario: 'America/Manaus' } });

    const membro = await app.entrarNaLoja(CONTA, LOJA);
    if (!membro.ok) throw new Error('esperava sucesso');
    const estado = membro.valor.sessao.getState();
    expect(estado.contexto).toEqual({ uid: 'u1', ...LOJA });
    expect(estado.ator.permissoes.empresa).toContain('pdv.vender');
    expect(estado.recursos).toEqual({ lotes: true });
    expect(estado.avisos).toEqual(['empresa.testeVencido']);
    expect(estado.soLeitura).toBe(false);
    // A última loja vai pelo repositório do usuário, sem segurar a entrada (F12-T06, AF-12).
    await vi.waitFor(() => expect(banco.ler('Usuarios/u1')?.['ultimoContexto']).toEqual(LOJA));

    // Empresa suspensa → entra em somente leitura
    banco.semear('Empresas/crodiloja', {
      situacao: 'suspensa',
      assinatura: { limites: {}, recursos: {}, testeAte: null },
      formatoDosDados: 2,
      situacaoLojas: { principal: 'ativa' },
    });
    const suspensa = await app.entrarNaLoja(CONTA, LOJA);
    expect(suspensa.ok && suspensa.valor.sessao.getState().soLeitura).toBe(true);

    // Empresa encerrada → nega acesso para não-admin
    banco.semear('Empresas/crodiloja', {
      situacao: 'encerrada',
      assinatura: { limites: {}, recursos: {}, testeAte: null },
      formatoDosDados: 2,
      situacaoLojas: { principal: 'ativa' },
    });
    const encerrada = await app.entrarNaLoja(CONTA, LOJA);
    expect(encerrada.ok ? null : encerrada.erro.codigo).toBe('acesso.negado');

    // Quem não participa entra sem acesso (o gate da F4-T06 mostra "sem acesso")
    const estranho = await app.entrarNaLoja({ uid: 'u9', email: null }, LOJA);
    expect(estranho.ok && estranho.valor.sessao.getState().ator.permissoes.empresa).toEqual([]);
  });

  it('a empresa num formatoDosDados que o app não conhece não abre; a leitura fora do formato vai para o ErrosApp (F14-T01, AF-26)', async () => {
    const { app, banco } = composicaoEmMemoria();
    const empresa = { situacao: 'ativa', situacaoLojas: { principal: 'ativa' } };
    for (const formato of [{ formatoDosDados: 3 }, { formatoDosDados: 1 }, {}]) {
      banco.semear('Empresas/crodiloja', { ...empresa, ...formato });
      expect(await app.entrarNaLoja(CONTA, LOJA)).toMatchObject({
        ok: false,
        erro: { codigo: 'empresa.formatoDesconhecido', detalhes: { empresaId: 'crodiloja' } },
      });
    }
    banco.semear('Empresas/crodiloja', { ...empresa, formatoDosDados: 2 });
    banco.semear('Empresas/crodiloja/Lojas/principal', { localizacao: { fusoHorario: 'America/Manaus' } });
    const r = await app.entrarNaLoja(CONTA, LOJA);
    // A empresa e a loja destas fixtures estão fora do formato: a entrada segue (D-18), e o problema vai uma vez.
    expect(r.ok && r.valor.sessao.getState().contexto).toEqual({ uid: 'u1', ...LOJA });
    await vi.waitFor(() => {
      const mensagens = banco
        .caminhos()
        .filter((c) => c.startsWith('ErrosApp/'))
        .map((c) => banco.ler(c)?.['mensagem']);
      expect(mensagens).toEqual(
        expect.arrayContaining([
          expect.stringMatching(/^Documento fora do formato em global\/Empresas: /),
          expect.stringMatching(/^Documento fora do formato em empresa\/Lojas: /),
        ]),
      );
    });
  });

  // O erro volta para o gate: a empresa (F12-T06, AF-21) e a loja (F14-T05, AF-51; antes, abria no fuso padrão).
  it.each(['empresa', 'loja'] as const)('a leitura da %s que falha não abre a sessão', async (falhaAoLer) => {
    const { app } = composicaoEmMemoria({ falhaAoLer });
    expect(await app.entrarNaLoja(CONTA, LOJA)).toMatchObject({ ok: false, erro: { codigo: 'rede.indisponivel' } });
  });

  it('admin numa empresa de cliente: pede o motivo, entra depois do registro e não pede de novo na mesma empresa (F12-T06, D-71)', async () => {
    const { app, banco } = composicaoEmMemoria({ admin: true });
    banco.semear('Empresas/crodiloja', {
      situacao: 'ativa',
      formatoDosDados: 2,
      situacaoLojas: { principal: 'ativa', filial: 'ativa' },
    });

    const semMotivo = await app.entrarNaLoja(CONTA, LOJA);
    expect(semMotivo).toMatchObject({
      ok: false,
      erro: { codigo: 'acesso.motivoNecessario', detalhes: { empresaId: 'crodiloja' } },
    });
    expect(banco.caminhos().filter((c) => c.includes('/Auditoria/'))).toEqual([]);

    expect((await app.admin.registrarAcessoDaPlataforma('crodiloja', 'Suporte ao titular')).ok).toBe(true);
    const acessos = banco.caminhos().filter((c) => c.startsWith('Empresas/crodiloja/Auditoria/AcessoDaPlataforma-'));
    expect(acessos).toHaveLength(1);
    expect(banco.ler(acessos[0] ?? '')).toMatchObject({
      evento: 'AcessoDaPlataforma',
      resumo: 'Suporte ao titular',
      uid: 'u1',
    });

    const comMotivo = await app.entrarNaLoja(CONTA, LOJA);
    expect(comMotivo.ok && comMotivo.valor.sessao.getState().ator.admin).toBe(true);
    expect((await app.entrarNaLoja(CONTA, { empresaId: 'crodiloja', lojaId: 'filial' })).ok).toBe(true);
    // Outra empresa pede de novo.
    expect(await app.entrarNaLoja(CONTA, { empresaId: 'outra', lojaId: 'principal' })).toMatchObject({
      ok: false,
      erro: { codigo: 'acesso.motivoNecessario' },
    });
  });

  it('admin que também é membro da empresa entra sem motivo: não é acesso da plataforma (D-71)', async () => {
    const { app, banco } = composicaoEmMemoria({ admin: true, membro: true });
    banco.semear('Empresas/crodiloja', {
      situacao: 'ativa',
      formatoDosDados: 2,
      situacaoLojas: { principal: 'ativa' },
    });
    expect((await app.entrarNaLoja(CONTA, LOJA)).ok).toBe(true);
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

  const origem = (id: string) => ({ id, nome: id, depositoId: null, excluido: false });

  it('seleções da sessão: as chaves antigas passam para as da sessão e são validadas contra as listas (F4-T01.b)', () => {
    const { app, armazenamento } = composicaoEmMemoria();
    armazenamento.gravar('crodiloja_event_id', 'beta');
    armazenamento.gravar('crodiloja_selected_deposit', 'deposito-excluido');
    const { selecoes, colecoes } = app.abrirSessao(CONTA, LOJA);
    expect(armazenamento.ler('crodiloja_event_id')).toBeNull();
    expect(armazenamento.ler('origens:u1:crodiloja:principal:atual')).toBe('"beta"');
    expect(selecoes.origemAtual.getState().valor).toBe('beta');
    expect(selecoes.depositoSelecionado.getState().valor).toBe('deposito-excluido');
    // F13-T01: as coleções guardam as entidades; as seleções validam contra elas (F13-T03: o depósito contra os ativos;
    // vazio é "todos", D-97 D).
    colecoes.origens.receber([origem('alfa'), origem('beta')]);
    colecoes.depositos.receber([{ id: 'feira', nome: 'Feira', descricao: '', padrao: false, excluido: false }]);
    expect(selecoes.origemAtual.getState().valor).toBe('beta');
    expect(selecoes.depositoSelecionado.getState().valor).toBe('');
  });

  it('sem nada guardado, o depósito começa em "todos" e a origem, vazia até as origens chegarem', () => {
    const { app } = composicaoEmMemoria();
    const { selecoes, colecoes } = app.abrirSessao(CONTA, LOJA);
    expect(selecoes.depositoSelecionado.getState().valor).toBe('');
    expect(selecoes.origemAtual.getState().valor).toBe('');
    colecoes.origens.receber([origem('alfa')]);
    expect(selecoes.origemAtual.getState().valor).toBe('alfa');
  });

  it('o "todos" guardado até a v2.0.2 como \'all\' é apagado ao abrir a sessão, na chave nova e na antiga (D-97, D)', () => {
    const chave = 'estoque:u1:crodiloja:principal:depositoSelecionado';
    const daSessao = composicaoEmMemoria();
    daSessao.armazenamento.gravar(chave, '"all"');
    expect(daSessao.app.abrirSessao(CONTA, LOJA).selecoes.depositoSelecionado.getState().valor).toBe('');
    expect(daSessao.armazenamento.ler(chave)).toBeNull();
    const antiga = composicaoEmMemoria();
    antiga.armazenamento.gravar('crodiloja_selected_deposit', 'all');
    expect(antiga.app.abrirSessao(CONTA, LOJA).selecoes.depositoSelecionado.getState().valor).toBe('');
    expect(antiga.armazenamento.ler(chave)).toBeNull();
    expect(antiga.armazenamento.ler('crodiloja_selected_deposit')).toBeNull();
  });

  it('o armazenamento da sessão usa chaves da conta, da empresa e da loja', () => {
    const { app, armazenamento } = composicaoEmMemoria();
    app.abrirSessao(CONTA, LOJA).armazenamento.gravarJson('pdv', 'carrinho', []);
    expect(armazenamento.chaves()).toEqual(['pdv:u1:crodiloja:principal:carrinho']);
  });
});

describe('raiz de composição: eventos e extensões (F3-T10)', () => {
  it('registra os eventos declarados pelos módulos e congela os registros de extensão', () => {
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

  it('monta os registros do domínio: a extensão registra antes de congelar, e a sessão usa os mesmos (F14-T02.b, AF-29)', async () => {
    const adaptadores = composicaoEmMemoria().app.adaptadores;
    const app = criarComposicaoDoApp(adaptadores, (r) => {
      r.formasDePagamento.registrar('vale', { ...criarFormasV1().exigir('pix'), rotulo: 'Vale' });
      r.estrategiasDePromocao.registrar('leve3', {
        calcular: () => ({ descontoCentavos: centavos(0), multiplicador: 0 }),
        descreverCondicao: () => 'Leve 3',
      });
    });
    const sessao = app.abrirSessao(CONTA, LOJA);
    expect(sessao.registros.formasDePagamento.chaves()).toEqual(['pix', 'dinheiro', 'debito', 'credito', 'vale']);
    expect(sessao.registros.estrategiasDePromocao.chaves()).toEqual(['lote', 'atingiu', 'leve3']);
    expect(sessao.registros.relatorios.chaves()).toEqual(['relatorios.kpisPeriodo', 'relatorios.rankingCategoriasPdv']);
    for (const registro of Object.values(sessao.registros)) expect(registro.congelado).toBe(true);
    expect(() => sessao.registros.tiposDeProduto.registrar('kit', { baixa: () => [] })).toThrow('congelado');
    // O repositório das formas lê a configuração com o registro montado: a forma da extensão já vem (desligada).
    expect(Object.keys(await sessao.repositorios.formas.lerVigenteEm(new Date()))).toContain('vale');
  });

  it('recusa na montagem um relatório ou um tipo de movimento com uma ação que não foi declarada (F14-T02.b, D-47)', () => {
    const adaptadores = composicaoEmMemoria().app.adaptadores;
    expect(() =>
      criarComposicaoDoApp(adaptadores, (r) => {
        r.relatorios.registrar('exemplo.r', {
          id: 'exemplo.r',
          titulo: 'Exemplo',
          escopo: 'loja',
          permissao: 'exemplo.naoExiste',
          fonte: 'resumos',
        });
      }),
    ).toThrow('exemplo.r: permissão "exemplo.naoExiste" não é uma ação declarada');
    expect(() =>
      criarComposicaoDoApp(adaptadores, (r) => {
        r.tiposDeMovimento.registrar('PERDA', { sinal: 'saida', exigeMotivo: true, acao: 'estoque.perder' });
      }),
    ).toThrow('movimento PERDA: ação "estoque.perder" não declarada');
  });

  it('monta as fontes de alerta: a extensão registra, e a sessão as roda pela configuração da empresa (F14-T02.c, D-61)', async () => {
    const { app: base } = composicaoEmMemoria();
    const app = criarComposicaoDoApp(base.adaptadores, (r) => {
      r.fontesDeAlerta.registrar('teste', {
        avaliar: ({ hoje, configuracao }) => [
          { nivel: 'info', mensagem: `${hoje}: ${String((configuracao['teste'] as { nome: string }).nome)}` },
        ],
      });
    });
    const sem = criarComposicaoDoApp(base.adaptadores).abrirSessao(CONTA, LOJA);
    expect(sem.alertas.fontes.chaves()).toEqual([]);
    const sessao = app.abrirSessao(CONTA, LOJA);
    expect(sessao.alertas.fontes.congelado).toBe(true);
    expect(sessao.alertas.fontes.chaves()).toEqual(['teste']);
    expect(sessao.alertas.hoje()).toBe('2026-12-10');
    expect(sessao.alertas.temRecurso('lotes')).toBe(false);
    const recebidos: unknown[] = [];
    const parar = observarAlertas(sessao.alertas, sessao.colecoes, (a) => recebidos.push(a), vi.fn());
    const lote = sessao.unidadeDeTrabalho.lote();
    lote.mesclar({ colecao: 'empresa/Configuracoes/alertas' }, { teste: { ativo: true, nome: 'Loja' } });
    expect(lote.enviar().ok).toBe(true);
    await vi.waitFor(() =>
      expect(recebidos).toEqual([[{ fonte: 'teste', nivel: 'info', mensagem: '2026-12-10: Loja' }]]),
    );
    parar();
  });
  it('o uso do plano: com limite de cadastro, a sessão ouve o Uso/atual ao ligar as coleções; sem limite, não (F14-T03.b, D-102)', async () => {
    const { app, banco } = composicaoEmMemoria();
    banco.semear('Empresas/crodiloja/Uso/atual', { produtos: 3 });
    const gerente = { admin: false, permissoes: resolverPermissoes('gerente', {}) };
    const comLimite = app.abrirSessao(CONTA, LOJA, gerente, { assinatura: { limites: { produtos: 5 }, recursos: {} } });
    expect(comLimite.sessao.getState()).toMatchObject({ limites: { produtos: 5 }, usoDoPlano: null });
    const parar = comLimite.ligarColecoes(() => undefined);
    await vi.waitFor(() => expect(comLimite.sessao.getState().usoDoPlano).toMatchObject({ produtos: 3 }));
    parar();

    const semLimite = app.abrirSessao(CONTA, LOJA, gerente);
    const pararSem = semLimite.ligarColecoes(() => undefined);
    await new Promise((resolver) => setTimeout(resolver, 0));
    expect(semLimite.sessao.getState().usoDoPlano).toBeNull();
    pararSem();
  });
});
