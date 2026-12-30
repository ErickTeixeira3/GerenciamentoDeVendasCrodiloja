// Leitura conferida (F14-T01; AF-26, D-18, D-100): cada leitura passa pelo formato da coleção; o documento fora dele
// segue para o mapper tolerante e vai para o destino uma vez.
import { describe, expect, it, vi } from 'vitest';
import * as z from 'zod/mini';

import type { RegistradorDeErros } from '../aplicacao/registradorDeErros';
import type { Dados } from '../aplicacao/unidadeDeTrabalho';
import { sucesso } from '../dominio/erros';
import { COLECAO_DE_EMPRESAS, COLECAO_DE_MEMBROS } from '../modulo.dados';
import { chaveDaColecao, criarRegistroDeColecoes, declararColecao } from '../registros/colecoes';
import type { ContextoDeTenancy } from '../tenancy/caminhos';
import { INSTANTE } from './esquemas/base';
import { formatoDeLeitura, type FormatoDeLeitura } from './esquemas/formato';
import { dadosDoSnapshot, saoProvisorios } from './dadosProvisorios';
import { criarFonteEmMemoria } from './fonteDeDados';
import type { PaginaDeDocumentos } from './leitura';
import {
  conferirFonteDeDados,
  criarConferenciaDeLeitura,
  destinoNosErrosDoApp,
  LIMITE_DE_PROBLEMAS,
  type OndeDaLeitura,
  type ProblemaDeFormato,
} from './leituraConferida';
import { criarBancoEmMemoria } from './unidadeDeTrabalho/memoria';

const COISAS = declararColecao('loja', 'Coisas', { dono: 'teste' });
const LIVRES = declararColecao('loja', 'Livres', { dono: 'teste' });
const CHAVE = chaveDaColecao(COISAS);
const EMPRESAS = chaveDaColecao(COLECAO_DE_EMPRESAS);
const MEMBROS = chaveDaColecao(COLECAO_DE_MEMBROS);
const COLECOES = criarRegistroDeColecoes([COISAS, LIVRES, COLECAO_DE_EMPRESAS, COLECAO_DE_MEMBROS]);

const CAMPOS = {
  schemaVersao: z.literal(3),
  versao: z.int(),
  nome: z.string().check(z.minLength(1)),
  apelido: z.string(),
};
let validacoes = 0;
const ESQUEMA = z.strictObject(CAMPOS);
const contando = { safeParse: (d: unknown) => ((validacoes += 1), ESQUEMA.safeParse(d)) };

/** Na versão 3 entrou o `apelido`; na 2, ele é o próprio nome. */
const FORMATOS: Readonly<Record<string, FormatoDeLeitura>> = {
  [CHAVE]: formatoDeLeitura(CHAVE, {
    esquema: contando,
    esquemaDaVersao: z.strictObject({ ...CAMPOS, vigenteDesde: INSTANTE }),
    versaoAtual: 3,
    conversoes: { 2: (d) => ({ ...d, schemaVersao: 3, apelido: d['nome'] }) },
  }),
  [EMPRESAS]: formatoDeLeitura(EMPRESAS, { esquema: z.strictObject({ schemaVersao: z.literal(2), nome: z.string() }) }),
  [MEMBROS]: formatoDeLeitura(MEMBROS, { esquema: z.strictObject({ schemaVersao: z.literal(2), uid: z.string() }) }),
};

const CTX: ContextoDeTenancy = { empresaId: 'e1', lojaId: 'l1' };
const RAIZ = 'Empresas/e1/Lojas/l1';
const V2 = { schemaVersao: 2, versao: 1, nome: 'Caneca' };
const V3 = { schemaVersao: 3, versao: 1, nome: 'Caneca', apelido: 'Caneca' };

function montar() {
  const banco = criarBancoEmMemoria({ agora: () => new Date('2026-12-28T12:00:00Z') });
  const conferencia = criarConferenciaDeLeitura(FORMATOS);
  const fonte = conferirFonteDeDados(criarFonteEmMemoria(banco, COLECOES), conferencia);
  const problemas: (readonly [ProblemaDeFormato, OndeDaLeitura])[] = [];
  const ligar = () => conferencia.ligar((p, onde) => problemas.push([p, onde]));
  return { banco, conferencia, fonte, problemas, ligar, sessao: fonte.abrirSessao(CTX) };
}

