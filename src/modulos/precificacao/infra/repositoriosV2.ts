// Repositório v2 das regras de preço (F6-T02.d; M4, D-75, D-84): `Lojas/{l}/RegrasPreco/{origemId}`, versionada.
// A tela continua recebendo e enviando o formato de hoje (`eventoId`/`origemId`, `origemNome`, `nomeRegra`, ajustes
// `{ tipo, valor }` e preços em reais). A regra v2 não guarda o nome da origem: o adaptador o junta das `Origens`,
// cuja chave vem do `app/` (a infra não usa outro módulo, D-72).
import { reaisDeCentavos, type Ajuste } from '@plataforma/dominio/dinheiro';
import { sucesso, type Result } from '@plataforma/dominio/erros';
import { ajusteParaTelaV1 } from '@plataforma/dominio/ajusteDaTelaV1';
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import type { AoFalhar, DocumentoLido } from '@plataforma/infra/leitura';
import { criarRepositorioDeTelaV2, type ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';
import type { AoMudarTelaV1, ObjetoDaTelaV1 } from '@plataforma/infra/telaV1';
import { listaComExcluidos, type RegistroDeTela } from '@plataforma/infra/listasDeTela';
import { REGRAS_DE_PRECO } from '../colecoes';
import { regraDeDocumentoV2, regraDeLegado } from '../dominio/legado';

const ajusteV2 = (a: Ajuste | null): Dados | null =>
  a === null
    ? null
    : a.modo === 'percentual'
      ? { modo: 'percentual', bp: a.bp }
      : { modo: 'valor', centavos: a.centavos };

const emReais = (mapa: unknown): Record<string, number> =>
  Object.fromEntries(
    Object.entries((mapa ?? {}) as Readonly<Record<string, number>>).map(([id, c]) => [
      id,
      reaisDeCentavos(c as never),
    ]),
  );

/** A regra da tela (reais, `{ tipo, valor }`) → os campos v2. */
function camposDaRegra(regra: RegistroDeTela): Dados {
  const r = regraDeLegado(regra);
  const nome = String(regra['nomeRegra'] || '').trim() || `Regra - ${String(regra['origemNome'] || r.origemId)}`;
  return {
    nome,
    ativo: r.ativo,
    comissao: ajusteV2(r.comissao),
    descontoPadrao: ajusteV2(r.descontoPadrao),
    precosPorCategoriaCentavos: { ...r.precosPorCategoria },
    precosPorColecaoCentavos: { ...r.precosPorColecao },
    precosPorProdutoCentavos: { ...r.precosPorProduto },
  };
}

/** A regra v2 como a tela a recebe hoje, com o nome da origem juntado. */
function regraParaTelaV1(d: DocumentoLido, nomesDasOrigens: ReadonlyMap<string, string>): ObjetoDaTelaV1 {
  const origemNome = nomesDasOrigens.get(d.id) ?? '';
  const ajuste = (a: unknown) => (a ? ajusteParaTelaV1(a as Ajuste) : null);
  return {
    ...d.dados,
    id: d.id,
    eventoId: d.id,
    origemId: d.id,
    eventoNome: origemNome,
    origemNome,
    nomeRegra: d.dados['nome'],
    comissaoPadrao: ajuste(d.dados['comissao']),
    descontoPadrao: ajuste(d.dados['descontoPadrao']),
    precosPorCategoria: emReais(d.dados['precosPorCategoriaCentavos']),
    precosPorColecao: emReais(d.dados['precosPorColecaoCentavos']),
    precosPorProduto: emReais(d.dados['precosPorProdutoCentavos']),
  };
}

export function criarRepositoriosDaPrecificacaoV2(
  ctx: ContextoDoRepositorioV2,
  /** A chave da coleção das origens (`loja/Origens`), para juntar o nome da origem. */
  origens: string,
) {
  const base = criarRepositorioDeTelaV2(REGRAS_DE_PRECO, ctx, {
    entidade: 'RegraPreco',
    versionada: true,
    daLoja: true,
  });
  /** A regra vigente e o número da versão dela, para o `contextoPreco` da venda editada (F11-T04, AF-05). */
  const lerVigenteComVersaoEm = async (origemId: string, em: Date) => {
    const dados = await ctx.leitor.lerVersaoVigente({ colecao: REGRAS_DE_PRECO, id: origemId }, em);
    if (!dados) return null;
    const versao = dados['versao'];
    const valida = typeof versao === 'number' && Number.isInteger(versao) && versao >= 1;
    return { regra: regraDeDocumentoV2(origemId, dados), versao: valida ? versao : null };
  };
  return {
    regras: {
      ouvirParaTelaV1(aoMudar: AoMudarTelaV1, aoFalhar: AoFalhar) {
        let regras: readonly DocumentoLido[] | null = null;
        let nomes: ReadonlyMap<string, string> | null = null;
        const avisar = () => {
          if (regras && nomes) {
            const n = nomes;
            aoMudar(listaComExcluidos(regras.map((d) => regraParaTelaV1(d, n))));
          }
        };
        const pararRegras = base.ouvirDocumentos((docs) => {
          regras = docs;
          avisar();
        }, aoFalhar);
        const pararOrigens = ctx.leitor.ouvirColecao(
          origens,
          null,
          (docs) => {
            nomes = new Map(docs.map((d) => [d.id, typeof d.dados['nome'] === 'string' ? d.dados['nome'] : '']));
            avisar();
          },
          aoFalhar,
        );
        return () => {
          pararRegras();
          pararOrigens();
        };
      },
      /**
       * O id é o da origem (M4): uma segunda regra da mesma origem é recusada pelo banco. Depois de excluída, a origem
       * volta a aparecer "sem regra", e criar de novo grava o conteúdo novo sobre a excluída, como restauração (D-87).
       */
      async criar(regra: RegistroDeTela): Promise<Result<{ readonly id: string }>> {
        const id = regraDeLegado(regra).origemId;
        const anterior = await base.lerDoCache(id);
        if (anterior?.['excluido'] !== true) return base.criar(camposDaRegra(regra), { acao: 'criar' }, { id });
        const restaurada = { ...camposDaRegra(regra), excluido: false, excluidoEm: null, excluidoPorUid: null };
        const r = await base.atualizar(id, restaurada, { acao: 'restaurar' });
        return r.ok ? sucesso({ id }) : r;
      },
      atualizar: (id: string, regra: RegistroDeTela) => base.atualizar(id, camposDaRegra(regra), { acao: 'editar' }),
      alternarAtivo: (id: string, ativoAtual: unknown) =>
        base.atualizar(id, { ativo: !ativoAtual }, { acao: 'editar' }),
      excluir: (id: string) => base.excluir(id, { acao: 'excluir' }, undefined, { ativo: false }),
      /** Lê a versão `versao` da regra em `Versoes/{versao}` (D-75, F7-T04). */
      async lerVersao(id: string, versao: number) {
        const dados = await ctx.leitor.lerDocumento({ colecao: REGRAS_DE_PRECO, id, versao });
        return dados ? regraDeDocumentoV2(id, dados) : null;
      },
      /** Lê a versão vigente da regra da `origemId` no instante `em` (D-15, §5.7). */
      lerVigenteEm: async (origemId: string, em: Date) => (await lerVigenteComVersaoEm(origemId, em))?.regra ?? null,
      lerVigenteComVersaoEm,
    },
  };
}

export type RepositoriosDaPrecificacaoDaTela = ReturnType<typeof criarRepositoriosDaPrecificacaoV2>;
