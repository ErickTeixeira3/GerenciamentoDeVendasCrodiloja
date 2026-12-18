// Executor das migrações (F6-T04; plano §6.2): simula por padrão; com `--apply`, grava em lotes de até 400, com
// pré-condição em cada documento, guarda o arquivo de desfazer e registra cada migração em `Migracoes/{id}`; com
// `--verify`, relê o destino e confere tudo (`verificacao.ts`). A escrita passa pelas travas do `ops:restaurar`
// (`destinos.mjs`, `escrita.mjs`), e o código de confirmação é o dele (`restauracao.mjs`).
import { SCHEMA_VERSAO_V2 } from '@plataforma/infra/esquemas/base';
import { lerArvore } from '../../audit/lib/instantaneo';
import { validarDocumentoV2 } from '../../modelo/validacao';
import { idParaExibir } from '../../ops/lib/documentos.mjs';
import { codigoDeConfirmacao, emLotes, escritasDoPlano } from '../../ops/lib/restauracao.mjs';
import { ATOR_DA_MIGRACAO, type ClaimAGravar, type Migracao, type ResultadoDaMigracao } from './comuns';
import type { ContextoDaMigracao } from './contexto';
import {
  gravarArquivoDoDesfazer,
  pastaDoDesfazer,
  type Ambiente,
  type ArquivoDoDesfazer,
  type ItemDoDesfazer,
} from './desfazer';
import {
  ESCRITAS_POR_DIA_NO_SPARK,
  juntarGerados,
  planejarMigracao,
  planoDeRestauracao,
  resumirPorMigracao,
  type ContagemDoPlano,
} from './plano';
import { verificarMigracoes, type ResultadoDaVerificacao } from './verificacao';
import { codificarCampos, instante, type Documento } from './valores';

export const LIMITE_DO_LOTE_DA_MIGRACAO = 400;
const ERROS_DE_PRE_CONDICAO = new Set(['FAILED_PRECONDITION', 'ALREADY_EXISTS', 'NOT_FOUND']);

export type Ler = (metodo: string, url: string, corpo?: unknown) => Promise<{ status: number; json: any }>;
export interface Destino {
  readonly tipo: 'emulador' | 'hml' | 'producao';
  readonly projeto: string;
  readonly raiz: string;
  readonly descricao: string;
  readonly ler: Ler;
  gravar(writes: unknown[], permitidos: Set<string>, exigir?: unknown): Promise<{ status: number; json: any }>;
}

export interface Execucao {
  readonly ambiente: Ambiente;
  readonly destino: Destino;
  readonly ctx: ContextoDaMigracao;
  readonly migracoes: readonly Migracao[];
  readonly backupAntes: string | null;
  readonly aplicar: boolean;
  readonly verificar: boolean;
  readonly confirmar?: string | undefined;
  /** Só no emulador: grava as claims da M002. Na nuvem, ausente (a claim vira passo da virada). */
  readonly gravarClaims?: (claims: readonly ClaimAGravar[]) => Promise<number>;
  readonly agora?: () => Date;
  readonly log?: (linha: string) => void;
}

class Recusa extends Error {}
export const ehRecusa = (e: unknown): e is Error => e instanceof Recusa;
const recusar = (mensagem: string): never => {
  throw new Recusa(mensagem);
};

/** O caminho de partida da leitura do destino: a empresa inteira e cada documento global gerado. */
function inicioDaLeitura(caminhos: Iterable<string>, empresaId: string, prefixoDaEmpresa: string): string[] {
  const inicio = new Set<string>([prefixoDaEmpresa]);
  for (const c of caminhos)
    if (!c.startsWith(`${prefixoDaEmpresa}/`) && c !== prefixoDaEmpresa) inicio.add(c.split('/').slice(0, 2).join('/'));
  return [...inicio].filter((c) => c.length > 0 && empresaId.length > 0);
}

