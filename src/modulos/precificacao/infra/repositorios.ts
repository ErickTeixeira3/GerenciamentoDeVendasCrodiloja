// Repositório de regras de preço no formato de hoje (F3-T03).
import type { AoFalhar } from '@plataforma/infra/leitura';
import { criarRepositorioBaseV1, type ContextoDoRepositorio } from '@plataforma/infra/repositorioBaseV1';
import type { AoMudarTelaV1 } from '@plataforma/infra/telaV1';
import { listaComExcluidosV1, type DocumentoV1 } from '@plataforma/infra/v1';

import { REGRAS_DE_PRECO } from '../colecoes';

const contar = (mapa: unknown) => Object.keys((mapa as object | null | undefined) || {}).length;

export function criarRepositoriosDaPrecificacao(ctx: ContextoDoRepositorio) {
  const base = criarRepositorioBaseV1(REGRAS_DE_PRECO, ctx);
  const regras = {
    base,
    ouvirParaTelaV1: (aoMudar: AoMudarTelaV1, aoFalhar: AoFalhar) =>
      base.ouvirDocumentos(
        (docs) => aoMudar(listaComExcluidosV1(docs.map((d) => ({ id: d.id, ...d.dados })))),
        aoFalhar,
      ),
    criar: (regra: DocumentoV1) =>
      base.criar(
        { ...regra, ativo: regra['ativo'] !== undefined ? regra['ativo'] : true },
        {
          acao: 'CRIACAO',
          detalhes: `Regra de preço criada para origem "${String(regra['origemNome'] || regra['origemId'] || '')}"`,
        },
      ),
    atualizar: (id: string, regra: DocumentoV1) =>
      base.atualizar(id, regra, {
        acao: 'EDICAO',
        detalhes: `Regra de preço "${String(regra['origemNome'] || id)}" atualizada`,
        alteracoes: {
          comissaoPadrao: regra['comissaoPadrao'],
          descontoPadrao: regra['descontoPadrao'],
          qtdCategoriasCustom: contar(regra['precosPorCategoria']),
          qtdColecoesCustom: contar(regra['precosPorColecao']),
          qtdProdutosCustom: contar(regra['precosPorProduto']),
        },
      }),
    alternarAtivo(id: string, ativoAtual: unknown) {
      const ativo = !ativoAtual;
      return base.atualizar(
        id,
        { ativo },
        {
          acao: 'STATUS',
          detalhes: ativo ? 'Regra de preço ativada' : 'Regra de preço pausada',
          alteracoes: { ativo: { de: Boolean(ativoAtual), para: ativo } },
        },
      );
    },
    excluir: (id: string) =>
      base.excluir(
        id,
        { acao: 'EXCLUSAO', detalhes: 'Regra de preço excluída em tela (soft delete)' },
        { ativo: false },
      ),
  };
  return { regras };
}

export type RepositoriosDaPrecificacao = ReturnType<typeof criarRepositoriosDaPrecificacao>;
