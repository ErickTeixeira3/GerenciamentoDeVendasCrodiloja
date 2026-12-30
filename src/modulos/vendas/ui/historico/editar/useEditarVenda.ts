// O formulário de edição da venda v2 (F5-T04.b, F7-T04, F11-T04; §5.7, A8, A9, M12, M19, S-03, S-04, D-13/14/15/29/30):
// carrega as definições históricas da venda (`contextoPreco` / `Versoes`), mantém os preços dos itens ao trocar
// de origem (`S-03`) até o clique em "Reaplicar preços da nova origem", recalcula taxa e desconto ao trocar forma
// (`A9`) e envia `versaoEsperada` contra conflito otimista (`M2`). Enquanto o contexto ou a regra da origem escolhida
// carregam, ou se falharem, o Salvar fica travado e o erro aparece (F11-T04, AF-05). Desde a F13-T06 (AF-25), abre a
// `VendaListada` (centavos), adiciona o produto da sessão (`ProdutoDaTela`) e salva a `EdicaoDaVendaV2`.
import { useEffect, useMemo, useRef, useState } from 'react';

import type { ProdutoDaTela } from '@modulos/catalogo/publico/ui/produtosDaTela';
import type { ConfigDePagamentos } from '@modulos/pagamentos/publico/dominio';
import type { RegraDePreco } from '@modulos/precificacao/publico/dominio';
import type { Promocao } from '@modulos/promocoes/publico/dominio';
import { centavos, centavosDeReais, reaisDeCentavos, type Ajuste, type Centavos } from '@plataforma/dominio/dinheiro';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { confirmDialog } from '@plataforma/ui/confirmacao/confirmar';
import { useAsyncAction } from '@plataforma/ui/hooks/useAsyncAction';
import {
  alterarPrecoEditavel,
  alterarQuantidadeEditavel,
  calcularEdicaoV2,
  itemEditavelDaVenda,
  itemEditavelNovo,
  reaplicarPrecosDaOrigem,
  type ItemEditavelV2,
  type ProdutoParaEdicaoV2,
} from '../../../dominio/edicao/edicaoV2';
import type { VendaListada } from '../../../dominio/historicoV2';
import type { ReferenciaVersionadaV2 } from '../../../dominio/vendaV2';
import type { EditarVenda, FonteDeEdicaoV2, RegistrosDoHistorico } from '../dependencias';
import {
  ajustesGravados,
  comissoesGravadas,
  descontoInicialDoCampo,
  edicaoDaTela,
  previaDaTela,
  texto,
} from './edicaoDaTela';

export type { EditarVenda };

/** A origem que a edição oferece: o id e o nome (a entidade `Origem` serve). */
export interface OrigemDaEdicao {
  readonly id: string;
  readonly nome?: string | undefined;
}

/** Os nomes de categoria e coleção do catálogo, para o item novo levá-los (F11-T04, AF-05). */
export interface NomesDoCatalogo {
  readonly categoria: (id: string) => string | undefined;
  readonly colecao: (id: string) => string | undefined;
}

/** Um valor gravado em centavos, inteiro. */
const gravado = (valor: number): Centavos => centavos(Math.round(Number(valor) || 0));

function descontoManualInicial(venda: VendaListada, legado: boolean, semContexto: boolean): Ajuste | null {
  if (legado || semContexto) {
    const c = gravado(venda.descontoCentavos);
    return c > 0 ? { modo: 'valor', centavos: c } : null;
  }
  return venda.ajustes.find((a) => a.tipo === 'MANUAL')?.config ?? null;
}

/** O custo de hoje do produto da sessão (D-29: quem não vê custo recebe o produto sem ele, e fica 0). */
const custoDoProduto = (produto: ProdutoDaTela): Centavos => gravado(produto.custoCentavos ?? 0);