export async function executarMigracoes(e: Execucao): Promise<number> {
  const log = e.log ?? ((l: string) => console.log(l));
  const agora = e.agora ?? (() => new Date());
  const { ctx, destino } = e;
  const empresaId = ctx.empresa.empresaId;

  // 1. Gerar e validar cada documento no esquema da coleção.
  const resultados: { id: string; resultado: ResultadoDaMigracao }[] = e.migracoes.map((m) => ({
    id: m.id,
    resultado: m.gerar(ctx),
  }));
  const gerados = juntarGerados(resultados);
  const invalidos: string[] = [];
  for (const [caminho, g] of gerados)
    for (const p of validarDocumentoV2(caminho, g.dados))
      invalidos.push(`${g.migracao} ${idParaExibir(caminho)}: ${p}`);

  // 2. Estado do destino e plano.
  const prefixo = ctx.v2.documento('global/Empresas', empresaId);
  const colecoesExtras = e.verificar ? [ctx.v2.colecao('global/Usuarios')] : [];
  const inicio = inicioDaLeitura(gerados.keys(), empresaId, prefixo).filter(
    (d) => !colecoesExtras.some((c) => d.startsWith(`${c}/`)),
  );
  const lerDestino = () => lerArvore(destino.ler, destino.raiz, { documentos: inicio, colecoes: colecoesExtras });
  const antes = await lerDestino();
  const operacoes = planejarMigracao(gerados, { docs: antes.docs, atualizacoes: antes.atualizacoes });
  const plano = planoDeRestauracao(operacoes);
  const codigo: string = codigoDeConfirmacao({
    destino: `${destino.tipo}:${destino.raiz}`,
    origem: ctx.raiz.descricao,
    backupAntes: e.backupAntes,
    plano,
  });
  const resumo = resumirPorMigracao(operacoes);

  log(`Origem: ${ctx.raiz.descricao}, lida em ${ctx.raiz.lidaEm.iso()}`);
  log(`Destino: ${destino.descricao}; empresa ${empresaId}, loja ${ctx.empresa.lojaId}`);
  if (e.backupAntes) log(`Backup de segurança: ${e.backupAntes}`);
  for (const { id, resultado } of resultados) {
    const r = resumo.get(id) ?? { criar: 0, sobrescrever: 0, igual: 0, manter: 0 };
    const exemplos = operacoes
      .filter((o) => o.migracao === id && o.acao !== 'igual')
      .slice(0, 2)
      .map((o) => idParaExibir(o.caminho));
    log(
      `- ${id}: criar ${r.criar} | sobrescrever ${r.sobrescrever} | iguais ${r.igual} | mantidos (versão maior no destino) ${r.manter}` +
        (exemplos.length ? ` (ex.: ${exemplos.join(', ')})` : ''),
    );
    for (const c of resultado.contagens ?? [])
      log(
        `    contagem ${c.rotulo}: raiz ${c.raiz}, empresa ${c.empresa}${c.raiz === c.empresa ? '' : '  ← DIFERENTE'}`,
      );
    for (const a of resultado.avisos) log(`    aviso: ${a}`);
  }
  for (const a of ctx.fotos.avisos) log(`  aviso (fotos): ${a}`);
  const escritas = escritasDoPlano(plano, destino.projeto) as { update: { name: string } }[];
  const cota = Math.round((100 * escritas.length) / ESCRITAS_POR_DIA_NO_SPARK);
  log(
    `Total: ${escritas.length} documento(s) a gravar (${cota}% da cota diária de escritas do Spark), ` +
      `${operacoes.length - escritas.length} igual(is) ou mantido(s). Código de confirmação: ${codigo}`,
  );
  const claims = resultados.flatMap((r) => r.resultado.claims ?? []);
  if (claims.length)
    log(`Claims do Auth: ${claims.length} conta(s) (${claims.map((c) => `${c.uid.slice(0, 4)}…`).join(', ')}).`);
  if (invalidos.length) {
    log(`\n${invalidos.length} documento(s) recusado(s) pelo esquema v2:`);
    for (const i of invalidos.slice(0, 30)) log(`  - ${i}`);
    recusar('Nada foi gravado: corrija a migração (o esquema não é afrouxado por aqui).');
  }

  if (!e.aplicar) {
    log('\nSimulação: nada foi gravado.');
    if (e.ambiente !== 'emulator') log(`Para gravar, repita com --apply --confirmar ${codigo}.`);
    if (e.verificar) return relatar(verificarMigracoes({ ctx, resultados, gerados, depois: antes.docs }), log);
    return 0;
  }
  if (e.ambiente !== 'emulator' && (e.confirmar ?? '').toUpperCase() !== codigo)
    recusar(`O código ${e.confirmar ?? '(nenhum)'} não confere com o desta simulação (${codigo}). Nada foi gravado.`);

  // 3. Gravação em lotes, com o arquivo de desfazer atualizado a cada lote.
  const carimbo = agora()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d+Z$/, 'Z');
  const execucao = `${empresaId}-${carimbo}`;
  const registros = e.migracoes.map((m) => ctx.v2.documento('global/Migracoes', `${execucao}-${m.id}`));
  const pasta = pastaDoDesfazer(e.ambiente, execucao);
  const itens: ItemDoDesfazer[] = [];
  const arquivo = (): ArquivoDoDesfazer => ({
    execucao,
    ambiente: e.ambiente,
    destino: `${destino.tipo}:${destino.raiz}`,
    empresaId,
    migracoes: e.migracoes.map((m) => m.id),
    registros,
    itens,
  });
  const caminhoDoArquivo = gravarArquivoDoDesfazer(pasta, arquivo());
  const porNome = new Map(
    operacoes.map((o) => [`projects/${destino.projeto}/databases/(default)/documents/${o.caminho}`, o]),
  );
  const permitidos = new Set(escritas.map((w) => w.update.name));
  const lotes = emLotes(escritas, LIMITE_DO_LOTE_DA_MIGRACAO);
  let falha: string | null = null;
  for (const [i, lote] of lotes.entries()) {
    const r = await destino.gravar(lote, permitidos);
    if (r.status !== 200) {
      const status = r.json?.error?.status ?? '';
      falha = `O lote ${i + 1} de ${lotes.length} foi recusado (${
        ERROS_DE_PRE_CONDICAO.has(status)
          ? 'um documento mudou depois da simulação'
          : `HTTP ${r.status} ${status}`.trim()
      }); lotes gravados antes dele: ${i}.`;
      break;
    }
    lote.forEach((w: { update: { name: string } }, n: number) => {
      const o = porNome.get(w.update.name);
      const updateTime = r.json?.writeResults?.[n]?.updateTime as string | undefined;
      if (!o || !updateTime) return;
      itens.push(
        o.acao === 'criar'
          ? { caminho: o.caminho, acao: 'apagar', updateTime }
          : { caminho: o.caminho, acao: 'restaurar', updateTime, fields: antes.rest.get(o.caminho) ?? {} },
      );
    });
    gravarArquivoDoDesfazer(pasta, arquivo());
    log(`Lote ${i + 1} de ${lotes.length}: ${lote.length} documento(s) gravado(s).`);
  }
  log(`Arquivo de desfazer: ${caminhoDoArquivo} (${itens.length} documento(s)).`);

  // 4. Claims (só no emulador), verificação e registro de cada migração.
  if (!falha && claims.length) {
    if (e.gravarClaims) log(`Claims gravadas: ${await e.gravarClaims(claims)} conta(s).`);
    else log('As claims não são gravadas fora do emulador: aplique-as na virada (F6-T07).');
  }
  let verificacao: ResultadoDaVerificacao | null = null;
  if (!falha && e.verificar) {
    const depois = await lerDestino();
    verificacao = verificarMigracoes({ ctx, resultados, gerados, depois: depois.docs });
  }
  const status = falha ? 'falhou' : verificacao ? (verificacao.ok ? 'verificada' : 'falhou') : 'aplicada';
  await registrar(e, { registros, resultados, resumo, status, verificacao, codigo, agora: agora() });
  log(`Registro: ${registros.length} documento(s) em Migracoes (${execucao}-Mnnn), situação "${status}".`);
  if (falha) recusar(`${falha} Para voltar ao estado anterior: --desfazer ${pasta}.`);
  return verificacao ? relatar(verificacao, log) : 0;
}

