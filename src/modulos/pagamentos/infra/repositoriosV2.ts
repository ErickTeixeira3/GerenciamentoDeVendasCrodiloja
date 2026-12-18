// Repositório v2 das formas de pagamento (F6-T02.d; M5, D-75, D-84): `Lojas/{l}/Configuracoes/formasPagamento`,
// versionada, um documento só. A tela continua recebendo e enviando `{ forma: { taxa, desconto } }` com
// `{ ativo, tipo, valor }`; a v2 grava `metodos: { forma: { habilitado, taxa, desconto } }` em centavos e bp.
import { ajusteParaTelaV1 } from '@plataforma/dominio/ajusteDaTelaV1';
import type { Ajuste } from '@plataforma/dominio/dinheiro';
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { sucesso } from '@plataforma/dominio/erros';
import type { AoFalhar } from '@plataforma/infra/leitura';
import { criarRepositorioDeTelaV2, type ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';
import type { RegistroDeTela } from '@plataforma/infra/listasDeTela';
import { FORMAS_DE_PAGAMENTO } from '../colecoes';
import {
  configDePagamentosDeDocumentoV2,
  configDePagamentosDeLegado,
  type AjusteDaForma,
} from '../dominio/configuracao';

export const formasPadraoParaTela = (): Record<string, { ativo: boolean; tipo: string; valor: number }> => ({
  pix: { ativo: false, tipo: 'pct', valor: 0 },
  dinheiro: { ativo: false, tipo: 'pct', valor: 0 },
  debito: { ativo: false, tipo: 'pct', valor: 0 },
  credito: { ativo: false, tipo: 'pct', valor: 0 },
});

const ajusteAtivavel = (a: AjusteDaForma): Dados => {
  const ajuste: Ajuste = a.ajuste;
  return ajuste.modo === 'percentual'
    ? { ativo: a.ativo, modo: 'percentual', bp: ajuste.bp }
    : { ativo: a.ativo, modo: 'valor', centavos: ajuste.centavos };
};

const ajusteDaTela = (a: unknown) => {
  const d = (a ?? {}) as { readonly ativo?: boolean } & Ajuste;
  return { ativo: Boolean(d.ativo), ...ajusteParaTelaV1(d) };
};

/** `metodos` v2 → o documento que a tela recebe hoje. */
function formasParaTelaV1(dados: Dados | null): RegistroDeTela {
  if (!dados) return formasPadraoParaTela();
  const metodos = (dados['metodos'] ?? {}) as Readonly<Record<string, Dados>>;
  return Object.fromEntries(
    Object.entries(metodos).map(([forma, m]) => [
      forma,
      { taxa: ajusteDaTela(m['taxa']), desconto: ajusteDaTela(m['desconto']) },
    ]),
  );
}

export function criarRepositoriosDePagamentosV2(ctx: ContextoDoRepositorioV2) {
  const base = criarRepositorioDeTelaV2(FORMAS_DE_PAGAMENTO, ctx, {
    entidade: 'FormasPagamento',
    versionada: true,
    daLoja: true,
    porDocumento: true,
  });
  /** O documento é da loja e a `Auditoria` é da empresa: o id da loja nomeia a auditoria (`FormasPagamento-{loja}-{n}`). */
  const ID = ctx.lojaId;
  return {
    formas: {
      ouvirParaTelaV1: (aoMudar: (config: RegistroDeTela) => void, aoFalhar: AoFalhar) =>
        ctx.leitor.ouvirDocumento(
          { colecao: FORMAS_DE_PAGAMENTO },
          (dados) => aoMudar(formasParaTelaV1(dados)),
          aoFalhar,
        ),
      async salvar(config: RegistroDeTela | null | undefined) {
        const anterior = await base.lerDoCache(ID);
        const habilitado = (forma: string) => {
          const m = (anterior?.['metodos'] as Readonly<Record<string, Dados>> | undefined)?.[forma];
          return m ? m['habilitado'] !== false : true;
        };
        const metodos = Object.fromEntries(
          Object.entries(configDePagamentosDeLegado(config ?? {})).map(([forma, c]) => [
            forma,
            { habilitado: habilitado(forma), taxa: ajusteAtivavel(c.taxa), desconto: ajusteAtivavel(c.desconto) },
          ]),
        );
        const r = anterior
          ? await base.atualizar(ID, { metodos }, { acao: 'editar' })
          : await base.criar({ metodos }, { acao: 'criar' }, { id: ID });
        return r.ok ? sucesso(undefined) : r;
      },
      /** Lê a versão `versao` das formas de pagamento em `Versoes/{versao}` (D-75, F7-T04). */
      async lerVersao(versao: number) {
        const dados = await ctx.leitor.lerDocumento({ colecao: FORMAS_DE_PAGAMENTO, versao });
        return dados ? configDePagamentosDeDocumentoV2(dados) : {};
      },
      /** Lê a configuração de pagamento vigente em `em` (A9, §5.7). */
      async lerVigenteEm(em: Date) {
        const dados = await ctx.leitor.lerVersaoVigente({ colecao: FORMAS_DE_PAGAMENTO }, em);
        return configDePagamentosDeDocumentoV2(dados);
      },
    },
  };
}

export type RepositoriosDePagamentosDaTela = ReturnType<typeof criarRepositoriosDePagamentosV2>;
