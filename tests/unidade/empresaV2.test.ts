import { describe, expect, it } from 'vitest';

import { COLECOES_DECLARADAS, MODULOS_DE_DADOS } from '@app/modulos';
import { criarCriadorDeEmpresaV2, criarRepositorioDaEmpresaV2 } from '@modulos/empresa/publico/infra';
import { SEM_LIMITES } from '@plataforma/aplicacao/limites';
import { PLANO_INTERNO } from '@plataforma/assinatura/assinatura';
import { erroApp } from '@plataforma/dominio/erros';
import { criarContadorDeUsoV2 } from '@plataforma/infra/contadorDeUso';
import { criarFonteEmMemoria } from '@plataforma/infra/fonteDeDados';
import { criarContadoresV2 } from '@plataforma/infra/repositorioBaseV2';
import { criarBancoEmMemoria } from '@plataforma/infra/unidadeDeTrabalho/memoria';
import {
  COLECAO_DE_AUDITORIA,
  COLECAO_DE_EMPRESAS,
  COLECAO_DE_LOJAS,
  COLECAO_DE_MEMBROS,
  COLECAO_DOS_ALERTAS,
  COLECAO_DO_USO_ATUAL,
  COLECAO_DO_USO_DO_MES,
} from '@plataforma/modulo.dados';
import { chaveDaColecao, criarRegistroDeColecoes } from '@plataforma/registros/colecoes';
import { criarInicializadores } from '@plataforma/registros/inicializadores';

const CHAVES = {
  empresas: chaveDaColecao(COLECAO_DE_EMPRESAS),
  lojas: chaveDaColecao(COLECAO_DE_LOJAS),
  membros: chaveDaColecao(COLECAO_DE_MEMBROS),
  usoAtual: chaveDaColecao(COLECAO_DO_USO_ATUAL),
  usoDoMes: chaveDaColecao(COLECAO_DO_USO_DO_MES),
  alertas: chaveDaColecao(COLECAO_DOS_ALERTAS),
  auditoria: chaveDaColecao(COLECAO_DE_AUDITORIA),
};