async function registrar(
  e: Execucao,
  p: {
    registros: readonly string[];
    resultados: readonly { id: string; resultado: ResultadoDaMigracao }[];
    resumo: ReadonlyMap<string, ContagemDoPlano>;
    status: string;
    verificacao: ResultadoDaVerificacao | null;
    codigo: string;
    agora: Date;
  },
): Promise<void> {
  const em = instante(p.agora);
  const v = p.verificacao;
  const verificacao = v
    ? {
        ok: v.ok,
        codigo: p.codigo,
        errosDeEsquema: v.errosDeEsquema.length,
        diferentes: v.diferentes.length,
        contagensDiferentes: v.contagens.filter((c) => c.raiz !== c.empresa || (c.noDestino ?? c.empresa) !== c.empresa)
          .length,
        vendasConferidas: v.vendas?.conferidas ?? null,
        vendasComDiferenca: v.vendas ? new Set(v.vendas.diferencas.map((d) => d.venda)).size : null,
        errosDeInvariantes: v.errosDeInvariantes.length,
        avisosDeInvariantes: v.avisosDeInvariantes.length,
      }
    : null;
  const writes = p.resultados.map(({ id, resultado }, n) => {
    const contagens: Record<string, number> = { ...p.resumo.get(id), avisos: resultado.avisos.length };
    for (const c of resultado.contagens ?? []) {
      contagens[`raiz: ${c.rotulo}`] = c.raiz;
      contagens[`empresa: ${c.rotulo}`] = c.empresa;
    }
    const dados: Documento = {
      criadoEm: em,
      criadoPorUid: ATOR_DA_MIGRACAO,
      atualizadoEm: em,
      atualizadoPorUid: ATOR_DA_MIGRACAO,
      versao: 1,
      schemaVersao: SCHEMA_VERSAO_V2,
      excluido: false,
      excluidoEm: null,
      excluidoPorUid: null,
      migracao: id,
      empresaId: e.ctx.empresa.empresaId,
      ambiente: e.ambiente,
      executadaEm: em,
      executadaPor: ATOR_DA_MIGRACAO,
      status: p.status,
      contagens,
      backup: e.backupAntes,
      verificacao: verificacao as Documento | null,
    };
    const caminho = p.registros[n] as string;
    const problemas = validarDocumentoV2(caminho, dados);
    if (problemas.length) throw new Error(`O registro ${caminho} não passa no esquema: ${problemas.join(' | ')}`);
    return {
      update: {
        name: `projects/${e.destino.projeto}/databases/(default)/documents/${caminho}`,
        fields: codificarCampos(dados),
      },
      currentDocument: { exists: false },
    };
  });
  const r = await e.destino.gravar(writes, new Set(writes.map((w) => w.update.name)));
  if (r.status !== 200) throw new Error(`O registro em Migracoes falhou: HTTP ${r.status}.`);
}

