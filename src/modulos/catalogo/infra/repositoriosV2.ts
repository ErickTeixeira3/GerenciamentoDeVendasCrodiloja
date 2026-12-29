// Repositório v2 do catálogo (F6-T02.c, F13-T01; D-21, D-29, D-51, D-74, D-75, D-84): `Categorias` e `Colecoes`,
// `Produtos` (versionada, com a variante única do produto simples, preço em centavos, sem custo e sem estoque),
// `ProdutosCustos` (o histórico só acrescenta) e `FotosProdutos` (a miniatura fica no produto). A sessão recebe os
// produtos como entidades, com o custo juntado; o estoque é uma coleção da sessão do próprio módulo de estoque, que
// está acima (D-73; a infra não importa outro módulo, D-72), e as telas o juntam (`ui/produtos/produtoDaTela.ts`).
// O formulário grava `DadosDoProduto`, com o dinheiro em centavos (F13-T02). Desde a F14-T06 (AF-32, D-101), a sessão
// recebe só os produtos disponíveis na loja dela (`disponivelEm`, `null` = todas as lojas). Desde a F14-T07.b (AF-33),
// as regras de criar, editar, ocultar, excluir e restaurar o produto são os casos de uso de `aplicacao/produtos.ts`: aqui
// só se ligam as portas e se lê.
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { ouvirComEstado, type DocumentoLido, type EstadoDaLeitura } from '@plataforma/infra/leitura';
import { criarRepositorioDeTelaV2, type ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';
import {
  alternarAtivoDoProduto,
  criarProduto,
  editarProduto,
  excluirProduto,
  restaurarProduto,
  textoOu,
  type DependenciasDosProdutos,
} from '../aplicacao/produtos';
import { CATEGORIAS, COLECOES, CUSTOS_DOS_PRODUTOS, FOTOS_DOS_PRODUTOS, PRODUTOS } from '../colecoes';
import { disponivelNaLoja, lojasDoProduto } from '../dominio/disponibilidade';
import type { DadosDoProduto, Produto } from '../dominio/entidades';
import { criarRepositorioDeClassificacaoV2 } from './classificacaoV2';
import { medirFotoV2, miniaturaDaFoto } from './fotoV2';
import { criarCatalogoParaAVenda } from './paraAVenda';
import { produtoDeV2, produtoVigenteDeV2, type OpcoesDoCatalogoV2 } from './produtoV2';

export * from './produtoV2';

function criarRepositorioDeProdutosV2(ctx: ContextoDoRepositorioV2, opcoes: OpcoesDoCatalogoV2) {
  const base = criarRepositorioDeTelaV2(PRODUTOS, ctx, { entidade: 'Produto', versionada: true, daLoja: false });
  const custosRepo = criarRepositorioDeTelaV2(CUSTOS_DOS_PRODUTOS, ctx, {
    entidade: 'ProdutoCusto',
    versionada: false,
    daLoja: false,
  });
  const custos = custosRepo.entidades;
  const fotos = criarRepositorioDeTelaV2(FOTOS_DOS_PRODUTOS, ctx, {
    entidade: 'FotoProduto',
    versionada: false,
    daLoja: false,
  }).entidades;
  const veCusto = opcoes.veCusto ?? true;
  const deps: DependenciasDosProdutos = {
    unidadeDeTrabalho: ctx.unidadeDeTrabalho,
    relogio: ctx.relogio,
    geradorDeId: ctx.geradorDeId,
    contadorDeUso: ctx.contadorDeUso,
    limites: ctx.limites,
    produtos: base.entidades,
    custos,
    fotos,
    foto: { medir: medirFotoV2, miniatura: miniaturaDaFoto },
    estoque: opcoes.estoque,
    veCusto,
  };

  /**
   * Os produtos da loja (`disponivelEm`, F14-T06), excluídos inclusive, com o custo de `ProdutosCustos` juntado (D-29: só
   * para quem vê custo). Um listener por coleção (§4.4): só fica pronto quando as duas chegaram, e a falha de qualquer
   * uma é a da lista.
   */
  function ouvir(aoMudar: (estado: EstadoDaLeitura<Produto[]>) => void): () => void {
    return ouvirComEstado<Produto[]>((pronto, falhou) => {
      let produtos: readonly DocumentoLido[] | null = null;
      let custosLidos: ReadonlyMap<string, Dados> | null = veCusto ? null : new Map();
      const emitir = () => {
        if (produtos === null || custosLidos === null) return;
        const mapa = custosLidos;
        pronto(
          produtos
            .filter((d) => disponivelNaLoja(lojasDoProduto(d.dados['disponivelEm']), ctx.lojaId))
            .map((d) => produtoDeV2(d.id, d.dados, mapa.get(d.id) ?? null)),
        );
      };
      const parar = [
        base.ouvirDocumentos((docs) => {
          produtos = docs;
          emitir();
        }, falhou),
      ];
      if (veCusto) {
        parar.push(
          custosRepo.ouvirDocumentos((docs) => {
            custosLidos = new Map(docs.map((d) => [d.id, d.dados]));
            emitir();
          }, falhou),
        );
      }
      return () => parar.forEach((p) => p());
    }, aoMudar);
  }

  return {
    ouvir,
    criar: (p: DadosDoProduto) => criarProduto(deps, p),
    atualizar: (id: string, p: DadosDoProduto, anterior: Pick<Produto, 'versao' | 'fotoUrl'> | null = null) =>
      editarProduto(deps, id, p, anterior),
    alternarAtivo: (id: string, ativoAtual: unknown) => alternarAtivoDoProduto(deps, id, ativoAtual),
    excluir: (id: string) => excluirProduto(deps, id),
    restaurar: (id: string) => restaurarProduto(deps, id),
    /**
     * A foto inteira, lida sob demanda (D-21): o data URL, ou `null` sem foto. A leitura que falha rejeita com o motivo
     * (F14-T05, AF-51); antes, virava "sem foto".
     */
    lerFoto(id: string): Promise<string | null> {
      return new Promise((resolver, rejeitar) => {
        let parar: (() => void) | null = null;
        let lida = false;
        const terminar = (fim: () => void) => {
          if (lida) return;
          lida = true;
          fim();
          queueMicrotask(() => parar?.());
        };
        parar = ctx.leitor.ouvirDocumento(
          fotos.alvo(id),
          (dados) =>
            terminar(() =>
              resolver(dados && dados['excluido'] !== true ? textoOu(dados['dataUrl'], '') || null : null),
            ),
          (erro) => terminar(() => rejeitar(erro)),
        );
      });
    },
    lerVigenteEm: async (id: string, em: Date) => {
      const dados = await ctx.leitor.lerVersaoVigente({ colecao: PRODUTOS, id }, em);
      return dados ? produtoVigenteDeV2(id, dados) : null;
    },
  };
}

export function criarRepositoriosDoCatalogoV2(ctx: ContextoDoRepositorioV2, opcoes: OpcoesDoCatalogoV2) {
  return {
    categorias: criarRepositorioDeClassificacaoV2(CATEGORIAS, 'Categoria', 'Categoria', ctx),
    colecoes: criarRepositorioDeClassificacaoV2(COLECOES, 'Colecao', 'Coleção', ctx),
    produtos: criarRepositorioDeProdutosV2(ctx, opcoes),
    /** O que a venda lê do catálogo (F14-T07.a, D-104), ligado pelo `app/`. */
    paraAVenda: criarCatalogoParaAVenda(ctx.leitor, opcoes.veCusto ?? true),
  };
}
