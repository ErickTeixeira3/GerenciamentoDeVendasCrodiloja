// Repositório v2 das regras de preço (F6-T02.d, F13-T01, F13-T04; M4, D-75, D-84): `Lojas/{l}/RegrasPreco/{origemId}`,
// versionada. A sessão recebe as regras como entidades (`RegraCadastrada`), excluídas inclusive, e a tela grava
// `DadosDaRegra`, em centavos e bp. O PDV lê as entidades (F13-T05), e o histórico não lê as regras (F13-T06).
import { bp, centavos, type Ajuste } from '@plataforma/dominio/dinheiro';
import { sucesso, type Result } from '@plataforma/dominio/erros';
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { ouvirComEstado, type EstadoDaLeitura } from '@plataforma/infra/leitura';
import { versaoGravadaDe } from '@plataforma/infra/repositorioBaseV2';
import { criarRepositorioDeTelaV2, type ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';
import { REGRAS_DE_PRECO } from '../colecoes';
import type { DadosDaRegra, RegraCadastrada } from '../dominio/regra';
import { regraDoDocumento } from './regraDoDocumento';

const ajusteV2 = (a: Ajuste | null): Dados | null =>
  a === null
    ? null
    : a.modo === 'percentual'
      ? { modo: 'percentual', bp: a.bp }
      : { modo: 'valor', centavos: a.centavos };

/** O ajuste como foi gravado, inclusive com valor zero (o `regraDoDocumento` da venda o descarta). */
function ajusteGravado(raw: unknown): Ajuste | null {
  if (!raw || typeof raw !== 'object') return null;
  const a = raw as Dados;
  if (a['modo'] === 'percentual') return { modo: 'percentual', bp: bp(Math.round(Number(a['bp']) || 0)) };
  if (a['modo'] === 'valor') return { modo: 'valor', centavos: centavos(Math.round(Number(a['centavos']) || 0)) };
  return null;
}

/** A regra v2 como o código novo a vê, com o nome dela, a exclusão e os ajustes gravados. */
const regraCadastradaDeV2 = (id: string, dados: Dados): RegraCadastrada => ({
  ...regraDoDocumento(id, dados),
  nome: typeof dados['nome'] === 'string' ? dados['nome'] : '',
  excluido: Boolean(dados['excluido']),
  comissao: ajusteGravado(dados['comissao']),
  descontoPadrao: ajusteGravado(dados['descontoPadrao']),
});

/** A regra do formulário → os campos v2. Sem nome, o da origem (o formulário sempre manda um). */
const camposDaRegra = (regra: DadosDaRegra): Dados => ({
  nome: regra.nome.trim() || `Regra - ${regra.origemId}`,
  ativo: regra.ativo,
  comissao: ajusteV2(regra.comissao),
  descontoPadrao: ajusteV2(regra.descontoPadrao),
  precosPorCategoriaCentavos: { ...regra.precosPorCategoria },
  precosPorColecaoCentavos: { ...regra.precosPorColecao },
  precosPorProdutoCentavos: { ...regra.precosPorProduto },
});

export function criarRepositoriosDaPrecificacaoV2(ctx: ContextoDoRepositorioV2) {
  const base = criarRepositorioDeTelaV2(REGRAS_DE_PRECO, ctx, {
    entidade: 'RegraPreco',
    versionada: true,
    daLoja: true,
  });
  /** A regra vigente e o número da versão dela, para o `contextoPreco` da venda editada (F11-T04, AF-05). */
  const lerVigenteComVersaoEm = async (origemId: string, em: Date) => {
    const dados = await ctx.leitor.lerVersaoVigente({ colecao: REGRAS_DE_PRECO, id: origemId }, em);
    return dados ? { regra: regraDoDocumento(origemId, dados), versao: versaoGravadaDe(dados) } : null;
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
      async criar(regra: DadosDaRegra): Promise<Result<{ readonly id: string }>> {
        const id = regra.origemId;
        const anterior = await base.lerDoCache(id);
        if (anterior?.['excluido'] !== true) return base.criar(camposDaRegra(regra), { acao: 'criar' }, { id });
        const restaurada = { ...camposDaRegra(regra), excluido: false, excluidoEm: null, excluidoPorUid: null };
        const r = await base.atualizar(id, restaurada, { acao: 'restaurar' });
        return r.ok ? sucesso({ id }) : r;
      },
      atualizar: (id: string, regra: DadosDaRegra) => base.atualizar(id, camposDaRegra(regra), { acao: 'editar' }),
      alternarAtivo: (id: string, ativoAtual: boolean) =>
        base.atualizar(id, { ativo: !ativoAtual }, { acao: 'editar' }),
      excluir: (id: string) => base.excluir(id, { acao: 'excluir' }, undefined, { ativo: false }),
      /** Lê a versão `versao` da regra em `Versoes/{versao}` (D-75, F7-T04). */
      async lerVersao(id: string, versao: number) {
        const dados = await ctx.leitor.lerDocumento({ colecao: REGRAS_DE_PRECO, id, versao });
        return dados ? regraDoDocumento(id, dados) : null;
      },
      /** Lê a versão vigente da regra da `origemId` no instante `em` (D-15, §5.7). */
      lerVigenteEm: async (origemId: string, em: Date) => (await lerVigenteComVersaoEm(origemId, em))?.regra ?? null,
      lerVigenteComVersaoEm,
    },
    /** O que a venda lê da precificação (F14-T07.a, D-104): a versão da regra, do cache, para o `contextoPreco`. */
    paraAVenda: {
      versaoDaRegra: async (regraId: string) =>
        versaoGravadaDe(await ctx.leitor.lerDoCache({ colecao: REGRAS_DE_PRECO, id: regraId })),
    },
  };
}
