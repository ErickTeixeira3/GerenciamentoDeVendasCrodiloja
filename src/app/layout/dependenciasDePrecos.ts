// As dependências das abas da seção Regras de Preço (F5-T06, F13-T04; D-72, D-73): a raiz de composição as monta da
// sessão para os três módulos (precificação, promoções e pagamentos), cada um com o seu provedor
// (`ProvedoresDePrecos`). Desde a F13-T04, as abas recebem as coleções da sessão (as entidades), e não as listas da tela.
import type { DependenciasDePagamentos } from '@modulos/pagamentos/publico/ui';
import type { DependenciasDaPrecificacao } from '@modulos/precificacao/publico/ui';
import type { DependenciasDasPromocoes } from '@modulos/promocoes/publico/ui';

import type { ComposicaoDaSessao } from '../composicao';

export interface DependenciasDePrecos {
  readonly precificacao: DependenciasDaPrecificacao;
  readonly promocoes: DependenciasDasPromocoes;
  readonly pagamentos: DependenciasDePagamentos;
}

export function dependenciasDePrecos(sessao: ComposicaoDaSessao, abrirOrigens: () => void): DependenciasDePrecos {
  const { regras, promocoes, formas, origens, produtos, categorias, colecoes } = sessao.colecoes;
  const { repositorios, registros } = sessao;
  return {
    precificacao: {
      listas: { regras, origens, produtos, categorias, colecoes },
      origemAtual: sessao.selecoes.origemAtual,
      acoes: {
        criar: (regra) => repositorios.regras.criar(regra),
        atualizar: (id, regra) => repositorios.regras.atualizar(id, regra),
        alternarAtivo: (id, ativoAtual) => repositorios.regras.alternarAtivo(id, ativoAtual),
        excluir: (id) => repositorios.regras.excluir(id),
      },
      abrirOrigens,
    },
    promocoes: {
      listas: { promocoes, origens, produtos, categorias, colecoes },
      acoes: {
        criar: (promocao) => repositorios.promocoes.criar(promocao),
        atualizar: (id, promocao) => repositorios.promocoes.atualizar(id, promocao),
        alternarAtivo: (id, ativoAtual) => repositorios.promocoes.alternarAtivo(id, ativoAtual),
        excluir: (id) => repositorios.promocoes.excluir(id),
      },
      estrategias: registros.estrategiasDePromocao,
    },
    pagamentos: {
      formas,
      formasRegistradas: registros.formasDePagamento,
      salvar: (config) => repositorios.formas.salvar(config),
    },
  };
}