export function useEditarVenda(
  venda: VendaListada,
  origens: readonly OrigemDaEdicao[],
  editar: EditarVenda,
  aoFechar: () => void,
  registros: RegistrosDoHistorico,
  edicaoV2?: FonteDeEdicaoV2,
  veCusto = true,
  nomes?: NomesDoCatalogo,
) {
  const origemOriginalId = venda.origemId;
  const formaOriginalId = useMemo(() => texto(venda.pagamentos[0]?.forma) || 'pix', [venda]);
  const legado = venda.legado;
  const versaoMotor = venda.versaoMotor || 'checkout@1';
  const semContextoInicial = !venda.contextoPreco || legado;
  const [registradaEm] = useState(() => venda.registradaEm);
  const descontoOriginalCentavos = gravado(venda.descontoCentavos);
  const taxaOriginalCentavos = gravado(venda.taxaCentavos);
  const comissaoOriginalCentavos = gravado(venda.comissaoCentavos);

  // M12: o estado editável nasce da venda uma vez só.
  const [ajustesOriginais] = useState(() => ajustesGravados(venda));
  const [comissoesOriginais] = useState(() => comissoesGravadas(venda));
  const [origemId, setOrigemId] = useState(() => origemOriginalId);
  const [forma, setForma] = useState(() => formaOriginalId);
  const [observacoes, setObservacoes] = useState(() => venda.observacoes);
  const [descontoManual, setDescontoManual] = useState<Ajuste | null>(() =>
    descontoManualInicial(venda, legado, semContextoInicial),
  );
  const [desconto, setDesconto] = useState(() => descontoInicialDoCampo(venda, descontoManual));
  const [descontoEditadoManualmente, setDescontoEditadoManualmente] = useState(false);
  const [descontosDesligados, setDescontosDesligados] = useState<readonly string[]>(() =>
    venda.descontosDesligados.filter((x): x is string => typeof x === 'string'),
  );
  const [itens, setItens] = useState<readonly ItemEditavelV2[]>(() => venda.itens.map(itemEditavelDaVenda));
  const [regraAtual, setRegraAtual] = useState<RegraDePreco | null>(null);
  // A regra que valeu na venda (`undefined` até o contexto carregar): voltar à origem original a repõe (AF-60).
  const [regraDaVenda, setRegraDaVenda] = useState<RegraDePreco | null | undefined>(undefined);
  const [regraDaOrigem, setRegraDaOrigem] = useState<ReferenciaVersionadaV2 | null>(null);
  const [promocoes, setPromocoes] = useState<readonly Promocao[]>([]);
  const [pagamentos, setPagamentos] = useState<ConfigDePagamentos>({});
  const [semContextoHistorico, setSemContextoHistorico] = useState(semContextoInicial);
  const [produtosHistoricos, setProdutosHistoricos] = useState<ReadonlyMap<string, ProdutoParaEdicaoV2>>(
    () => new Map(),
  );
  const [depositoNovoId, setDepositoNovoId] = useState<string | null | undefined>(undefined);
  const [carregandoContexto, setCarregandoContexto] = useState(Boolean(edicaoV2));
  const [erroDoContexto, setErroDoContexto] = useState<string | null>(null);
  const [origemPendente, setOrigemPendente] = useState(false);
  // Os produtos escolhidos cuja versão da data da venda ainda está sendo lida: salvar espera por eles (F14-T05).
  const [adicionando, setAdicionando] = useState(0);
  const [erroDaOrigem, setErroDaOrigem] = useState<string | null>(null);
  const origemReqRef = useRef(0);

  useEffect(() => {
    if (!edicaoV2) return;
    let ativo = true;
    void edicaoV2.carregarContexto(venda).then(
      (ctx) => {
        if (!ativo) return;
        if (origemReqRef.current === 0) setRegraAtual(ctx.regra);
        setRegraDaVenda(ctx.regra);
        setPromocoes(ctx.promocoes);
        setPagamentos(ctx.pagamentos);
        setProdutosHistoricos(ctx.produtosPorId);
        setSemContextoHistorico(ctx.semContextoHistorico);
        setCarregandoContexto(false);
      },
      (erro: unknown) => {
        if (!ativo) return;
        setErroDoContexto(t('vendas.editar.erroDoContexto', { mensagem: mensagemDoErro(erro) }));
        setCarregandoContexto(false);
      },
    );
    return () => {
      ativo = false;
    };
  }, [edicaoV2, venda]);

  const calcular = useMemo(
    () =>
      calcularEdicaoV2(
        {
          legado,
          versaoMotor,
          semContextoHistorico,
          origemId,
          origemOriginalId,
          formaId: forma,
          formaOriginalId,
          itens,
          descontoManual,
          descontoOriginalCentavos,
          taxaOriginalCentavos,
          comissaoOriginalCentavos,
          descontosDesligados,
          descontoEditadoManualmente,
          ajustesOriginais,
          comissoesOriginais,
          contexto: { regra: regraAtual, promocoes, pagamentos },
        },
        registros,
      ),
    [
      legado,
      versaoMotor,
      semContextoHistorico,
      origemId,
      origemOriginalId,
      forma,
      formaOriginalId,
      itens,
      descontoManual,
      descontoOriginalCentavos,
      taxaOriginalCentavos,
      comissaoOriginalCentavos,
      descontosDesligados,
      descontoEditadoManualmente,
      ajustesOriginais,
      comissoesOriginais,
      regraAtual,
      promocoes,
      pagamentos,
      registros,
    ],
  );

  // A prévia do estoque usa a conta da gravação: o `estoqueAplicado` gravado contra o das linhas editadas (VENEDI-09).
  const previa = useMemo(
    () =>
      previaDaTela(venda, itens, depositoNovoId, {
        tipos: registros.tiposDeProduto,
        politicas: registros.politicasDeLote,
      }),
    [venda, itens, depositoNovoId, registros],
  );
  const erro = erroDoContexto ?? erroDaOrigem;
  const bloqueado = carregandoContexto || origemPendente || adicionando > 0 || erro !== null;

  const escolherOrigem = (novaOrigemId: string) => {
    setOrigemId(novaOrigemId);
    if (!edicaoV2) return;
    const req = ++origemReqRef.current;
    setErroDaOrigem(null);
    if (novaOrigemId === origemOriginalId && regraDaVenda !== undefined) {
      setRegraAtual(regraDaVenda);
      setRegraDaOrigem(null);
      setDepositoNovoId(undefined);
      setOrigemPendente(false);
      return;
    }
    setOrigemPendente(true);
    void Promise.all([
      edicaoV2.carregarRegraVigente(novaOrigemId, registradaEm, legado),
      edicaoV2.lerDepositoDaOrigem(novaOrigemId),
    ]).then(
      ([vigente, dep]) => {
        if (origemReqRef.current !== req) return;
        setRegraAtual(vigente?.regra ?? null);
        setRegraDaOrigem(vigente && vigente.versao !== null ? { id: vigente.regra.id, versao: vigente.versao } : null);
        setDepositoNovoId(novaOrigemId !== origemOriginalId ? dep : undefined);
        setOrigemPendente(false);
      },
      (falhou: unknown) => {
        if (origemReqRef.current !== req) return;
        setErroDaOrigem(t('vendas.editar.erroDaOrigem', { mensagem: mensagemDoErro(falhou) }));
        setOrigemPendente(false);
      },
    );
  };

  const reaplicarPrecos = () => {
    // A regra da origem nova ainda está sendo lida: reaplicar agora usaria a da origem anterior.
    if (origemPendente) return;
    const tabelaPorProduto = new Map<string, Centavos>(
      [...produtosHistoricos.entries()].map(([id, p]) => [id, p.precoTabelaCentavos]),
    );
    setItens((atuais) => reaplicarPrecosDaOrigem(atuais, regraAtual, registros.elosDePreco, tabelaPorProduto));
    toast.success(t('vendas.editar.reaplicarFeito'));
  };

  const adicionar = (produto: ProdutoDaTela) => {
    const existente = itens.findIndex((i) => i.produtoId === produto.id);
    if (existente >= 0) {
      setItens((atuais) =>
        atuais.map((item, i) => (i === existente ? alterarQuantidadeEditavel(item, item.quantidade + 1) : item)),
      );
      return;
    }
    const inserir = (hist: ProdutoParaEdicaoV2) => {
      const novo = itemEditavelNovo(hist, regraAtual, registros.elosDePreco, {
        categoriaNome: hist.categoriaId ? (nomes?.categoria(hist.categoriaId) ?? null) : null,
        colecaoNome: hist.colecaoId ? (nomes?.colecao(hist.colecaoId) ?? null) : null,
      });
      setItens((atuais) => {
        const idx = atuais.findIndex((i) => i.produtoId === hist.produtoId);
        if (idx >= 0)
          return atuais.map((item, i) => (i === idx ? alterarQuantidadeEditavel(item, item.quantidade + 1) : item));
        return [...atuais, novo];
      });
    };
    const fallback: ProdutoParaEdicaoV2 = {
      produtoId: produto.id,
      versao: 1,
      nome: produto.nome || 'Produto',
      precoTabelaCentavos: produto.precoCentavos,
      categoriaId: produto.categoriaId || null,
      colecaoId: produto.colecaoId || null,
      ativo: produto.ativo,
      tipo: 'simples',
      unidade: 'un',
      custoUnitarioCentavos: custoDoProduto(produto),
    };
    if (!edicaoV2) {
      inserir(fallback);
      return;
    }
    // Sem rede e fora do cache, a versão não pode ser lida: o produto não entra, e o motivo aparece (F14-T05, AF-51).
    setAdicionando((n) => n + 1);
    void edicaoV2
      .carregarProdutoVigente(produto.id, registradaEm)
      .then(
        // O custo é o da data da venda, que vem com a versão (D-29, AF-60).
        (v) => inserir(v ?? fallback),
        (falhou: unknown) => toast.error(t('vendas.editar.erroDoProduto', { mensagem: mensagemDoErro(falhou) })),
      )
      .finally(() => setAdicionando((n) => n - 1));
  };

  const { executar, executando: salvando } = useAsyncAction(async () => {
    if (bloqueado) return;
    if (itens.length === 0) {
      toast.error(t('vendas.editar.semItens'));
      return;
    }
    if (!origemId) {
      toast.error(t('vendas.editar.semOrigem'));
      return;
    }
    if (calcular.totalCentavos === 0) {
      const confirmado = await confirmDialog({
        title: t('vendas.editar.zeradaTitulo'),
        message: t('vendas.editar.zeradaMensagem'),
        confirmText: t('vendas.editar.zeradaConfirmar'),
        cancelText: t('vendas.editar.cancelar'),
      });
      if (!confirmado) return;
    }
    const origem = origens.find((o) => o.id === origemId);
    const edicao = edicaoDaTela({
      venda,
      calculo: calcular,
      origemId,
      origemOriginalId,
      nomeDaOrigem: origem?.nome || venda.origemNome || 'Origem',
      forma,
      observacoes,
      descontosDesligados,
      depositoNovoId,
      regraDaOrigem,
    });
    const r = await editar(venda.id, edicao);
    if (!r.ok) {
      console.error('Erro ao atualizar venda:', r.erro);
      toast.error(t('vendas.editar.erro', { mensagem: mensagemDoErro(r.erro) }));
      return;
    }
    toast.success(t('vendas.editar.salva'));
    aoFechar();
  });

  const naPosicao = (posicao: number, mudar: (item: ItemEditavelV2) => ItemEditavelV2) =>
    setItens((atuais) => atuais.map((item, i) => (i === posicao ? mudar(item) : item)));

  return {
    origemId,
    origemTrocada: origemId !== origemOriginalId,
    /** A regra da origem escolhida ainda está sendo lida (o botão de reaplicar espera). */
    origemPendente,
    escolherOrigem,
    reaplicarPrecos,
    forma,
    escolherForma: setForma,
    observacoes,
    escreverObservacoes: setObservacoes,
    desconto,
    digitarDesconto: (valor: string) => {
      const n = Math.max(0, Number(valor) || 0);
      let emCentavos = centavosDeReais(n);
      if (calcular.subtotalCentavos > 0 && emCentavos > calcular.subtotalCentavos) {
        toast.warning(t('vendas.editar.descontoAcimaDoSubtotal'));
        emCentavos = calcular.subtotalCentavos;
      }
      setDesconto(reaisDeCentavos(emCentavos));
      setDescontoEditadoManualmente(true);
      setDescontoManual(emCentavos > 0 ? { modo: 'valor', centavos: emCentavos } : null);
    },
    zerarDesconto: () => {
      setDesconto(0);
      setDescontoEditadoManualmente(true);
      setDescontoManual(null);
    },
    descontosDesligados,
    alternarDescontoDesligado: (chave: string) =>
      setDescontosDesligados((atuais) =>
        atuais.includes(chave) ? atuais.filter((c) => c !== chave) : [...atuais, chave],
      ),
    itens,
    alterarQuantidade: (posicao: number, quantidade: number) =>
      naPosicao(posicao, (item) => alterarQuantidadeEditavel(item, quantidade)),
    alterarPreco: (posicao: number, valor: string) => {
      const preco: Centavos = centavosDeReais(Math.max(0, Number(valor) || 0));
      naPosicao(posicao, (item) => alterarPrecoEditavel(item, preco));
    },
    remover: (posicao: number) => setItens((atuais) => atuais.filter((_, i) => i !== posicao)),
    adicionar,
    totais: calcular,
    /** As formas registradas, um botão por forma (o registro montado, F14-T02.b). */
    formas: registros.formasDePagamento,
    veCusto,
    previa,
    erro,
    bloqueado,
    salvando,
    salvar: () => void executar(),
  };
}

export type EdicaoDaVenda = ReturnType<typeof useEditarVenda>;
