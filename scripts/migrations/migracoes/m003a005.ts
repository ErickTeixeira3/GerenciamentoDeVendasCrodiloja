// M003 a M005 (F6-T04; plano §6.3; D-34): categorias e coleções, origens (ex-`Eventos`) e depósitos. Os ids continuam
// os mesmos da raiz, e a exclusão lógica de hoje (`excluido`) é mantida.
import {
  contagemDaColecao,
  type ContagemRaizEmpresa,
  documentosDaEntidade,
  ehInstante,
  metadadosMigrados,
  nomeBusca,
  nomeV2,
  textoV1,
  type DocV2,
  type Migracao,
} from '../lib/comuns';
import type { ContextoDaMigracao, DocDaRaiz } from '../lib/contexto';
import type { Documento } from '../lib/valores';

/** Metadados da entidade migrada, com a exclusão lógica que ela já tinha na raiz. */
export function metadadosComExclusao(ctx: ContextoDaMigracao, d: Documento): Documento {
  const meta = metadadosMigrados(ctx, d);
  if (!d['excluido']) return meta;
  const em = ehInstante(d['excluidoEm']) ? d['excluidoEm'] : meta['atualizadoEm'];
  return {
    ...meta,
    excluido: true,
    excluidoEm: em ?? null,
    excluidoPorUid: ctx.uidDe(d['excluidoPorUid']) ?? ctx.uidDe(d['excluidoPor']) ?? meta['atualizadoPorUid'] ?? null,
  };
}

/** Uma coleção da raiz migrada documento a documento, com a contagem raiz × empresa. */
export function migrarColecao(
  ctx: ContextoDaMigracao,
  chave: string,
  rotulo: string,
  campos: (d: DocDaRaiz) => Documento,
): { documentos: DocV2[]; contagem: ContagemRaizEmpresa } {
  const naRaiz = ctx.naRaiz.colecao(chave);
  const origem = ctx.docs(chave);
  const documentos = origem.flatMap((d) =>
    documentosDaEntidade(ctx, {
      chave,
      id: d.id,
      origemNaRaiz: `${naRaiz}/${d.id}`,
      dados: { ...metadadosComExclusao(ctx, d.dados), ...campos(d) },
    }),
  );
  return { documentos, contagem: contagemDaColecao(ctx, rotulo, origem.length, documentos, chave) };
}

const agrupamento = (padrao: string) => (d: DocDaRaiz) => {
  const nome = nomeV2(padrao, d.dados['nome'], d.dados['Nome']);
  return { nome, nomeBusca: nomeBusca(nome) };
};

export const M003: Migracao = {
  id: 'M003',
  descricao: 'Categorias e coleções: nome único, nomeBusca e metadados v2',
  dependeDe: [],
  gerar(ctx) {
    const categorias = migrarColecao(ctx, 'empresa/Categorias', 'Categorias', agrupamento('Sem nome'));
    const colecoes = migrarColecao(ctx, 'empresa/Colecoes', 'Colecoes', agrupamento('Sem nome'));
    return {
      documentos: [...categorias.documentos, ...colecoes.documentos],
      avisos: [],
      contagens: [categorias.contagem, colecoes.contagem],
    };
  },
};

export const M004: Migracao = {
  id: 'M004',
  descricao: 'Eventos vira Origens, com os mesmos ids e campos v2 (D-34)',
  dependeDe: [],
  gerar(ctx) {
    const depositos = new Set(ctx.docs('empresa/Depositos').map((d) => d.id));
    const avisos: string[] = [];
    const r = migrarColecao(ctx, 'loja/Origens', 'Eventos → Origens', (d) => {
      const nome = nomeV2('Origem sem nome', d.dados['nome'], d.dados['Nome']);
      const depositoId = textoV1(d.dados['depositoId']) || null;
      if (depositoId && !depositos.has(depositoId))
        avisos.push(`Origem ${d.id}: o depósito ${depositoId} não existe (referência órfã mantida).`);
      return { nome, nomeBusca: nomeBusca(nome), depositoId };
    });
    return { documentos: r.documentos, avisos, contagens: [r.contagem] };
  },
};

export const M005: Migracao = {
  id: 'M005',
  descricao: 'Depósitos com metadados v2 e lojaIds; o padrão sai do depósito (vai para a M001)',
  dependeDe: ['M001'],
  gerar(ctx) {
    const r = migrarColecao(ctx, 'empresa/Depositos', 'Depositos', (d) => ({
      nome: nomeV2('Depósito sem nome', d.dados['nome'], d.dados['Nome']),
      descricao: textoV1(d.dados['descricao']).slice(0, 500),
      lojaIds: [ctx.empresa.lojaId],
    }));
    return { documentos: r.documentos, avisos: [], contagens: [r.contagem] };
  },
};
