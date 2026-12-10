// Repositórios do catálogo no formato de hoje (F3-T03): categorias, coleções e produtos. Os textos do histórico
// são os de hoje, com 3 correções da lista "baixa" do diagnóstico (§5.3, Auditoria): valores com vírgula
// ("R$ 12,50"), o nome antigo na renomeação (lido do cache do aparelho quando a tela não o passa) e o log de produto
// classificado como mudança de preço só quando o preço mudou.
import { referenciaA } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { formatarReaisV1 } from '@plataforma/dominio/dinheiroLegado';
import { ouvirComEstado, type AoFalhar, type EstadoDaLeitura } from '@plataforma/infra/leitura';
import { criarRepositorioBaseV1, type ContextoDoRepositorio } from '@plataforma/infra/repositorioBaseV1';
import type { AoMudarTelaV1 } from '@plataforma/infra/telaV1';
import { compararNomeV1, listaComExcluidosV1, nomeV1 } from '@plataforma/infra/v1';
import { CATEGORIAS, COLECOES, PRODUTOS } from '../colecoes';
import type { ClassificacaoDoCatalogo, Produto } from '../dominio/entidades';
import { classificacaoDeV1, classificacaoParaTelaV1, produtoDeV1, produtoParaTelaV1 } from './mapperV1';

function criarRepositorioDeClassificacao(colecao: string, rotulo: 'Categoria' | 'Coleção', ctx: ContextoDoRepositorio) {
  const base = criarRepositorioBaseV1(colecao, ctx);
  return {
    ouvirParaTelaV1: (aoMudar: AoMudarTelaV1, aoFalhar: AoFalhar) =>
      base.ouvirDocumentos(
        (docs) =>
          aoMudar(listaComExcluidosV1(docs.map((d) => classificacaoParaTelaV1(d.id, d.dados)).sort(compararNomeV1))),
        aoFalhar,
      ),
    ouvir: (aoMudar: (estado: EstadoDaLeitura<ClassificacaoDoCatalogo[]>) => void) =>
      ouvirComEstado<ClassificacaoDoCatalogo[]>(
        (pronto, falhou) =>
          base.ouvirDocumentos((docs) => pronto(docs.map((d) => classificacaoDeV1(d.id, d.dados))), falhou),
        aoMudar,
      ),
    criar: (nome: string) =>
      base.criar({ Nome: nome, nome }, { acao: 'CRIACAO', detalhes: `${rotulo} "${nome}" criada` }),
    async renomear(id: string, nome: string, nomeAntigo: string | null = null) {
      const doCache = await base.lerDoCache(id);
      const antigo = nomeAntigo ?? (doCache ? nomeV1(doCache, '') : '');
      const alteracoes = antigo && antigo !== nome ? { nome: { de: antigo, para: nome } } : { nome: { para: nome } };
      return base.atualizar(
        id,
        { Nome: nome, nome },
        { acao: 'EDICAO', detalhes: `${rotulo} renomeada para "${nome}"`, alteracoes },
      );
    },
    excluir: (id: string) =>
      base.excluir(id, { acao: 'EXCLUSAO', detalhes: `${rotulo} excluída em tela (soft delete)` }),
  };
}

/** O produto como a tela o envia (`ProdutosManager`): preços em reais, ids de categoria e coleção. */
export interface ProdutoDaTelaV1 {
  readonly nome: string;
  readonly preco: unknown;
  readonly precoCusto?: unknown;
  readonly categoriaId?: string;
  readonly colecaoId?: string;
  readonly fotoUrl?: string;
  readonly ativo?: unknown;
  readonly estoque?: unknown;
  readonly estoquePorDeposito?: unknown;
}

const reaisArredondados = (v: unknown) => Math.round(Number(v) * 100) / 100;