describe('empresa v2: criarEmpresa, criarLoja, encerrarLoja e exportar (F8-T09, F8-T10)', () => {
  it('cria empresa completa com inicializadores, cria segunda loja, encerra e exporta JSON/CSV', async () => {
    const agora = new Date('2026-12-17T14:00:00Z');
    const relogio = { agora: () => agora };
    const banco = criarBancoEmMemoria(relogio);
    const fonte = criarFonteEmMemoria(banco, criarRegistroDeColecoes(COLECOES_DECLARADAS));
    let seq = 0;
    const geradorDeId = { novoId: () => `id-${++seq}` };

    const inicializadores = criarInicializadores();
    for (const m of MODULOS_DE_DADOS) {
      for (const [idx, init] of (m.inicializadores ?? []).entries()) {
        inicializadores.registrar(`${m.id}.${init.escopo}.${idx}`, init);
      }
    }
    inicializadores.congelar();

    const criarContador = (fusoHorario: string) =>
      criarContadorDeUsoV2({
        usoAtual: criarContadoresV2(CHAVES.usoAtual),
        usoDoMes: criarContadoresV2(CHAVES.usoDoMes),
        fusoHorario,
      });

    const criador = criarCriadorDeEmpresaV2({
      fonteDeDados: fonte,
      geradorDeId,
      relogio,
      uid: () => 'u-admin',
      appVersao: '0.0.0+test',
      chaves: CHAVES,
      inicializadores,
      criarContadorDeUso: criarContador,
    });

    const criada = await criador.criarEmpresa(
      {
        empresaId: 'nova-emp',
        nome: 'Nova Empresa',
        titularUid: 'u-titular',
        titularNome: 'Maria',
        nomeDaLoja: 'Loja Matriz',
      },
      'interno',
      PLANO_INTERNO,
      1,
    );
    expect(criada).toEqual({ ok: true, valor: { empresaId: 'nova-emp', lojaId: 'principal' } });
    expect(banco.ler('Empresas/nova-emp')?.['nome']).toBe('Nova Empresa');
    expect(banco.ler('Empresas/nova-emp/Uso/atual')).toMatchObject({ lojas: 1, membros: 1, depositos: 1 });
    expect(banco.ler('Empresas/nova-emp/Depositos/principal')?.['nome']).toBe('Principal');
    expect(banco.ler('Empresas/nova-emp/Estoques/principal')?.['lojaIds']).toEqual(['principal']);
    expect(banco.ler('Empresas/nova-emp/Lojas/principal/Configuracoes/estoque')?.['depositoPadraoId']).toBe(
      'principal',
    );
    // As 4 formas habilitadas, sem taxa nem desconto (o inicializador real do `pagamentos`; F13-T07: o caso do
    // inicializador que só os testes usavam saiu, e este confere o que ele conferia).
    const desligado = { ativo: false, modo: 'percentual', bp: 0 };
    const forma = { habilitado: true, taxa: desligado, desconto: desligado };
    expect(banco.ler('Empresas/nova-emp/Lojas/principal/Configuracoes/formasPagamento')?.['metodos']).toEqual({
      pix: forma,
      dinheiro: forma,
      debito: forma,
      credito: forma,
    });

    const sessao = fonte.abrirSessao({ empresaId: 'nova-emp', lojaId: 'principal' });
    const repo = criarRepositorioDaEmpresaV2(
      {
        leitor: sessao.leitor,
        unidadeDeTrabalho: sessao.unidadeDeTrabalho,
        geradorDeId,
        relogio,
        uid: () => 'u-titular',
        appVersao: '0.0.0+test',
        auditoria: CHAVES.auditoria,
        empresaId: 'nova-emp',
        lojaId: 'principal',
        contadorDeUso: criarContador('America/Sao_Paulo'),
        limites: SEM_LIMITES,
      },
      {
        fonteDeDados: fonte,
        chaves: CHAVES,
        declaracoes: COLECOES_DECLARADAS,
        inicializadores,
        fusoHorario: 'America/Sao_Paulo',
      },
    );

    const carregada = await repo.carregar();
    expect(carregada.ok).toBe(true);
    const dadosCarregados = carregada.ok ? carregada.valor : null;
    expect(dadosCarregados?.lojas).toHaveLength(1);
    expect(dadosCarregados?.uso?.lojas).toBe(1);

    expect((await repo.encerrarLoja('principal')).ok).toBe(false);

    const filial = await repo.criarLoja({ lojaId: 'filial', nome: 'Filial 2' });
    expect(filial.ok).toBe(true);
    expect(banco.ler('Empresas/nova-emp/Uso/atual')?.['lojas']).toBe(2);
    expect(banco.ler('Empresas/nova-emp/Lojas/filial/Configuracoes/formasPagamento')).not.toBeNull();

    expect((await repo.encerrarLoja('filial')).ok).toBe(true);
    expect(banco.ler('Empresas/nova-emp/Uso/atual')?.['lojas']).toBe(1);

    // F15-T02.b (AF-36): com o documento da empresa (ou da loja) e as versões das entidades versionadas. O conjunto todo,
    // com as regras do Firestore, está em `tests/integracao/exportacao.test.ts`.
    const json = await repo.exportarJson('empresa');
    const exportados = (json.ok ? json.valor.colecoes : []).map(
      (c) => [c.chave, c.lojaId, c.documentos.map((d) => d.id)] as const,
    );
    const FORMAS = 'loja/Configuracoes/formasPagamento';
    expect(exportados[0]).toEqual(['global/Empresas', null, ['nova-emp']]);
    for (const esperado of [
      ['empresa/Lojas', null, ['filial', 'principal']],
      ['empresa/Uso/atual', null, ['atual']],
      [FORMAS, 'filial', ['formasPagamento']],
      [`${FORMAS}/Versoes`, 'filial', ['formasPagamento/1']],
      [`${FORMAS}/Versoes`, 'principal', ['formasPagamento/1']],
    ]) {
      expect(exportados).toContainEqual(esperado);
    }
    expect(exportados.find(([chave]) => chave === 'empresa/Uso')?.[2]).not.toContain('atual');
    expect(exportados.filter(([chave]) => chave.endsWith('/Versoes')).map(([chave]) => chave)).toEqual([
      'empresa/Produtos/Versoes',
      'empresa/Promocoes/Versoes',
      `${FORMAS}/Versoes`,
      'loja/RegrasPreco/Versoes',
      `${FORMAS}/Versoes`,
      'loja/RegrasPreco/Versoes',
    ]);
    const planilhas = await repo.exportarPlanilhas('loja');
    expect((planilhas.ok ? planilhas.valor : []).map((p) => p.nomeArquivo)).toEqual(
      expect.arrayContaining([
        'nova-emp-principal-empresa-lojas.csv',
        'nova-emp-principal-loja-configuracoes-formaspagamento-versoes.csv',
      ]),
    );

    // Gerente de loja com acesso restrito à própria loja não falha ao carregar TelaDaEmpresa
    const leitorRestrito = {
      ...sessao.leitor,
      consultarColecao: async (colecao: string, filtros: Parameters<typeof sessao.leitor.consultarColecao>[1]) => {
        if (colecao === CHAVES.lojas) throw erroApp('acesso.negado');
        return sessao.leitor.consultarColecao(colecao, filtros);
      },
    };
    const repoComLeitor = (leitor: typeof sessao.leitor) =>
      criarRepositorioDaEmpresaV2(
        {
          leitor,
          unidadeDeTrabalho: sessao.unidadeDeTrabalho,
          geradorDeId,
          relogio,
          uid: () => 'u-ger-loja',
          appVersao: '0.0.0+test',
          auditoria: CHAVES.auditoria,
          empresaId: 'nova-emp',
          lojaId: 'principal',
          contadorDeUso: criarContador('America/Sao_Paulo'),
          limites: SEM_LIMITES,
        },
        {
          fonteDeDados: fonte,
          chaves: CHAVES,
          declaracoes: COLECOES_DECLARADAS,
          inicializadores,
          fusoHorario: 'America/Sao_Paulo',
        },
      );
    const repoRestrito = criarRepositorioDaEmpresaV2(
      {
        leitor: leitorRestrito,
        unidadeDeTrabalho: sessao.unidadeDeTrabalho,
        geradorDeId,
        relogio,
        uid: () => 'u-ger-loja',
        appVersao: '0.0.0+test',
        auditoria: CHAVES.auditoria,
        empresaId: 'nova-emp',
        lojaId: 'principal',
        contadorDeUso: criarContador('America/Sao_Paulo'),
        limites: SEM_LIMITES,
      },
      {
        fonteDeDados: fonte,
        chaves: CHAVES,
        declaracoes: COLECOES_DECLARADAS,
        inicializadores,
        fusoHorario: 'America/Sao_Paulo',
      },
    );
    const carregadoRestrito = await repoRestrito.carregar();
    expect(carregadoRestrito.ok).toBe(true);
    expect(carregadoRestrito.ok ? carregadoRestrito.valor.lojas.map((l) => l.id) : []).toEqual(['principal']);

    // F14-T05 (AF-31, AF-51): a leitura que falha volta com o motivo, e não como "não existe", 0 ou vazio.
    const semRede = erroApp('rede.indisponivel');
    const falhando = (falhar: (colecao: string) => boolean) => ({
      ...sessao.leitor,
      lerDocumento: async (alvo: Parameters<typeof sessao.leitor.lerDocumento>[0]) =>
        falhar(alvo.colecao) ? Promise.reject(semRede) : sessao.leitor.lerDocumento(alvo),
      consultarColecao: async (colecao: string, filtros: Parameters<typeof sessao.leitor.consultarColecao>[1]) =>
        falhar(colecao) ? Promise.reject(semRede) : sessao.leitor.consultarColecao(colecao, filtros),
      lerDoServidor: async (alvo: Parameters<typeof sessao.leitor.lerDoServidor>[0]) =>
        falhar(alvo.colecao) ? Promise.reject(semRede) : sessao.leitor.lerDoServidor(alvo),
      consultarNoServidor: async (colecao: string) =>
        falhar(colecao) ? Promise.reject(semRede) : sessao.leitor.consultarNoServidor(colecao),
    });
    expect(await repoComLeitor(falhando((c) => c === CHAVES.empresas)).carregar()).toEqual({
      ok: false,
      erro: semRede,
    });
    expect(await repoComLeitor(falhando((c) => c === CHAVES.lojas)).carregar()).toEqual({ ok: false, erro: semRede });
    expect(await repoComLeitor(falhando((c) => c === CHAVES.usoAtual)).carregar()).toEqual({
      ok: false,
      erro: semRede,
    });
    expect(await repoComLeitor(falhando((c) => c === CHAVES.empresas)).encerrarLoja('principal')).toEqual({
      ok: false,
      erro: semRede,
    });
    // O uso negado (quem não vê o plano) não derruba a tela: ele vem `null`, e a tela não o mostra.
    const usoNegado = {
      ...sessao.leitor,
      lerDocumento: async (alvo: Parameters<typeof sessao.leitor.lerDocumento>[0]) =>
        alvo.colecao === CHAVES.usoAtual ? Promise.reject(erroApp('acesso.negado')) : sessao.leitor.lerDocumento(alvo),
    };
    const semUso = await repoComLeitor(usoNegado).carregar();
    expect(semUso.ok ? semUso.valor.uso : 'falhou').toBeNull();
    // A exportação não sai incompleta: falha com a coleção que não pôde ser lida (antes, saía sem ela).
    const exportacao = await repoComLeitor(falhando((c) => c === 'loja/Vendas')).exportarJson('loja');
    expect(exportacao).toEqual({
      ok: false,
      erro: { codigo: 'rede.indisponivel', detalhes: { colecao: 'loja/Vendas', lojaId: 'principal' } },
    });
    for (const [colecao, escopo, lojaId] of [
      [CHAVES.empresas, 'empresa', null],
      [CHAVES.lojas, 'loja', 'principal'],
      ['empresa/Produtos', 'empresa', null],
    ] as const) {
      expect(await repoComLeitor(falhando((c) => c === colecao)).exportarJson(escopo)).toEqual({
        ok: false,
        erro: { codigo: 'rede.indisponivel', detalhes: { colecao, lojaId } },
      });
    }

    // Nova empresa com lojaId customizado também vincula Configuracoes/estoque ao depósito `principal`
    const empCustom = await criador.criarEmpresa(
      {
        empresaId: 'emp-custom',
        nome: 'Custom',
        titularUid: 'u-titular-2',
        titularNome: 'João',
        lojaId: 'matriz',
        nomeDaLoja: 'Matriz',
      },
      'interno',
      PLANO_INTERNO,
      1,
    );
    expect(empCustom).toEqual({ ok: true, valor: { empresaId: 'emp-custom', lojaId: 'matriz' } });
    expect(banco.ler('Empresas/emp-custom/Lojas/matriz/Configuracoes/estoque')?.['depositoPadraoId']).toBe('principal');

    // F11-T07.b (AF-09): repetir a criação é retomá-la. Com tudo já gravado, nada muda e nada é contado de novo.
    const docsAntes = banco.caminhos().length;
    const entradaNova = { empresaId: 'nova-emp', nome: 'Nova Empresa', titularUid: 'u-titular', titularNome: 'Maria' };
    expect(
      await criador.criarEmpresa({ ...entradaNova, nomeDaLoja: 'Loja Matriz' }, 'interno', PLANO_INTERNO, 1),
    ).toEqual({
      ok: true,
      valor: { empresaId: 'nova-emp', lojaId: 'principal' },
    });
    expect(banco.caminhos()).toHaveLength(docsAntes);
    expect(banco.ler('Empresas/nova-emp/Uso/atual')).toMatchObject({ lojas: 1, membros: 1, depositos: 1 });
    // O mesmo id com outro titular é outra empresa: recusa.
    const outra = await criador.criarEmpresa(
      { ...entradaNova, titularUid: 'u-outro', nomeDaLoja: 'X' },
      'interno',
      PLANO_INTERNO,
      1,
    );
    expect(outra).toMatchObject({
      ok: false,
      erro: { codigo: 'dados.invalidos', detalhes: { motivo: 'empresaExistente' } },
    });
    // A loja repetida com o mesmo id devolve a loja como está, sem contar de novo; o id novo vem do gerador.
    const repetida = await repo.criarLoja({ lojaId: 'filial', nome: 'Outro nome' });
    expect(repetida).toMatchObject({
      ok: true,
      valor: { id: 'filial', nome: 'Filial 2', situacao: 'encerrada', versao: 2 },
    });
    expect(banco.ler('Empresas/nova-emp/Uso/atual')?.['lojas']).toBe(1);
    expect(repo.novoIdDeLoja()).toMatch(/^id-\d+$/);

    // F14-T05 (AF-31): sem conseguir ler se o passo já foi feito, a criação para com o motivo, sem gravar nada; antes,
    // a falha virava "não existe", e o passo era tentado às cegas.
    const fonteSemRede = {
      ...fonte,
      abrirSessao: (onde: Parameters<typeof fonte.abrirSessao>[0]) => {
        const aberta = fonte.abrirSessao(onde);
        return { ...aberta, leitor: { ...aberta.leitor, lerDocumento: async () => Promise.reject(semRede) } };
      },
    };
    const criadorSemRede = criarCriadorDeEmpresaV2({
      fonteDeDados: fonteSemRede,
      geradorDeId,
      relogio,
      uid: () => 'u-admin',
      appVersao: '0.0.0+test',
      chaves: CHAVES,
      inicializadores,
      criarContadorDeUso: criarContador,
    });
    const docsSemRede = banco.caminhos().length;
    expect(
      await criadorSemRede.criarEmpresa(
        { empresaId: 'sem-rede', nome: 'Sem Rede', titularUid: 'u-3', titularNome: 'Ana', nomeDaLoja: 'Loja' },
        'interno',
        PLANO_INTERNO,
        1,
      ),
    ).toEqual({ ok: false, erro: semRede });
    expect(banco.caminhos()).toHaveLength(docsSemRede);
  });
});
