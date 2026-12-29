// Repositório v2 das promoções (F6-T02.d, F13-T01, F13-T04; M010, D-37, D-75, D-84): `Empresas/{e}/Promocoes`,
// versionada. A sessão recebe as promoções como entidades (`PromocaoCadastrada`), excluídas inclusive, e a tela grava
// `DadosDaPromocao`: o desconto como `Ajuste` e as origens com `null` para "todas" (`escopo.origemIds`). A edição
// mantém as lojas gravadas em `escopo.lojaIds` (AF-32), que a tela não edita. O PDV lê as entidades (F13-T05).
import type { Ajuste } from '@plataforma/dominio/dinheiro';
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { ouvirComEstado, type EstadoDaLeitura } from '@plataforma/infra/leitura';
import { versaoGravadaDe } from '@plataforma/infra/repositorioBaseV2';
import { criarRepositorioDeTelaV2, type ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';
import { PROMOCOES } from '../colecoes';
import type { DadosDaPromocao, PromocaoCadastrada } from '../dominio/promocao';
import { promocaoDoDocumento } from './promocaoDoDocumento';

const ajusteV2 = (a: Ajuste): Dados =>
  a.modo === 'percentual' ? { modo: 'percentual', bp: a.bp } : { modo: 'valor', centavos: a.centavos };

/** A promoção da tela → os campos v2, sem o `escopo` e sem a `ordem` (que só a criação dá). */
const camposDaPromocao = (p: DadosDaPromocao): Dados => ({
  nome: p.nome.trim() || 'Promoção sem nome',
  ativo: p.ativo,
  tipo: 'quantidade',
  tipoAlvo: p.tipoAlvo || 'categoria',
  alvoIds: [...p.alvoIds],
  quantidadeMinima: Math.max(1, Math.trunc(p.quantidadeMinima) || 1),
  modoAplicacao: p.modoAplicacao === 'atingiu' ? 'atingiu' : 'lote',
  desconto: ajusteV2(p.desconto),
});

const origensDoEscopo = (p: DadosDaPromocao): string[] | null => (p.origemIds ? [...p.origemIds] : null);

/** As lojas gravadas no escopo; sem elas (ou num documento antigo), todas (`null`). */
function lojasGravadas(anterior: Dados): readonly string[] | null {
  const escopo = anterior['escopo'];
  const lojas = escopo && typeof escopo === 'object' ? (escopo as Dados)['lojaIds'] : null;
  return Array.isArray(lojas) ? (lojas as string[]) : null;
}

const promocaoCadastradaDeV2 = (id: string, dados: Dados): PromocaoCadastrada => ({
  ...promocaoDoDocumento(id, dados),
  excluido: Boolean(dados['excluido']),
});

export function criarRepositoriosDePromocoesV2(ctx: ContextoDoRepositorioV2) {
  const base = criarRepositorioDeTelaV2(PROMOCOES, ctx, { entidade: 'Promocao', versionada: true, daLoja: false });
  return {
    promocoes: {
      /** As promoções da empresa, excluídas inclusive, na ordem lida. */
      ouvir: (aoMudar: (estado: EstadoDaLeitura<PromocaoCadastrada[]>) => void) =>
        ouvirComEstado<PromocaoCadastrada[]>(
          (pronto, falhou) =>
            base.ouvirDocumentos((docs) => pronto(docs.map((d) => promocaoCadastradaDeV2(d.id, d.dados))), falhou),
          aoMudar,
        ),
      // A ordem de aplicação na tela continua a de hoje (ativas, depois o nome); `ordem` guarda a de criação, como a
      // M010 faz com as antigas (0, 1, 2…): uma nova recebe a hora em milissegundos, que fica depois de todas. Uma
      // promoção nova vale em todas as lojas da empresa.
      criar: (p: DadosDaPromocao) =>
        base.criar(
          {
            ...camposDaPromocao(p),
            escopo: { lojaIds: null, origemIds: origensDoEscopo(p) },
            ordem: ctx.relogio.agora().getTime(),
          },
          { acao: 'criar' },
        ),
      atualizar: (id: string, p: DadosDaPromocao) =>
        base.atualizar(
          id,
          (anterior) => ({
            ...camposDaPromocao(p),
            escopo: { lojaIds: lojasGravadas(anterior), origemIds: origensDoEscopo(p) },
          }),
          { acao: 'editar' },
        ),
      alternarAtivo: (id: string, ativoAtual: boolean) =>
        base.atualizar(id, { ativo: !ativoAtual }, { acao: 'editar' }),
      excluir: (id: string) => base.excluir(id, { acao: 'excluir' }, undefined, { ativo: false }),
      /** Lê a versão `versao` da promoção em `Versoes/{versao}` (D-75, F7-T04). */
      async lerVersao(id: string, versao: number) {
        const dados = await ctx.leitor.lerDocumento({ colecao: PROMOCOES, id, versao });
        return dados ? promocaoDoDocumento(id, dados) : null;
      },
    },
    /** O que a venda lê das promoções (F14-T07.a, D-104), do cache: as que valem no `contextoPreco`. */
    paraAVenda: {
      /** As ativas e não excluídas, com a versão gravada válida, em ordem de id. */
      async promocoesAtivas() {
        const docs = await ctx.leitor.lerColecaoDoCache(PROMOCOES);
        return docs
          .filter((d) => d.dados['ativo'] === true && d.dados['excluido'] !== true)
          .flatMap((d) => {
            const versao = versaoGravadaDe(d.dados);
            return versao === null ? [] : [{ id: d.id, versao }];
          })
          .sort((a, b) => a.id.localeCompare(b.id));
      },
    },
  };
}