function criarRepositorioDeProdutos(ctx: ContextoDoRepositorio) {
  const base = criarRepositorioBaseV1(PRODUTOS, ctx);
  const colecao = (colecaoId: string | undefined) =>
    colecaoId ? referenciaA({ colecao: COLECOES, id: colecaoId }) : null;

  return {
    base,
    ouvirParaTelaV1: (aoMudar: AoMudarTelaV1, aoFalhar: AoFalhar) =>
      base.ouvirDocumentos(
        (docs) => aoMudar(listaComExcluidosV1(docs.map((d) => produtoParaTelaV1(d.id, d.dados)).sort(compararNomeV1))),
        aoFalhar,
      ),
    ouvir: (aoMudar: (estado: EstadoDaLeitura<Produto[]>) => void) =>
      ouvirComEstado<Produto[]>(
        (pronto, falhou) => base.ouvirDocumentos((docs) => pronto(docs.map((d) => produtoDeV1(d.id, d.dados))), falhou),
        aoMudar,
      ),

    criar(p: ProdutoDaTelaV1) {
      const preco = reaisArredondados(p.preco);
      const precoCusto = reaisArredondados(p.precoCusto || 0);
      const estoque = Number(p.estoque || 0);
      const ativo = p.ativo === null || p.ativo === undefined || p.ativo === '' ? null : p.ativo !== false;
      return base.criar(
        {
          nome: p.nome,
          preco,
          precoCusto,
          categoria: p.categoriaId || '',
          fotoUrl: p.fotoUrl || '',
          ativo,
          estoque,
          estoquePorDeposito: p.estoquePorDeposito || {},
          colecao: colecao(p.colecaoId),
        },
        {
          acao: 'CRIACAO',
          detalhes: `Produto "${p.nome}" criado (${formatarReaisV1(preco)} | Est: ${estoque})`,
          alteracoes: {
            nome: p.nome,
            preco,
            precoCusto,
            estoque,
            categoriaId: p.categoriaId || '',
            colecaoId: p.colecaoId || '',
          },
        },
      );
    },

    atualizar(id: string, p: ProdutoDaTelaV1, anterior: (ProdutoDaTelaV1 & Record<string, unknown>) | null = null) {
      const preco = reaisArredondados(p.preco);
      const precoCusto = reaisArredondados(p.precoCusto || 0);
      const campos: Record<string, unknown> = {
        nome: p.nome,
        preco,
        precoCusto,
        categoria: p.categoriaId || '',
        fotoUrl: p.fotoUrl || '',
      };
      if (p.ativo !== undefined) campos['ativo'] = p.ativo !== false;
      if (p.estoque !== undefined) campos['estoque'] = Number(p.estoque);
      if (p.estoquePorDeposito !== undefined) campos['estoquePorDeposito'] = p.estoquePorDeposito;
      campos['colecao'] = colecao(p.colecaoId);

      const alteracoes: Record<string, unknown> = {};
      const resumo: string[] = [];
      if (anterior) {
        if (anterior.nome !== p.nome) {
          alteracoes['nome'] = { de: anterior.nome, para: p.nome };
          resumo.push(`nome: "${anterior.nome}" -> "${p.nome}"`);
        }
        if (Number(anterior.preco) !== preco) {
          alteracoes['preco'] = { de: Number(anterior.preco), para: preco };
          resumo.push(`preço: ${formatarReaisV1(Number(anterior.preco))} -> ${formatarReaisV1(preco)}`);
        }
        const custoAnterior = Number(anterior.precoCusto || 0);
        if (custoAnterior !== precoCusto) {
          alteracoes['precoCusto'] = { de: custoAnterior, para: precoCusto };
          resumo.push(`custo: ${formatarReaisV1(custoAnterior)} -> ${formatarReaisV1(precoCusto)}`);
        }
        if ((anterior.categoriaId || '') !== (p.categoriaId || '')) {
          alteracoes['categoriaId'] = { de: anterior.categoriaId || '', para: p.categoriaId || '' };
          resumo.push('categoria alterada');
        }
        if ((anterior.colecaoId || '') !== (p.colecaoId || '')) {
          alteracoes['colecaoId'] = { de: anterior.colecaoId || '', para: p.colecaoId || '' };
          resumo.push('coleção alterada');
        }
        if (p.estoque !== undefined && Number(anterior.estoque) !== Number(p.estoque)) {
          alteracoes['estoque'] = { de: Number(anterior.estoque), para: Number(p.estoque) };
          resumo.push(`estoque: ${String(anterior.estoque)} -> ${String(p.estoque)}`);
        }
      } else {
        alteracoes['preco'] = preco;
        alteracoes['precoCusto'] = precoCusto;
        if (p.estoque !== undefined) alteracoes['estoque'] = Number(p.estoque);
      }
      // Baixa (diagnóstico §5.3): mudança de preço só quando o preço anterior é conhecido e mudou.
      const acao = anterior && alteracoes['preco'] ? 'MUDANCA_PRECO_PRODUTO' : 'EDICAO';
      const detalhes =
        resumo.length > 0 ? `Edição (${resumo.join(', ')})` : `Produto "${p.nome}" editado (${formatarReaisV1(preco)})`;
      return base.atualizar(id, campos, { acao, detalhes, alteracoes });
    },

    alternarAtivo(id: string, ativoAtual: unknown) {
      const ativo = !ativoAtual;
      return base.atualizar(
        id,
        { ativo },
        {
          acao: 'STATUS',
          detalhes: ativo ? 'Produto ativado no PDV' : 'Produto ocultado no PDV',
          alteracoes: { ativo: { de: Boolean(ativoAtual), para: ativo } },
        },
      );
    },

    excluir: (id: string) => base.excluir(id, { acao: 'EXCLUSAO', detalhes: 'Produto excluído em tela (soft delete)' }),
  };
}

export function criarRepositoriosDoCatalogo(ctx: ContextoDoRepositorio) {
  return {
    categorias: criarRepositorioDeClassificacao(CATEGORIAS, 'Categoria', ctx),
    colecoes: criarRepositorioDeClassificacao(COLECOES, 'Coleção', ctx),
    produtos: criarRepositorioDeProdutos(ctx),
  };
}

export type RepositoriosDoCatalogo = ReturnType<typeof criarRepositoriosDoCatalogo>;