/** Mostra o resultado da verificação; devolve o código de saída. */
export function relatar(v: ResultadoDaVerificacao, log: (l: string) => void): number {
  log('\nVerificação:');
  log(`- esquema v2: ${v.errosDeEsquema.length} erro(s)`);
  for (const x of v.errosDeEsquema.slice(0, 20)) log(`    ${x}`);
  log(`- documentos gerados ausentes ou diferentes no destino: ${v.diferentes.length}`);
  for (const x of v.diferentes.slice(0, 20)) log(`    ${x}`);
  for (const c of v.contagens)
    log(
      `- contagem ${c.rotulo}: raiz ${c.raiz}, empresa ${c.empresa}${c.noDestino === null ? '' : `, no destino ${c.noDestino}`}`,
    );
  if (v.vendas) {
    const comDiferenca = new Set(v.vendas.diferencas.map((d) => d.venda)).size;
    log(
      `- vendas (M012): ${v.vendas.conferidas} conferidas, uma a uma, com a raiz e o checkout@1; ${comDiferenca} com diferença`,
    );
    for (const d of v.vendas.diferencas.slice(0, 20))
      log(`    ${d.venda} ${d.campo}: esperado ${String(d.esperado)}, obtido ${String(d.obtido)}`);
  }
  log(`- invariantes: ${v.errosDeInvariantes.length} erro(s), ${v.avisosDeInvariantes.length} aviso(s)`);
  for (const x of v.errosDeInvariantes.slice(0, 30)) log(`    erro: ${x}`);
  for (const x of v.avisosDeInvariantes.slice(0, 10)) log(`    aviso: ${x}`);
  log(v.ok ? 'Verificação: ok.' : 'Verificação: FALHOU.');
  return v.ok ? 0 : 1;
}
