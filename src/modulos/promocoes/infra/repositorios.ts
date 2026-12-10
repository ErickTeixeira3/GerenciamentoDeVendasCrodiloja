// Repositório de promoções no formato de hoje (F3-T03).
import type { AoFalhar } from '@plataforma/infra/leitura';
import { criarRepositorioBaseV1, type ContextoDoRepositorio } from '@plataforma/infra/repositorioBaseV1';
import type { AoMudarTelaV1 } from '@plataforma/infra/telaV1';
import { listaComExcluidosV1, type DocumentoV1 } from '@plataforma/infra/v1';
import { PROMOCOES } from '../colecoes';
import { compararPromocoesV1 } from './mapperV1';

const resumo = (p: DocumentoV1) => ({
  nome: p['nome'],
  tipoAlvo: p['tipoAlvo'],
  quantidadeMinima: p['quantidadeMinima'],
  valorDesconto: p['valorDesconto'],
  tipoDesconto: p['tipoDesconto'],
});

export function criarRepositoriosDePromocoes(ctx: ContextoDoRepositorio) {
  const base = criarRepositorioBaseV1(PROMOCOES, ctx);
  const promocoes = {
    base,
    ouvirParaTelaV1: (aoMudar: AoMudarTelaV1, aoFalhar: AoFalhar) =>
      base.ouvirDocumentos(
        (docs) => aoMudar(listaComExcluidosV1(docs.map((d) => ({ id: d.id, ...d.dados })).sort(compararPromocoesV1))),
        aoFalhar,
      ),
    criar: (p: DocumentoV1) =>
      base.criar(
        { ...p, ativo: p['ativo'] !== undefined ? p['ativo'] : true },
        { acao: 'CRIACAO', detalhes: `Promoção "${String(p['nome'] || '')}" criada`, alteracoes: resumo(p) },
      ),
    atualizar: (id: string, p: DocumentoV1) =>
      base.atualizar(id, p, {
        acao: 'EDICAO',
        detalhes: `Promoção "${String(p['nome'] || id)}" atualizada`,
        alteracoes: resumo(p),
      }),
    alternarAtivo(id: string, ativoAtual: unknown) {
      const ativo = !ativoAtual;
      return base.atualizar(
        id,
        { ativo },
        {
          acao: 'STATUS',
          detalhes: ativo ? 'Promoção ativada' : 'Promoção pausada',
          alteracoes: { ativo: { de: Boolean(ativoAtual), para: ativo } },
        },
      );
    },
    excluir: (id: string) =>
      base.excluir(id, { acao: 'EXCLUSAO', detalhes: 'Promoção excluída em tela (soft delete)' }, { ativo: false }),
  };
  return { promocoes };
}

export type RepositoriosDePromocoes = ReturnType<typeof criarRepositoriosDePromocoes>;
