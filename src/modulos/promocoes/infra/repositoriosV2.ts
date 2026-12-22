// Repositório v2 das promoções (F6-T02.d, F13-T01; M010, D-37, D-75, D-84): `Empresas/{e}/Promocoes`, versionada. A
// sessão recebe as promoções como entidades (`PromocaoCadastrada`), excluídas inclusive; a tela ainda envia o formato
// de hoje (`tipoDesconto` `pct`/`val`, `valorDesconto` em % ou reais e as origens com o sentinela `['todas']`, que na
// v2 vira `escopo.origemIds = null`), e o formato que ela recebe fica em `ui/listasDaTelaV1.ts`.
import type { Ajuste } from '@plataforma/dominio/dinheiro';
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { ouvirComEstado, type EstadoDaLeitura } from '@plataforma/infra/leitura';
import { criarRepositorioDeTelaV2, type ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';
import type { RegistroDeTela } from '@plataforma/infra/listasDeTela';
import { PROMOCOES } from '../colecoes';
import { promocaoDeDocumentoV2, promocaoDeLegado } from '../dominio/legado';
import type { PromocaoCadastrada } from '../dominio/promocao';

const ajusteV2 = (a: Ajuste): Dados =>
  a.modo === 'percentual' ? { modo: 'percentual', bp: a.bp } : { modo: 'valor', centavos: a.centavos };

/** A promoção da tela → os campos v2 (sem `ordem`, que só a criação dá). */
function camposDaPromocao(p: RegistroDeTela): Dados {
  const promo = promocaoDeLegado({ ...p, id: '' });
  return {
    nome: promo.nome.trim() || 'Promoção sem nome',
    ativo: promo.ativo,
    tipo: 'quantidade',
    tipoAlvo: promo.tipoAlvo,
    alvoIds: [...promo.alvoIds],
    quantidadeMinima: promo.quantidadeMinima,
    modoAplicacao: promo.modoAplicacao,
    desconto: ajusteV2(promo.desconto),
    escopo: { lojaIds: null, origemIds: promo.origemIds ? [...promo.origemIds] : null },
  };
}

const promocaoCadastradaDeV2 = (id: string, dados: Dados): PromocaoCadastrada => ({
  ...promocaoDeDocumentoV2(id, dados),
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
      // M010 faz com as antigas (0, 1, 2…): uma nova recebe a hora em milissegundos, que fica depois de todas.
      criar: (p: RegistroDeTela) =>
        base.criar({ ...camposDaPromocao(p), ordem: ctx.relogio.agora().getTime() }, { acao: 'criar' }),
      atualizar: (id: string, p: RegistroDeTela) => base.atualizar(id, camposDaPromocao(p), { acao: 'editar' }),
      alternarAtivo: (id: string, ativoAtual: unknown) =>
        base.atualizar(id, { ativo: !ativoAtual }, { acao: 'editar' }),
      excluir: (id: string) => base.excluir(id, { acao: 'excluir' }, undefined, { ativo: false }),
      /** Lê a versão `versao` da promoção em `Versoes/{versao}` (D-75, F7-T04). */
      async lerVersao(id: string, versao: number) {
        const dados = await ctx.leitor.lerDocumento({ colecao: PROMOCOES, id, versao });
        return dados ? promocaoDeDocumentoV2(id, dados) : null;
      },
    },
  };
}

export type RepositoriosDePromocoesDaTela = ReturnType<typeof criarRepositoriosDePromocoesV2>;