/** O primeiro aviso de um listener. */
const primeiro = <T>(ouvir: (aoMudar: (v: T) => void) => () => void) =>
  new Promise<T>((resolve) => {
    const parar = ouvir((v) => {
      queueMicrotask(() => parar());
      resolve(v);
    });
  });

const apelidos = (docs: readonly { readonly dados: Dados }[]) => docs.map((d) => d.dados['apelido']);

describe('leitura conferida', () => {
  it('toda leitura da sessão entrega o documento no formato atual: a versão antiga chega convertida', async () => {
    const { banco, sessao } = montar();
    banco.semear(`${RAIZ}/Coisas/c1`, V2);
    banco.semear(`${RAIZ}/Coisas/c1/Versoes/1`, { ...V2, vigenteDesde: new Date('2026-12-01T00:00:00Z') });
    const { leitor } = sessao;
    const nada = () => undefined;
    const alvo = { colecao: CHAVE, id: 'c1' };

    expect(apelidos(await primeiro((f) => leitor.ouvirColecao(CHAVE, null, f, nada)))).toEqual(['Caneca']);
    expect(apelidos(await primeiro((f) => leitor.ouvirColecaoComFiltros(CHAVE, [], null, f, nada)))).toEqual([
      'Caneca',
    ]);
    expect(apelidos(await primeiro((f) => leitor.ouvirColecaoNoCache(CHAVE, f, nada)))).toEqual(['Caneca']);
    const [docs, sincronizado] = await primeiro<readonly [readonly { dados: Dados }[], boolean]>((f) =>
      leitor.ouvirFiltrosComSincronia(CHAVE, [], (d, s) => f([d, s]), nada),
    );
    expect([apelidos(docs), sincronizado]).toEqual([['Caneca'], true]);
    expect((await primeiro<Dados | null>((f) => leitor.ouvirDocumento(alvo, f, nada)))?.['apelido']).toBe('Caneca');
    expect((await leitor.lerDoCache(alvo))?.['apelido']).toBe('Caneca');
    expect((await leitor.lerDocumento(alvo))?.['apelido']).toBe('Caneca');
    expect((await leitor.lerDoServidor(alvo))?.['apelido']).toBe('Caneca');
    expect(await leitor.lerDocumento({ colecao: CHAVE, id: 'nenhum' })).toBeNull();
    // `Versoes/{n}`: pelo esquema da versão, com `vigenteDesde`.
    expect((await leitor.lerDocumento({ ...alvo, versao: 1 }))?.['apelido']).toBe('Caneca');
    expect((await leitor.lerVersaoVigente(alvo, new Date('2026-12-28T00:00:00Z')))?.['apelido']).toBe('Caneca');
    expect(apelidos(await leitor.consultarColecao(CHAVE, []))).toEqual(['Caneca']);
    expect(apelidos(await leitor.consultarNoServidor(CHAVE))).toEqual(['Caneca']);
    const pagina = await leitor.consultarColecaoPaginada(CHAVE, { filtros: [], limite: 10 });
    expect([apelidos(pagina.documentos), pagina.temMais]).toEqual([['Caneca'], false]);
    const ouvida = await primeiro<PaginaDeDocumentos>((f) =>
      leitor.ouvirPagina(CHAVE, { filtros: [], limite: 10 }, f, nada),
    );
    expect(apelidos(ouvida.documentos)).toEqual(['Caneca']);
    expect(await leitor.contarColecao(CHAVE)).toBe(1);
    expect(apelidos(await leitor.lerColecaoDoCache(CHAVE))).toEqual(['Caneca']);
  });

  it('a versão vigente sem Versoes é o próprio documento, conferido pelo esquema da coleção', async () => {
    const { banco, sessao, problemas, ligar } = montar();
    ligar();
    banco.semear(`${RAIZ}/Coisas/c1`, V3);
    expect(await sessao.leitor.lerVersaoVigente({ colecao: CHAVE, id: 'c1' }, new Date())).toEqual(V3);
    expect(await sessao.leitor.lerVersaoVigente({ colecao: CHAVE, id: 'nenhum' }, new Date())).toBeNull();
    expect(problemas).toEqual([]);
  });

  it('fora do formato: segue como está (o mapper tolerante decide) e vai para o destino uma vez, com a empresa e a loja', async () => {
    const { banco, sessao, problemas, ligar } = montar();
    const errado = { ...V3, nome: '' };
    banco.semear(`${RAIZ}/Coisas/c1`, errado);
    banco.semear(`${RAIZ}/Coisas/c2`, errado);
    expect(await sessao.leitor.lerDocumento({ colecao: CHAVE, id: 'c1' })).toEqual(errado);
    // Antes do destino ligado, o problema espera; ao ligar, vai.
    expect(problemas).toEqual([]);
    ligar();
    expect(problemas).toEqual([[{ colecao: CHAVE, id: 'c1', problema: expect.stringMatching(/^nome: /) }, CTX]]);
    // O mesmo motivo na mesma coleção, em outro documento ou de novo, não vai outra vez.
    await sessao.leitor.consultarColecao(CHAVE, []);
    expect(problemas).toHaveLength(1);
    banco.semear(`${RAIZ}/Coisas/c3`, { ...V3, schemaVersao: 9 });
    await sessao.leitor.lerDocumento({ colecao: CHAVE, id: 'c3' });
    expect(problemas.map(([p]) => p.problema)).toEqual([
      expect.stringMatching(/^nome: /),
      'schemaVersao 9 desconhecida (o app conhece até a 3)',
    ]);
  });

  it(`no máximo ${LIMITE_DE_PROBLEMAS} problemas por sessão do app (sem tempestade de gravações no ErrosApp)`, () => {
    const chaves = Array.from({ length: LIMITE_DE_PROBLEMAS + 5 }, (_, i) => `loja/Colecao${i}`);
    const conferencia = criarConferenciaDeLeitura(
      Object.fromEntries(chaves.map((c) => [c, formatoDeLeitura(c, { esquema: ESQUEMA })])),
    );
    const problemas: ProblemaDeFormato[] = [];
    conferencia.ligar((p) => problemas.push(p));
    for (const c of chaves) expect(conferencia.conferir(c, 'x', V2, CTX)).toBe(V2);
    expect(problemas).toHaveLength(LIMITE_DE_PROBLEMAS);
  });

  it('o que não veio confirmado do servidor (cache ou gravação pendente) só é convertido, sem julgar', () => {
    const { conferencia, problemas, ligar } = montar();
    ligar();
    const snapshot = (dados: Dados, hasPendingWrites: boolean, fromCache: boolean) => ({
      data: () => dados,
      metadata: { hasPendingWrites, fromCache },
    });
    // Um `merge` num contador que o aparelho nunca baixou: só os campos gravados, e a versão antiga.
    const parcial = dadosDoSnapshot(snapshot({ schemaVersao: 2, nome: 'Caneca' }, true, false));
    const doCache = dadosDoSnapshot(snapshot({ nome: '' }, false, true));
    const doServidor = dadosDoSnapshot(snapshot({ ...V3, nome: '' }, false, false));
    expect([saoProvisorios(parcial), saoProvisorios(doCache), saoProvisorios(doServidor)]).toEqual([true, true, false]);
    expect(conferencia.conferir(CHAVE, 'c1', parcial, CTX)).toEqual({
      schemaVersao: 3,
      nome: 'Caneca',
      apelido: 'Caneca',
    });
    expect(conferencia.conferir(CHAVE, 'c2', doCache, CTX)).toBe(doCache);
    expect(problemas).toEqual([]);
    expect(conferencia.conferir(CHAVE, 'c3', doServidor, CTX)).toBe(doServidor);
    expect(problemas).toHaveLength(1);
    // O documento que não existe chega vazio do snapshot.
    expect(dadosDoSnapshot(snapshot(undefined as unknown as Dados, false, false))).toEqual({});
  });

  it('coleção sem formato passa sem conferência, no mesmo objeto', async () => {
    const { banco, sessao, problemas, ligar } = montar();
    ligar();
    banco.semear(`${RAIZ}/Livres/l1`, { qualquer: true });
    const [doc] = await sessao.leitor.consultarColecao(chaveDaColecao(LIVRES), []);
    const [deNovo] = await sessao.leitor.consultarColecao(chaveDaColecao(LIVRES), []);
    expect(doc?.dados).toEqual({ qualquer: true });
    expect(deNovo?.dados).toEqual({ qualquer: true });
    expect(problemas).toEqual([]);
  });

  it('na lista de uma coleção, o documento declarado à parte (Uso/atual, D-73) é conferido pelo formato dele', () => {
    const conferencia = criarConferenciaDeLeitura({
      'empresa/Uso': formatoDeLeitura('empresa/Uso', { esquema: z.object({ vendas: z.int() }) }),
      'empresa/Uso/atual': formatoDeLeitura('empresa/Uso/atual', { esquema: z.object({ lojas: z.int() }) }),
    });
    const problemas: ProblemaDeFormato[] = [];
    conferencia.ligar((p) => problemas.push(p));
    conferencia.conferir('empresa/Uso', '2026-12', { schemaVersao: 2, vendas: 1 }, CTX);
    conferencia.conferir('empresa/Uso', 'atual', { schemaVersao: 2, lojas: 1 }, CTX);
    expect(problemas).toEqual([]);
    conferencia.conferir('empresa/Uso', 'atual', { schemaVersao: 2, vendas: 1 }, CTX);
    expect(problemas).toHaveLength(1);
  });

  it('o documento válido não é validado de novo enquanto a versao não muda; a conversão continua', async () => {
    const { banco, sessao } = montar();
    banco.semear(`${RAIZ}/Coisas/c1`, V2);
    validacoes = 0;
    const alvo = { colecao: CHAVE, id: 'c1' };
    expect((await sessao.leitor.lerDocumento(alvo))?.['apelido']).toBe('Caneca');
    expect((await sessao.leitor.lerDocumento(alvo))?.['apelido']).toBe('Caneca');
    expect(validacoes).toBe(1);
    banco.semear(`${RAIZ}/Coisas/c1`, { ...V2, versao: 2, nome: 'Xícara' });
    expect((await sessao.leitor.lerDocumento(alvo))?.['apelido']).toBe('Xícara');
    expect(validacoes).toBe(2);
  });

  it('a transação lê conferido; as escritas passam direto', async () => {
    const { banco, sessao } = montar();
    banco.semear(`${RAIZ}/Coisas/c1`, V2);
    const alvo = { colecao: CHAVE, id: 'c1' };
    const r = await sessao.unidadeDeTrabalho.emTransacao(async (t) => {
      const lido = await t.ler(alvo);
      const exigido = await t.exigirVersao(alvo, 1);
      const nenhum = await t.ler({ colecao: CHAVE, id: 'nenhum' });
      const conflito = await t.exigirVersao(alvo, 5);
      t.mesclar(alvo, { nome: 'Mesclado' });
      t.atualizarParcial(alvo, { versao: 2 });
      t.incrementar(alvo, { contagem: 1 }, { extra: true });
      t.criar({ colecao: CHAVE, id: 'c2' }, V3);
      return sucesso({ lido, exigido, nenhum, conflito: conflito.ok });
    });
    expect(r).toEqual({
      ok: true,
      valor: { lido: { ...V3 }, exigido: { ok: true, valor: { ...V3 } }, nenhum: null, conflito: false },
    });
    expect(banco.ler(`${RAIZ}/Coisas/c1`)).toMatchObject({ nome: 'Mesclado', versao: 2, contagem: 1, extra: true });
    expect(banco.ler(`${RAIZ}/Coisas/c2`)).toEqual(V3);
    // O lote também passa direto.
    const lote = sessao.unidadeDeTrabalho.lote();
    lote.criar({ colecao: CHAVE, id: 'c3' }, V3);
    expect(lote.enviar().ok).toBe(true);
    expect(banco.ler(`${RAIZ}/Coisas/c3`)).toEqual(V3);
  });

  it('a sessão da empresa, sem loja, é conferida com a loja nula (F14-T02, AF-48)', async () => {
    const { banco, fonte, problemas, ligar } = montar();
    ligar();
    banco.semear('Empresas/e1/Membros/u1', { schemaVersao: 2, uid: 'u1', ativo: true });
    const empresa = fonte.abrirEmpresa('e1');
    expect(await empresa.leitor.lerDocumento({ colecao: MEMBROS, id: 'u1' })).toMatchObject({ uid: 'u1' });
    const r = await empresa.unidadeDeTrabalho.emTransacao(async (t) =>
      sucesso(await t.ler({ colecao: MEMBROS, id: 'u1' })),
    );
    expect(r.ok).toBe(true);
    expect(problemas).toEqual([
      [
        { colecao: MEMBROS, id: 'u1', problema: expect.any(String) },
        { empresaId: 'e1', lojaId: null },
      ],
    ]);
    await expect(empresa.leitor.lerDocumento({ colecao: CHAVE, id: 'c1' })).rejects.toThrow('não tem loja');
  });

  it('as leituras globais e as participações são conferidas sem empresa e loja', async () => {
    const { banco, fonte, problemas, ligar } = montar();
    ligar();
    banco.semear('Empresas/e1', { schemaVersao: 2, nome: 'Empresa' });
    banco.semear('Empresas/e2', { schemaVersao: 2 });
    banco.semear('Empresas/e1/Membros/u1', { schemaVersao: 2, uid: 'u1' });
    banco.semear('Empresas/e2/Membros/u1', { schemaVersao: 2, uid: 'u1', ativo: true });
    const participacoes = fonte.leitorDeParticipacoes({ membros: MEMBROS, empresas: EMPRESAS });
    expect(await participacoes.membrosDaConta('u1')).toEqual([
      { empresaId: 'e1', dados: { schemaVersao: 2, uid: 'u1' } },
      { empresaId: 'e2', dados: { schemaVersao: 2, uid: 'u1', ativo: true } },
    ]);
    expect(await participacoes.empresa('e1')).toEqual({ id: 'e1', dados: { schemaVersao: 2, nome: 'Empresa' } });
    expect(await participacoes.empresa('nenhuma')).toBeNull();
    expect(await participacoes.empresas()).toHaveLength(2);
    expect(await fonte.leitorGlobal().lerDocumento({ colecao: EMPRESAS, id: 'e2' })).toEqual({ schemaVersao: 2 });
    expect(problemas).toEqual([
      [{ colecao: MEMBROS, id: 'e2/u1', problema: expect.any(String) }, null],
      [{ colecao: EMPRESAS, id: 'e2', problema: expect.stringMatching(/^nome: /) }, null],
    ]);
    // A unidade global também passa pela conferência.
    const r = await fonte
      .unidadeGlobal()
      .emTransacao(async (t) => sucesso(await t.ler({ colecao: EMPRESAS, id: 'e1' })));
    expect(r).toEqual({ ok: true, valor: { schemaVersao: 2, nome: 'Empresa' } });
  });

  it('o destino no ErrosApp: uma mensagem por coleção e motivo, com o documento no contexto (D-78)', () => {
    const registrar = vi.fn<RegistradorDeErros['registrar']>(() => Promise.resolve());
    const destino = destinoNosErrosDoApp({ registrar });
    destino({ colecao: CHAVE, id: 'c1', problema: 'nome: muito curto' }, CTX);
    destino({ colecao: EMPRESAS, id: 'e1', problema: 'nome: falta' }, null);
    expect(registrar.mock.calls).toEqual([
      [
        `Documento fora do formato em ${CHAVE}: nome: muito curto`,
        { empresaId: 'e1', lojaId: 'l1', contexto: { colecao: CHAVE, documento: 'c1', problema: 'nome: muito curto' } },
      ],
      [
        `Documento fora do formato em ${EMPRESAS}: nome: falta`,
        { empresaId: null, lojaId: null, contexto: { colecao: EMPRESAS, documento: 'e1', problema: 'nome: falta' } },
      ],
    ]);
  });
});
