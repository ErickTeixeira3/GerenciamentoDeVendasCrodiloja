// Repositório v2 das regras de preço (F6-T02.d, F13-T01, F13-T04; M4, D-75, D-84): `Lojas/{l}/RegrasPreco/{origemId}`,
// versionada. A sessão recebe as regras como entidades (`RegraCadastrada`), excluídas inclusive, e a tela grava
// `DadosDaRegra`, em centavos e bp. O PDV lê as entidades (F13-T05), e o histórico não lê as regras (F13-T06). Desde
// a F14-T07.c (AF-33), as regras da gravação são os casos de uso de `aplicacao/regras.ts`: aqui só se ligam as portas e
// se lê.
import { dataDoInstante } from '@plataforma/dominio/datas';
import { bp, centavos, type Ajuste } from '@plataforma/dominio/dinheiro';
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { ouvirComEstado, type EstadoDaLeitura } from '@plataforma/infra/leitura';
import { versaoGravadaDe } from '@plataforma/infra/repositorioBaseV2';
import { criarRepositorioDeTelaV2, type ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';
import {
  alternarAtivoDaRegra,
  criarRegra,
  editarRegra,
  excluirRegra,
  type DependenciasDasRegras,
} from '../aplicacao/regras';
import { REGRAS_DE_PRECO } from '../colecoes';
import type { DadosDaRegra, RegraCadastrada } from '../dominio/regra';
import { regraDoDocumento } from './regraDoDocumento';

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

export function criarRepositoriosDaPrecificacaoV2(ctx: ContextoDoRepositorioV2) {
  const base = criarRepositorioDeTelaV2(REGRAS_DE_PRECO, ctx, {
    entidade: 'RegraPreco',
    versionada: true,
    daLoja: true,
  });
  const deps: DependenciasDasRegras = { unidadeDeTrabalho: ctx.unidadeDeTrabalho, regras: base.entidades };
  /**
   * A regra que valia para a origem em `em` e o número da versão dela, para o `contextoPreco` da venda editada (F11-T04,
   * AF-05). Pausada ou excluída naquela data, não valia; criada depois, ainda não existia (F15-T05.b, AF-60). Só para a
   * venda de antes do histórico (`antesDoHistorico`), a regra criada depois vale pela versão 1 (S-04, S-05).
   */
  const lerVigenteComVersaoEm = async (origemId: string, em: Date, antesDoHistorico = false) => {
    const dados = await ctx.leitor.lerVersaoVigente({ colecao: REGRAS_DE_PRECO, id: origemId }, em);
    if (!dados || dados['ativo'] === false || dados['excluido'] === true) return null;
    const criadaEm = dataDoInstante(dados['criadoEm']);
    if (!antesDoHistorico && criadaEm && criadaEm > em) return null;
    return { regra: regraDoDocumento(origemId, dados), versao: versaoGravadaDe(dados) };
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
      criar: (regra: DadosDaRegra) => criarRegra(deps, regra),
      atualizar: (id: string, regra: DadosDaRegra) => editarRegra(deps, id, regra),
      alternarAtivo: (id: string, ativoAtual: boolean) => alternarAtivoDaRegra(deps, id, ativoAtual),
      excluir: (id: string) => excluirRegra(deps, id),
      /** Lê a versão `versao` da regra em `Versoes/{versao}` (D-75, F7-T04). */
      async lerVersao(id: string, versao: number) {
        const dados = await ctx.leitor.lerDocumento({ colecao: REGRAS_DE_PRECO, id, versao });
        return dados ? regraDoDocumento(id, dados) : null;
      },
      /** Lê a versão vigente da regra da `origemId` no instante `em` (D-15, §5.7). */
      lerVigenteEm: async (origemId: string, em: Date, antesDoHistorico = false) =>
        (await lerVigenteComVersaoEm(origemId, em, antesDoHistorico))?.regra ?? null,
      lerVigenteComVersaoEm,
    },
    /** O que a venda lê da precificação (F14-T07.a, D-104): a versão da regra, do cache, para o `contextoPreco`. */
    paraAVenda: {
      versaoDaRegra: async (regraId: string) =>
        versaoGravadaDe(await ctx.leitor.lerDoCache({ colecao: REGRAS_DE_PRECO, id: regraId })),
    },
  };
}
