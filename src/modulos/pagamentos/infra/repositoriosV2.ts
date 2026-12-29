// Repositório v2 das formas de pagamento (F6-T02.d, F13-T04; M5, D-75, D-84): `Lojas/{l}/Configuracoes/formasPagamento`,
// versionada, um documento só. A v2 grava `metodos: { forma: { habilitado, taxa, desconto } }` em centavos e bp, e a
// sessão recebe as formas gravadas (`ConfiguracaoDasFormas`, ou `null` sem documento; F13-T01). A aba grava a
// configuração em centavos e bp (`ConfigDePagamentos`, F13-T04), e o PDV lê as formas gravadas (F13-T05). Desde a
// F14-T07.c (AF-33), a gravação é o caso de uso de `aplicacao/formas.ts`: aqui só se ligam as portas e se lê.
import { bp, centavos } from '@plataforma/dominio/dinheiro';
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { ouvirComEstado, type EstadoDaLeitura } from '@plataforma/infra/leitura';
import { versaoGravadaDe } from '@plataforma/infra/repositorioBaseV2';
import { criarRepositorioDeTelaV2, type ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';
import { salvarFormas } from '../aplicacao/formas';
import { FORMAS_DE_PAGAMENTO } from '../colecoes';
import {
  configDePagamentosDeDocumentoV2,
  type AjusteDaForma,
  type ConfigDePagamentos,
  type ConfiguracaoDasFormas,
} from '../dominio/configuracao';
import type { FormasDePagamento } from '../dominio/formas';

/** O ajuste como foi gravado: a chave `ativo` e o valor, mesmo zero (o `configDePagamentosDeDocumentoV2` os combina). */
function ajusteGravado(raw: unknown): AjusteDaForma {
  const a = (raw && typeof raw === 'object' ? raw : {}) as Dados;
  return {
    ativo: Boolean(a['ativo']),
    ajuste:
      a['modo'] === 'percentual'
        ? { modo: 'percentual', bp: bp(Math.round(Number(a['bp']) || 0)) }
        : { modo: 'valor', centavos: centavos(Math.round(Number(a['centavos']) || 0)) },
  };
}

/** `metodos` v2 → as formas gravadas, só as que estão no documento. */
const configuracaoDasFormasDeV2 = (dados: Dados): ConfiguracaoDasFormas =>
  Object.fromEntries(
    Object.entries((dados['metodos'] ?? {}) as Readonly<Record<string, Dados>>).map(([forma, m]) => [
      forma,
      { habilitado: m['habilitado'] !== false, taxa: ajusteGravado(m['taxa']), desconto: ajusteGravado(m['desconto']) },
    ]),
  );

/** `formas`: o registro montado na raiz de composição (F14-T02.b), com as formas que as extensões registraram. */
export function criarRepositoriosDePagamentosV2(ctx: ContextoDoRepositorioV2, formas: FormasDePagamento) {
  const base = criarRepositorioDeTelaV2(FORMAS_DE_PAGAMENTO, ctx, {
    entidade: 'FormasPagamento',
    versionada: true,
    daLoja: true,
    porDocumento: true,
  });
  /** O documento é da loja e a `Auditoria` é da empresa: o id da loja nomeia a auditoria (`FormasPagamento-{loja}-{n}`). */
  const deps = { unidadeDeTrabalho: ctx.unidadeDeTrabalho, formas: base.entidades, id: ctx.lojaId };
  return {
    formas: {
      /** As formas gravadas da loja, ou `null` enquanto a loja não tem o documento. */
      ouvir: (aoMudar: (estado: EstadoDaLeitura<ConfiguracaoDasFormas | null>) => void) =>
        ouvirComEstado<ConfiguracaoDasFormas | null>(
          (pronto, falhou) =>
            ctx.leitor.ouvirDocumento(
              { colecao: FORMAS_DE_PAGAMENTO },
              (dados) => pronto(dados ? configuracaoDasFormasDeV2(dados) : null),
              falhou,
            ),
          aoMudar,
        ),
      /** Grava as formas da configuração; a habilitação de cada uma fica como estava (sem documento, habilitada). */
      salvar: (config: ConfigDePagamentos) => salvarFormas(deps, config),
      /** Lê a versão `versao` das formas de pagamento em `Versoes/{versao}` (D-75, F7-T04). */
      async lerVersao(versao: number) {
        const dados = await ctx.leitor.lerDocumento({ colecao: FORMAS_DE_PAGAMENTO, versao });
        return dados ? configDePagamentosDeDocumentoV2(dados, formas) : {};
      },
      /** Lê a configuração de pagamento vigente em `em` (A9, §5.7). */
      async lerVigenteEm(em: Date) {
        const dados = await ctx.leitor.lerVersaoVigente({ colecao: FORMAS_DE_PAGAMENTO }, em);
        return configDePagamentosDeDocumentoV2(dados, formas);
      },
    },
    /** O que a venda lê dos pagamentos (F14-T07.a, D-104): a versão das formas da loja, do cache. */
    paraAVenda: {
      versaoDasFormas: async () => versaoGravadaDe(await ctx.leitor.lerDoCache({ colecao: FORMAS_DE_PAGAMENTO })),
    },
  };
}
