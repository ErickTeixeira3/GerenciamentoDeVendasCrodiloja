// M013 e M014 (F6-T04; plano §5.1 e §6.3; D-35, D-69): os `historicoLogs` vão para a `Auditoria`, com o id
// `{Entidade}-{id}-legado-{n}` (sem colidir com as versões novas), e os dados de teste recebem exclusão lógica, como
// a versão 2 da entidade, com a auditoria `{Entidade}-{id}-2`.
import { normalizarParaBusca } from '@plataforma/dominio/texto';
import { SCHEMA_VERSAO_V2 } from '@plataforma/infra/esquemas/base';
import { caminhoDaVersao } from '../../modelo/caminhosV2';
import {
  ATOR_DA_MIGRACAO,
  AUDITORIA,
  auditoriaDaMigracao,
  caminhoV2,
  ENTIDADES,
  ehVersionada,
  textoV1,
  type DocV2,
  type Migracao,
} from '../lib/comuns';
import type { ContextoDaMigracao } from '../lib/contexto';
import { instante, type Documento, type Instante } from '../lib/valores';
import { M004, M005 } from './m003a005';
import { M009 } from './m009a011';
import { M012 } from './m012';

/** As coleções da raiz que têm `historicoLogs` e viram entidades v2. */
const COM_LOGS = Object.keys(ENTIDADES).filter((c) => c.split('/').length === 2 && c !== 'global/Empresas');

function emDoLog(ctx: ContextoDaMigracao, valor: unknown): Instante {
  try {
    return typeof valor === 'string' ? instante(valor) : ctx.raiz.lidaEm;
  } catch {
    return ctx.raiz.lidaEm;
  }
}

export const M013: Migracao = {
  id: 'M013',
  descricao: 'historicoLogs vão para a Auditoria ({Entidade}-{id}-legado-{n}, origem migracao)',
  dependeDe: [],
  gerar(ctx) {
    const documentos: DocV2[] = [];
    let logs = 0;
    for (const chave of COM_LOGS) {
      const entidade = ENTIDADES[chave] as string;
      for (const d of ctx.docs(chave)) {
        const lista = (d.dados['historicoLogs'] as Documento[] | undefined) ?? [];
        lista.forEach((log, i) => {
          logs++;
          const alteracoes = log['alteracoes'];
          documentos.push({
            caminho: ctx.v2.documento(AUDITORIA, `${entidade}-${d.id}-legado-${i + 1}`),
            dados: {
              uid: ctx.uidDe(log['uid']) ?? ctx.uidDe(log['por']) ?? ATOR_DA_MIGRACAO,
              em: emDoLog(ctx, log['em']),
              schemaVersao: SCHEMA_VERSAO_V2,
              entidade,
              entidadeId: d.id,
              lojaId: chave.startsWith('loja/') ? ctx.empresa.lojaId : null,
              acao: (textoV1(log['acao']) || 'LEGADO').slice(0, 60),
              evento: null,
              versao: null,
              appVersao: textoV1(log['appVersao']).slice(0, 80) || null,
              origem: 'migracao',
              resumo: textoV1(log['detalhes']).slice(0, 2000),
              alteracoes:
                alteracoes && typeof alteracoes === 'object' && !Array.isArray(alteracoes)
                  ? (alteracoes as Documento)
                  : null,
              estoqueDelta: null,
            },
          });
        });
      }
    }
    return {
      documentos,
      avisos: [],
      contagens: [{ rotulo: 'historicoLogs → Auditoria (legado)', raiz: logs, empresa: documentos.length }],
    };
  },
};

/** Os ids dos dados de teste (D-35), pelos nomes da configuração da empresa. */
export function dadosDeTeste(ctx: ContextoDaMigracao): {
  origens: Set<string>;
  depositos: Set<string>;
  vendas: Set<string>;
} {
  const nomeDe = (d: Documento) => normalizarParaBusca(textoV1(d['nome'], d['Nome']));
  const origensTeste = new Set(ctx.empresa.dadosDeTeste.origens.map(normalizarParaBusca));
  const depositosTeste = new Set(ctx.empresa.dadosDeTeste.depositos.map(normalizarParaBusca));
  const origens = new Set(
    ctx
      .docs('loja/Origens')
      .filter((o) => origensTeste.has(nomeDe(o.dados)))
      .map((o) => o.id),
  );
  const depositos = new Set(
    ctx
      .docs('empresa/Depositos')
      .filter((d) => depositosTeste.has(nomeDe(d.dados)))
      .map((d) => d.id),
  );
  const vendas = new Set(
    ctx
      .docs('loja/Vendas')
      .filter((v) => origens.has(textoV1(v.dados['origemId'], v.dados['eventoId'])))
      .map((v) => v.id),
  );
  return { origens, depositos, vendas };
}

export const M014: Migracao = {
  id: 'M014',
  descricao: 'Dados de teste recebem exclusão lógica (versão 2): origem e regra de teste, as vendas dela e o depósito',
  dependeDe: ['M004', 'M005', 'M009', 'M012'],
  gerar(ctx) {
    const avisos: string[] = [];
    const teste = dadosDeTeste(ctx);
    if (!teste.origens.size) avisos.push('Nenhuma origem de teste encontrada pelo nome.');
    if (!teste.depositos.size) avisos.push('Nenhum depósito de teste encontrado pelo nome.');
    const gerados = new Map<string, Documento>();
    for (const m of [M004, M005, M009, M012]) for (const d of m.gerar(ctx).documentos) gerados.set(d.caminho, d.dados);
    const alvos: [string, string][] = [
      ...[...teste.origens].map((id): [string, string] => ['loja/Origens', id]),
      ...[...teste.origens].map((id): [string, string] => ['loja/RegrasPreco', id]),
      ...[...teste.vendas].map((id): [string, string] => ['loja/Vendas', id]),
      ...[...teste.depositos].map((id): [string, string] => ['empresa/Depositos', id]),
    ];
    const documentos: DocV2[] = [];
    const em = ctx.raiz.lidaEm;
    for (const [chave, id] of alvos) {
      const caminho = caminhoV2(ctx, chave, id);
      const v1 = gerados.get(caminho);
      if (!v1) continue;
      if (v1['excluido'] === true) {
        avisos.push(`${caminho}: já tinha exclusão lógica na raiz; fica na versão 1.`);
        continue;
      }
      const dados: Documento = {
        ...v1,
        versao: 2,
        atualizadoEm: em,
        atualizadoPorUid: ATOR_DA_MIGRACAO,
        excluido: true,
        excluidoEm: em,
        excluidoPorUid: ATOR_DA_MIGRACAO,
      };
      documentos.push({ caminho, dados });
      if (ehVersionada(chave))
        documentos.push({ caminho: caminhoDaVersao(caminho, 2), dados: { ...dados, vigenteDesde: em } });
      documentos.push(
        auditoriaDaMigracao(ctx, {
          chave,
          id,
          versao: 2,
          acao: 'EXCLUSAO',
          resumo: 'Dado de teste: exclusão lógica na migração (D-35).',
          em,
          alteracoes: { excluido: { antes: false, depois: true } },
        }),
      );
    }
    avisos.push(
      `Dados de teste: ${teste.origens.size} origem(ns), ${teste.vendas.size} venda(s), ${teste.depositos.size} depósito(s); a regra é a da origem.`,
    );
    return { documentos, avisos };
  },
};
