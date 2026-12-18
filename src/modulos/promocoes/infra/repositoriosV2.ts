// Repositório v2 das promoções (F6-T02.d; M010, D-37, D-75, D-84): `Empresas/{e}/Promocoes`, versionada. A tela
// continua com o formato de hoje: `tipoDesconto` (`pct`/`val`) e `valorDesconto` (% ou reais) e as origens com o
// sentinela `['todas']`, que na v2 vira `escopo.origemIds = null`.
import type { Ajuste } from '@plataforma/dominio/dinheiro';
import { ajusteParaTelaV1 } from '@plataforma/dominio/ajusteDaTelaV1';
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import type { AoFalhar, DocumentoLido } from '@plataforma/infra/leitura';
import { criarRepositorioDeTelaV2, type ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';
import type { AoMudarTelaV1, ObjetoDaTelaV1 } from '@plataforma/infra/telaV1';
import { listaComExcluidos, type RegistroDeTela } from '@plataforma/infra/listasDeTela';
import { PROMOCOES } from '../colecoes';
import { promocaoDeDocumentoV2, promocaoDeLegado } from '../dominio/legado';

const compararPromocoes = (a: RegistroDeTela, b: RegistroDeTela): number => {
  const ativaA = a['ativo'] !== false ? 1 : 0;
  const ativaB = b['ativo'] !== false ? 1 : 0;
  if (ativaA !== ativaB) return ativaB - ativaA;
  return String(a['nome'] || '').localeCompare(String(b['nome'] || ''), 'pt-BR', { sensitivity: 'base' });
};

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

function promocaoParaTelaV1(d: DocumentoLido): ObjetoDaTelaV1 {
  const desconto = ajusteParaTelaV1(d.dados['desconto'] as Ajuste);
  const escopo = (d.dados['escopo'] ?? {}) as { readonly origemIds?: readonly string[] | null };
  return {
    ...d.dados,
    id: d.id,
    tipoDesconto: desconto.tipo,
    valorDesconto: desconto.valor,
    origemIds: escopo.origemIds ? [...escopo.origemIds] : ['todas'],
  };
}

export function criarRepositoriosDePromocoesV2(ctx: ContextoDoRepositorioV2) {
  const base = criarRepositorioDeTelaV2(PROMOCOES, ctx, { entidade: 'Promocao', versionada: true, daLoja: false });
  return {
    promocoes: {
      ouvirParaTelaV1: (aoMudar: AoMudarTelaV1, aoFalhar: AoFalhar) =>
        base.ouvirDocumentos(
          (docs) => aoMudar(listaComExcluidos(docs.map(promocaoParaTelaV1).sort(compararPromocoes))),
          aoFalhar,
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
