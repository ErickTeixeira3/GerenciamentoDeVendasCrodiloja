// Repositório de depósitos no formato de hoje (F3-T03). O depósito padrão atômico é um caso de uso (F3-T04).
import type { AoFalhar } from '@plataforma/infra/leitura';
import { criarRepositorioBaseV1, type ContextoDoRepositorio } from '@plataforma/infra/repositorioBaseV1';
import type { AoMudarTelaV1 } from '@plataforma/infra/telaV1';
import { listaComExcluidosV1 } from '@plataforma/infra/v1';
import { DEPOSITOS } from '../colecoes';
import { compararDepositosV1, depositoParaTelaV1 } from './mapperV1';

/** O depósito como as telas enviam: o nome (texto) ou `{ nome, descricao, padrao }`. */
export type DepositoDaTelaV1 =
  string | { readonly nome?: string; readonly descricao?: string; readonly padrao?: unknown };

export function criarRepositoriosDoEstoque(ctx: ContextoDoRepositorio) {
  const base = criarRepositorioBaseV1(DEPOSITOS, ctx);
  const depositos = {
    base,
    ouvirParaTelaV1: (aoMudar: AoMudarTelaV1, aoFalhar: AoFalhar) =>
      base.ouvirDocumentos(
        (docs) =>
          aoMudar(listaComExcluidosV1(docs.map((d) => depositoParaTelaV1(d.id, d.dados)).sort(compararDepositosV1))),
        aoFalhar,
      ),
    criar(dados: DepositoDaTelaV1) {
      const nome = (typeof dados === 'string' ? dados : dados.nome || '').trim();
      const descricao = typeof dados === 'object' ? (dados.descricao || '').trim() : '';
      const padrao = typeof dados === 'object' ? Boolean(dados.padrao) : false;
      return base.criar(
        { nome, descricao, padrao },
        { acao: 'CRIACAO', detalhes: `Depósito "${nome}" criado`, alteracoes: { nome, padrao } },
      );
    },
    atualizar(id: string, dados: { readonly nome?: string; readonly descricao?: string; readonly padrao?: unknown }) {
      const campos: Record<string, unknown> = {};
      if (dados.nome !== undefined) campos['nome'] = dados.nome.trim();
      if (dados.descricao !== undefined) campos['descricao'] = dados.descricao.trim();
      if (dados.padrao !== undefined) campos['padrao'] = Boolean(dados.padrao);
      return base.atualizar(id, campos, { acao: 'EDICAO', detalhes: 'Depósito atualizado', alteracoes: { ...campos } });
    },
    excluir: (id: string) =>
      base.excluir(id, { acao: 'EXCLUSAO', detalhes: 'Depósito excluído em tela (soft delete)' }),
  };
  return { depositos };
}

export type RepositoriosDoEstoque = ReturnType<typeof criarRepositoriosDoEstoque>;
