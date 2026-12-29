// Repositório v2 das promoções (F6-T02.d, F13-T01, F13-T04; M010, D-37, D-75, D-84): `Empresas/{e}/Promocoes`,
// versionada. A sessão recebe as promoções como entidades (`PromocaoCadastrada`), excluídas inclusive, e a tela grava
// `DadosDaPromocao`: o desconto como `Ajuste` e as origens com `null` para "todas" (`escopo.origemIds`). A edição
// mantém as lojas gravadas em `escopo.lojaIds` (AF-32), que a tela não edita. O PDV lê as entidades (F13-T05). Desde a
// F14-T07.c (AF-33), essas regras da gravação são os casos de uso de `aplicacao/promocoes.ts`: aqui só se ligam as
// portas e se lê.
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { ouvirComEstado, type EstadoDaLeitura } from '@plataforma/infra/leitura';
import { versaoGravadaDe } from '@plataforma/infra/repositorioBaseV2';
import { criarRepositorioDeTelaV2, type ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';
import {
  alternarAtivoDaPromocao,
  criarPromocao,
  editarPromocao,
  excluirPromocao,
  type DependenciasDasPromocoes,
} from '../aplicacao/promocoes';
import { PROMOCOES } from '../colecoes';
import type { DadosDaPromocao, PromocaoCadastrada } from '../dominio/promocao';
import { promocaoDoDocumento } from './promocaoDoDocumento';

const promocaoCadastradaDeV2 = (id: string, dados: Dados): PromocaoCadastrada => ({
  ...promocaoDoDocumento(id, dados),
  excluido: Boolean(dados['excluido']),
});

export function criarRepositoriosDePromocoesV2(ctx: ContextoDoRepositorioV2) {
  const base = criarRepositorioDeTelaV2(PROMOCOES, ctx, { entidade: 'Promocao', versionada: true, daLoja: false });
  const deps: DependenciasDasPromocoes = {
    unidadeDeTrabalho: ctx.unidadeDeTrabalho,
    relogio: ctx.relogio,
    promocoes: base.entidades,
  };
  return {
    promocoes: {
      /** As promoções da empresa, excluídas inclusive, na ordem lida. */
      ouvir: (aoMudar: (estado: EstadoDaLeitura<PromocaoCadastrada[]>) => void) =>
        ouvirComEstado<PromocaoCadastrada[]>(
          (pronto, falhou) =>
            base.ouvirDocumentos((docs) => pronto(docs.map((d) => promocaoCadastradaDeV2(d.id, d.dados))), falhou),
          aoMudar,
        ),
      criar: (p: DadosDaPromocao) => criarPromocao(deps, p),
      atualizar: (id: string, p: DadosDaPromocao) => editarPromocao(deps, id, p),
      alternarAtivo: (id: string, ativoAtual: boolean) => alternarAtivoDaPromocao(deps, id, ativoAtual),
      excluir: (id: string) => excluirPromocao(deps, id),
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
