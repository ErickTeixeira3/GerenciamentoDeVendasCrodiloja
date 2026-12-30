// Repositório v2 das vendas (F6-T02.e; D-13, D-20, D-29, D-43, D-55, D-68, D-74, D-75, D-84; A6, M1, M2):
// - Leitura do histórico pela consulta paginada (`consultaVendasV2.ts`, F9-T02), que junta `VendasCustos` e os custos
//   dos produtos (do catálogo) só quando `veCusto` é verdadeiro (D-29: quem não vê custo recebe o custo 0).
// - Escrita pelos casos de uso v2 (`vendasV2.ts`): `registrar` num lote sem leitura de rede (monta `contextoPreco`,
//   `produtoVersao` e referências só do cache), `editar` e `cancelar` em transação preservando campos imutáveis.
//   Desde a F13-T05 (AF-27), `registrar` usa o id da venda do rascunho; se a venda com esse id já está no cache do
//   aparelho (gravada antes de o carrinho ser limpo), nada é gravado de novo, e a resposta diz `jaRegistrada`.
// - Desde a F13-T06 (AF-25), `registrar` recebe só a venda do PDV (`vendaDoPdvV2`) e `editar` só a edição v2
//   (`EdicaoDaVendaV2`): os ramos do formato da tela de hoje e a escuta da lista inteira de vendas saíram.
// - Desde a F14-T07.a (D-104, AF-53), o que a venda lê dos outros módulos (produtos, categorias, coleções e custos do
//   catálogo, a versão da regra de preço, as promoções ativas, a versão das formas de pagamento e o nome do depósito)
//   vem pelas portas de `aplicacao/outrosModulos.ts`, que a infra de cada dono implementa e o `app/` liga: esta infra
//   não lê mais os campos gravados das coleções deles.
import { diaNoFuso } from '@plataforma/dominio/datas';
import { centavos } from '@plataforma/dominio/dinheiro';
import { erroApp, falha, sucesso, type Result } from '@plataforma/dominio/erros';
import { criarEntidadesV2 } from '@plataforma/infra/repositorioBaseV2';
import type { ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';
import { VENDAS } from '../colecoes';
import { criarFonteDeHistoricoPaginadoV2 } from './consultaVendasV2';
import {
  cancelarVendaV2,
  editarVendaV2,
  registrarVendaV2,
  type DependenciasDeVendasV2,
  type EdicaoDaVendaV2,
  type ProdutosDaVendaV2,
  type VendaRegistradaNoAparelho,
  type VendasV2,
} from '../aplicacao/vendasV2';
import type { OutrosModulosParaAVenda } from '../aplicacao/outrosModulos';
import type { VendaDoPdvV2 } from '../dominio/checkout/vendaDoPdvV2';
import { CANAL_PDV, type VendaV2 } from '../dominio/vendaV2';
import { idDaTela, primeiroTexto } from './documentoGravado';
import { edicaoV2ParaVendaV2 } from './edicaoParaVendaV2';
import { camposAlteradosDaVendaV2, vendaDeDocumentoV2, vendaParaDocumentoV2 } from './mapperV2';
import { custoDoItemV2 } from './vendaDoHistorico';
import { conteudoDoPdvV2, type ReferenciasDoCatalogo } from './vendaV2DoPdv';

/** O `paraAVenda` do catálogo, da precificação, das promoções, dos pagamentos e do estoque (D-104), mais o resto. */
export interface OpcoesDeVendasV2
  extends
    OutrosModulosParaAVenda,
    Pick<
      DependenciasDeVendasV2,
      'contribuidores' | 'assinantes' | 'aoFalharAssinante' | 'tipos' | 'politicas' | 'status'
    > {
  /** Nome ou e-mail de quem vende (gravado em `vendedorNome`). */
  readonly autorNome: () => string;
  /** Fuso horário da loja (ex.: `America/Sao_Paulo`), para gravar `dia` na auditoria. */
  readonly fusoHorario: string;
  /** D-29: só quem vê custo lê `VendasCustos` e os custos dos produtos; quem não vê recebe o custo 0. */
  readonly veCusto?: boolean;
}

const SEM_DEPOSITO = 'estoque.semDeposito';

export function criarRepositoriosDeVendasV2(ctx: ContextoDoRepositorioV2, opcoes: OpcoesDeVendasV2) {
  const entidades = criarEntidadesV2(VENDAS, ctx, { entidade: 'Venda', versionada: false, lojaId: ctx.lojaId });
  const veCusto = opcoes.veCusto ?? true;

  const vendasV2: VendasV2 = {
    novoId: () => ctx.geradorDeId.novoId(),
    criar: (escritas, id, venda, autoria) => entidades.criar(escritas, vendaParaDocumentoV2(venda), autoria, id),
    async ler(t, id) {
      const dados = await t.ler(entidades.alvo(id));
      if (!dados) return null;
      return { versao: Number(dados['versao']) || 1, venda: vendaDeDocumentoV2(dados), dados };
    },
    editar(escritas, id, lida, nova, autoria) {
      const docNovo = vendaParaDocumentoV2(nova, {
        cancelamentoNoServidor: nova.status === 'cancelada' && lida.venda.status === 'ativa',
      });
      return entidades.editar(escritas, id, lida.dados, camposAlteradosDaVendaV2(lida.dados, docNovo), autoria);
    },
  };

  const deps: DependenciasDeVendasV2 = {
    unidadeDeTrabalho: ctx.unidadeDeTrabalho,
    relogio: ctx.relogio,
    uid: ctx.uid,
    diaDe: (em) => diaNoFuso(em, opcoes.fusoHorario),
    vendas: vendasV2,
    estoques: opcoes.estoque.estoques,
    contadorDeUso: ctx.contadorDeUso,
    contribuidores: opcoes.contribuidores,
    assinantes: opcoes.assinantes,
    aoFalharAssinante: opcoes.aoFalharAssinante,
    tipos: opcoes.tipos,
    politicas: opcoes.politicas,
    status: opcoes.status,
  };

  /** Os produtos das linhas que estão no cache do aparelho (sem rede), pelo catálogo. */
  const produtosDasLinhas = (produtoIds: readonly string[]) =>
    opcoes.catalogo.produtosDasLinhas([...new Set(produtoIds.map(idDaTela).filter((x): x is string => Boolean(x)))]);

  /** As referências do catálogo para a venda: os nomes das categorias e das coleções e os produtos das linhas. */
  async function carregarReferencias(produtoIds: readonly string[]): Promise<{
    referencias: ReferenciasDoCatalogo;
    produtosParaBaixa: ProdutosDaVendaV2;
  }> {
    const [categorias, colecoes, produtos] = await Promise.all([
      opcoes.catalogo.nomesDasCategorias(),
      opcoes.catalogo.nomesDasColecoes(),
      produtosDasLinhas(produtoIds),
    ]);
    return {
      referencias: { categorias, colecoes, produto: (id) => produtos.get(id) ?? null },
      produtosParaBaixa: produtos,
    };
  }

  /** Grava a venda do PDV (`vendaDoPdvV2`): os valores do motor, com as referências e as versões lidas do cache. */
  async function registrar(doc: VendaDoPdvV2, vendaId?: string): Promise<Result<VendaRegistradaNoAparelho>> {
    if (vendaId && (await ctx.leitor.lerDoCache(entidades.alvo(vendaId)))) {
      return sucesso({ id: vendaId, noServidor: Promise.resolve(sucesso(undefined)), jaRegistrada: true });
    }
    const depositoId = idDaTela(doc.depositoId) ?? (await opcoes.estoque.depositoPadrao());
    if (!depositoId) return falha(erroApp(SEM_DEPOSITO));
    const origemId = idDaTela(doc.origemId) ?? '';
    const regraId = idDaTela(doc.regraPrecoId);

    const [{ referencias, produtosParaBaixa }, nomeDoDeposito, regraVersao, pagamentosVersao, promocoes] =
      await Promise.all([
        carregarReferencias(doc.itens.map((i) => i.produtoId)),
        opcoes.estoque.nomeDoDeposito(depositoId),
        regraId ? opcoes.precificacao.versaoDaRegra(regraId) : Promise.resolve(null),
        opcoes.pagamentos.versaoDasFormas(),
        opcoes.promocoes.promocoesAtivas(),
      ]);

    const conteudo = conteudoDoPdvV2(doc, referencias);
    const desligados = doc.descontosDesligados.filter((x): x is string => typeof x === 'string');
    const vendedorNome = (opcoes.autorNome() || primeiroTexto(doc.criadoPor)).slice(0, 200);
    const depositoNome = primeiroTexto(doc.depositoNome, nomeDoDeposito).slice(0, 200);
    const venda: VendaV2 = {
      codigo: ctx.geradorDeId.novoId().slice(0, 8),
      status: 'ativa',
      registradaEm: ctx.relogio.agora(),
      vendedorUid: ctx.uid(),
      vendedorNome,
      appVersao: ctx.appVersao,
      versaoMotor: 'checkout@2',
      canal: CANAL_PDV,
      origemId,
      origemNome: primeiroTexto(doc.origemNome).slice(0, 200),
      edicaoId: null,
      depositoId,
      depositoNome,
      caixaId: null,
      contextoPreco: {
        regra: regraId && regraVersao ? { id: regraId, versao: regraVersao } : null,
        promocoes: [...promocoes],
        pagamentos: pagamentosVersao ? { versao: pagamentosVersao } : null,
      },
      descontosDesligados: desligados,
      clienteId: null,
      documentoFiscal: null,
      ...conteudo,
      cancelamento: null,
      legado: false,
    };
    return registrarVendaV2(deps, venda, produtosParaBaixa, vendaId);
  }

  /** Grava a edição v2 da tela (`EdicaoDaVendaV2`): o cálculo do domínio de edição, no depósito pedido. */
  async function editar(vendaId: string, edicao: EdicaoDaVendaV2): Promise<Result<void>> {
    const produtosParaBaixa = await produtosDasLinhas(edicao.calculo.itens.map((i) => i.produtoId));
    const depositoPedido =
      idDaTela(edicao.depositoId) ?? (edicao.origemAlterada ? await opcoes.estoque.depositoPadrao() : null);
    const nomeDoDeposito = depositoPedido ? await opcoes.estoque.nomeDoDeposito(depositoPedido) : null;

    return editarVendaV2(
      deps,
      vendaId,
      (atual) => ({
        ok: true,
        valor: edicaoV2ParaVendaV2(atual, edicao, {
          origemId: idDaTela(edicao.origemId) ?? atual.origemId,
          origemNome: (primeiroTexto(edicao.origemNome) || atual.origemNome).slice(0, 200),
          depositoId: depositoPedido ?? atual.depositoId,
          depositoNome: (primeiroTexto(nomeDoDeposito) || atual.depositoNome).slice(0, 200),
        }),
      }),
      { produtos: produtosParaBaixa, versaoEsperada: edicao.versaoEsperada },
    );
  }

  const consultaPaginada = criarFonteDeHistoricoPaginadoV2({
    leitor: ctx.leitor,
    custosDosProdutos: () => opcoes.catalogo.custosDosProdutos(),
    veCusto,
  });

  // `existe`: a venda está no banco? Lida depois de os envios do aparelho terminarem (F11-T03, AF-03). Sem rede e fora
  // do cache, a leitura falha, e a conferência tenta de novo, em vez de recusar a venda (F14-T05, AF-51).
  const existe = async (id: string) => (await ctx.leitor.lerDocumento(entidades.alvo(id))) !== null;
  /** O custo do produto na data da venda, pela conta do histórico (F15-T05.b, AF-60; D-29); 0 para quem não vê custo. */
  const custoDoProdutoEm = async (produtoId: string, em: Date) => {
    const custos = await opcoes.catalogo.custosDosProdutos();
    return centavos(custoDoItemV2({ produtoId, varianteId: produtoId }, null, custos.get(produtoId), em));
  };
  const cancelar = (vendaId: string, motivo = '') => cancelarVendaV2(deps, vendaId, motivo);
  return { vendas: { existe, custoDoProdutoEm }, consultaPaginada, casosDeUso: { registrar, editar, cancelar } };
}
