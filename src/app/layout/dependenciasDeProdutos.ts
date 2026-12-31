// As dependências das telas da seção Produtos (F5-T05; D-72, D-73): o catálogo (produtos, categorias e coleções) e
// o estoque (casos de uso, depósitos e o vínculo das origens, que é do módulo de origens, acima do estoque). Fora do
// AppShell, para ele não crescer; o `app/` é quem liga os módulos. Desde a F13-T02 e a F13-T03, as listas são as
// coleções da sessão (as entidades): os produtos, os saldos, as categorias, as coleções, os depósitos e as origens.
import { useMemo } from 'react';

import type { DependenciasDoCatalogo } from '@modulos/catalogo/publico/ui';
import type { DependenciasDoEstoque } from '@modulos/estoque/publico/ui';
import { valorCarregado } from '@plataforma/ui/dados/storeDeColecao';

import type { ComposicaoDaSessao } from '../composicao';

export function useDependenciasDeProdutos(sessao: ComposicaoDaSessao) {
  return useMemo(() => {
    const { produtos, saldos, categorias, colecoes, depositos, origens } = sessao.colecoes;
    const repos = sessao.repositorios;
    const casos = sessao.casosDeUso.estoque;
    const catalogo: DependenciasDoCatalogo = {
      listas: { produtos, saldos, categorias, colecoes },
      acoes: {
        produtos: {
          criar: (p) => repos.produtos.criar(p),
          atualizar: (id, p, anterior) => repos.produtos.atualizar(id, p, anterior),
          alternarAtivo: (id, ativoAtual) => repos.produtos.alternarAtivo(id, ativoAtual),
          excluir: (id) => repos.produtos.excluir(id),
          lerFoto: (id) => repos.produtos.lerFoto(id),
        },
        categorias: {
          criar: (nome) => repos.categorias.criar(nome),
          renomear: (id, nome) => repos.categorias.renomear(id, nome),
          excluir: (id) => repos.categorias.excluir(id),
        },
        colecoes: {
          criar: (nome) => repos.colecoes.criar(nome),
          renomear: (id, nome) => repos.colecoes.renomear(id, nome),
          excluir: (id) => repos.colecoes.excluir(id),
        },
      },
    };
    const estoque: DependenciasDoEstoque = {
      listas: { produtos, saldos, categorias, colecoes, depositos, origens },
      depositoSelecionado: sessao.selecoes.depositoSelecionado,
      acoes: {
        definir: casos.definir,
        ajustar: casos.ajustar,
        repor: casos.repor,
        transferir: casos.transferir,
        // Os depósitos da loja, excluídos inclusive: o histórico deles continua valendo.
        listarMovimentos: async (produtoId, limite) => {
          const daLoja = (await valorCarregado(depositos)).map((d) => d.id);
          return casos.listarMovimentos(produtoId, daLoja, limite);
        },
        definirDepositoPadrao: casos.definirDepositoPadrao,
        criarDeposito: (dados) => repos.depositos.criar(dados),
        atualizarDeposito: (id, dados) => repos.depositos.atualizar(id, dados),
        excluirDeposito: (id, opcoes) => repos.depositos.excluir(id, opcoes),
        vincularOrigem: (origemId, depositoId) => repos.origens.definirDeposito(origemId, depositoId),
      },
    };
    return { catalogo, estoque };
  }, [sessao]);
}
