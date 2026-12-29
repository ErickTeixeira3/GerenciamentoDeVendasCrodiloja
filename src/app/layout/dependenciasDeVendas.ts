// Montagem das dependências de PDV e Histórico para os provedores no shell (F9-T02..T06).
import { VENDA_NAO_CONFIRMADA, type DependenciasDoHistorico, type DependenciasDoPdv } from '@modulos/vendas/publico/ui';
import type { RegistradorDeErros } from '@plataforma/aplicacao/registradorDeErros';
import type { ComposicaoDaSessao, EmpresaELoja } from '../composicao';
import { fonteDaEdicaoV2 } from './edicaoDeVenda';

export function dependenciasDePdvDaSessao(
  sessao: ComposicaoDaSessao,
  onde: EmpresaELoja,
  online: boolean,
  errosApp?: RegistradorDeErros,
): DependenciasDoPdv {
  return {
    // As coleções da sessão como entidades (F13-T05; os depósitos desde a F13-T03).
    listas: {
      produtos: sessao.colecoes.produtos,
      categorias: sessao.colecoes.categorias,
      origens: sessao.colecoes.origens,
      depositos: sessao.colecoes.depositos,
      regras: sessao.colecoes.regras,
      promocoes: sessao.colecoes.promocoes,
      formas: sessao.colecoes.formas,
    },
    registros: sessao.registros,
    origemAtual: sessao.selecoes.origemAtual,
    carrinho: sessao.carrinho,
    registrar: sessao.casosDeUso.vendas.registrar,
    ...(sessao.relatorios ? { rankingCategorias: sessao.relatorios.rankingCategorias } : {}),
    lerFoto: (id) => sessao.repositorios.produtos.lerFoto(id),
    vendasPendentes: sessao.vendasPendentes,
    online,
    ...(errosApp
      ? {
          registrarErro: (erro) =>
            void errosApp.registrar(erro.causa instanceof Error ? erro.causa : new Error(erro.codigo), {
              empresaId: onde.empresaId,
              lojaId: onde.lojaId,
              contexto: { area: 'pdv.sync', codigo: erro.codigo },
            }),
        }
      : {}),
  };
}

/**
 * Confere as vendas pendentes herdadas do aparelho (F11-T03; plano §4.6, passo 7): a que não chegou ao banco vai
 * para as recusadas (o banner mostra e restaura o rascunho) e é registrada em `ErrosApp`. Devolve a função que para.
 */
export function reconciliarPendentesDaSessao(
  sessao: ComposicaoDaSessao,
  empresaId: string,
  lojaId: string,
  errosApp?: RegistradorDeErros,
): () => void {
  return sessao.reconciliarVendasPendentes(
    (vendaId) => {
      void errosApp?.registrar(new Error(VENDA_NAO_CONFIRMADA), {
        empresaId,
        lojaId,
        contexto: { area: 'pdv.sync', codigo: VENDA_NAO_CONFIRMADA, vendaId },
      });
    },
    // A conferência que falhou por outro motivo que não a falta de rede (F14-T05, AF-51).
    (erro) => {
      void errosApp?.registrar(erro.causa instanceof Error ? erro.causa : new Error(erro.codigo), {
        empresaId,
        lojaId,
        contexto: { area: 'pdv.sync', codigo: erro.codigo },
      });
    },
  );
}

export function dependenciasDoHistoricoDaSessao(sessao: ComposicaoDaSessao, veCusto: boolean): DependenciasDoHistorico {
  const { origens, produtos, saldos, categorias, colecoes } = sessao.colecoes;
  return {
    // As coleções da sessão como entidades (F13-T06; antes, as listas no formato da tela).
    listas: { origens, produtos, saldos, categorias, colecoes },
    registros: sessao.registros,
    origemAtual: sessao.selecoes.origemAtual,
    editar: sessao.casosDeUso.vendas.editar,
    cancelar: sessao.casosDeUso.vendas.cancelar,
    veCusto,
    edicaoV2: fonteDaEdicaoV2(sessao),
    fontePaginada: sessao.vendasConsulta,
    ...(sessao.relatorios
      ? {
          fonteIndicadores: sessao.relatorios.indicadores,
          observarMudancas: sessao.relatorios.ouvirMudancas,
        }
      : {}),
  };
}
