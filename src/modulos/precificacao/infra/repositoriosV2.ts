// Repositório v2 das regras de preço (F6-T02.d, F13-T01; M4, D-75, D-84): `Lojas/{l}/RegrasPreco/{origemId}`,
// versionada. A sessão recebe as regras como entidades (`RegraCadastrada`), excluídas inclusive; a tela ainda envia o
// formato de hoje (`eventoId`/`origemId`, `origemNome`, `nomeRegra`, ajustes `{ tipo, valor }` e preços em reais), e o
// formato que ela recebe, com o nome da origem juntado das origens da sessão, fica em `ui/listasDaTelaV1.ts`.
import { bp, centavos, type Ajuste } from '@plataforma/dominio/dinheiro';
import { sucesso, type Result } from '@plataforma/dominio/erros';
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { ouvirComEstado, type EstadoDaLeitura } from '@plataforma/infra/leitura';
import { criarRepositorioDeTelaV2, type ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';
import type { RegistroDeTela } from '@plataforma/infra/listasDeTela';
import { REGRAS_DE_PRECO } from '../colecoes';
import { regraDeDocumentoV2, regraDeLegado } from '../dominio/legado';
import type { RegraCadastrada } from '../dominio/regra';

const ajusteV2 = (a: Ajuste | null): Dados | null =>
  a === null
    ? null
    : a.modo === 'percentual'
      ? { modo: 'percentual', bp: a.bp }
      : { modo: 'valor', centavos: a.centavos };

/** O ajuste como foi gravado, inclusive com valor zero (o `regraDeDocumentoV2` da venda o descarta). */
function ajusteGravado(raw: unknown): Ajuste | null {
  if (!raw || typeof raw !== 'object') return null;
  const a = raw as Dados;
  if (a['modo'] === 'percentual') return { modo: 'percentual', bp: bp(Math.round(Number(a['bp']) || 0)) };
  if (a['modo'] === 'valor') return { modo: 'valor', centavos: centavos(Math.round(Number(a['centavos']) || 0)) };
  return null;
}

/** A regra v2 como o código novo a vê, com o nome dela, a exclusão e os ajustes gravados. */
const regraCadastradaDeV2 = (id: string, dados: Dados): RegraCadastrada => ({
  ...regraDeDocumentoV2(id, dados),
  nome: typeof dados['nome'] === 'string' ? dados['nome'] : '',
  excluido: Boolean(dados['excluido']),
  comissao: ajusteGravado(dados['comissao']),
  descontoPadrao: ajusteGravado(dados['descontoPadrao']),
});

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

export function criarRepositoriosDaPrecificacaoV2(ctx: ContextoDoRepositorioV2) {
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
      /** As regras da loja, excluídas inclusive, na ordem lida (o nome da origem vem das origens da sessão). */
      ouvir: (aoMudar: (estado: EstadoDaLeitura<RegraCadastrada[]>) => void) =>
        ouvirComEstado<RegraCadastrada[]>(
          (pronto, falhou) =>
            base.ouvirDocumentos((docs) => pronto(docs.map((d) => regraCadastradaDeV2(d.id, d.dados))), falhou),
          aoMudar,
        ),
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
