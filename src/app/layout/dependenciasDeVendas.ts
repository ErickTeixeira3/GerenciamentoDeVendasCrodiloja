// Montagem das dependências de PDV e Histórico para os provedores no shell (F9-T02..T06).
import type { DependenciasDoHistorico, DependenciasDoPdv } from '@modulos/vendas/publico/ui';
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
    listas: sessao.colecoes,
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

export function dependenciasDoHistoricoDaSessao(sessao: ComposicaoDaSessao, veCusto: boolean): DependenciasDoHistorico {
  const { origens, produtos, categorias, colecoes, regras } = sessao.colecoes;
  return {
    listas: { origens, produtos, categorias, colecoes, regras },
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
