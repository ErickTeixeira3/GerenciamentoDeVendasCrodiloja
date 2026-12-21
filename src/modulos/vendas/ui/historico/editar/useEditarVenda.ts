// O formulário de edição da venda v2 (F5-T04.b, F7-T04, F11-T04; §5.7, A8, A9, M12, M19, S-03, S-04, D-13/14/15/29/30):
// carrega as definições históricas da venda (`contextoPreco` / `Versoes`), mantém os preços dos itens ao trocar
// de origem (`S-03`) até o clique em "Reaplicar preços da nova origem", recalcula taxa e desconto ao trocar forma
// (`A9`) e envia `versaoEsperada` contra conflito otimista (`M2`). Enquanto o contexto ou a regra da origem escolhida
// carregam, ou se falharem, o Salvar fica travado e o erro aparece (F11-T04, AF-05).
import { useEffect, useMemo, useRef, useState } from 'react';

import type { ConfigDePagamentos } from '@modulos/pagamentos/publico/dominio';
import type { RegraDePreco } from '@modulos/precificacao/publico/dominio';
import type { Promocao } from '@modulos/promocoes/publico/dominio';
import { dataDoInstante } from '@plataforma/dominio/datas';
import { centavos, centavosDeReais, reaisDeCentavos, type Ajuste, type Centavos } from '@plataforma/dominio/dinheiro';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { confirmDialog } from '@plataforma/ui/confirmacao/confirmar';
import type { ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import { useAsyncAction } from '@plataforma/ui/hooks/useAsyncAction';
import {
  alterarPrecoEditavel,
  alterarQuantidadeEditavel,
  calcularEdicaoV2,
  itemEditavelDeGravado,
  itemEditavelNovo,
  reaplicarPrecosDaOrigem,
  type ItemEditavelV2,
  type ProdutoParaEdicaoV2,
} from '../../../dominio/edicao/edicaoV2';
import type { ReferenciaVersionadaV2 } from '../../../dominio/vendaV2';
import type { EditarVenda, FonteDeEdicaoV2 } from '../dependencias';
import {
  ajustesGravados,
  descontoInicialDoCampo,
  listaDe,
  previaDaTela,
  texto,
  vendaEditadaDaTela,
} from './edicaoDaTela';

export type { EditarVenda };

/** A origem como a lista de hoje a guarda: o nome pode faltar. */
export interface OrigemDaEdicao {
  readonly id: string;
  readonly nome?: string | undefined;
}

/** Os nomes de categoria e coleção do catálogo, para o item novo levá-los (F11-T04, AF-05). */
export interface NomesDoCatalogo {
  readonly categoria: (id: string) => string | undefined;
  readonly colecao: (id: string) => string | undefined;
}

const centavosDeVenda = (v: ObjetoDeTelaV1, campoC: string, campoR: string): Centavos =>
  centavos(v[campoC] !== undefined ? Math.round(Number(v[campoC]) || 0) : centavosDeReais(Number(v[campoR]) || 0));

function descontoManualInicial(venda: ObjetoDeTelaV1, legado: boolean, semContexto: boolean): Ajuste | null {
  if (legado || semContexto) {
    const c = centavosDeVenda(venda, 'descontoCentavos', 'desconto');
    return c > 0 ? { modo: 'valor', centavos: c } : null;
  }
  const manual = listaDe(venda['ajustes']).find((a) => a['tipo'] === 'MANUAL');
  return (manual?.['config'] as Ajuste | null) ?? null;
}

export function useEditarVenda(
  venda: ObjetoDeTelaV1,
  origens: readonly OrigemDaEdicao[],
  editar: EditarVenda,
  aoFechar: () => void,
  edicaoV2?: FonteDeEdicaoV2,
  veCusto = true,
  nomes?: NomesDoCatalogo,
) {
  const origemOriginalId = useMemo(() => texto(venda['origemId'] || venda['eventoId']), [venda]);
  const formaOriginalId = useMemo(() => texto(venda['formaPagamento']) || 'pix', [venda]);
  const legado = venda['legado'] === true;
  const versaoMotor = texto(venda['versaoMotor']) || 'checkout@1';
  const semContextoInicial = !venda['contextoPreco'] || legado;
  const [registradaEm] = useState(() => dataDoInstante(venda['registradaEm'] ?? venda['criadoEm']) ?? new Date());
  const descontoOriginalCentavos = centavosDeVenda(venda, 'descontoCentavos', 'desconto');
  const taxaOriginalCentavos = centavosDeVenda(venda, 'taxaCentavos', 'taxaPagamento');
  const comissaoOriginalCentavos = centavosDeVenda(venda, 'comissaoCentavos', 'comissao');

  // M12: o estado editável nasce da venda uma vez só.
  const [ajustesOriginais] = useState(() => ajustesGravados(venda));
  const [origemId, setOrigemId] = useState(() => origemOriginalId);
  const [forma, setForma] = useState(() => formaOriginalId);
  const [observacoes, setObservacoes] = useState(() => texto(venda['observacoes']));
  const [descontoManual, setDescontoManual] = useState<Ajuste | null>(() =>
    descontoManualInicial(venda, legado, semContextoInicial),
  );
  const [desconto, setDesconto] = useState(() => descontoInicialDoCampo(venda, descontoManual));
  const [descontoEditadoManualmente, setDescontoEditadoManualmente] = useState(false);
  const [descontosDesligados, setDescontosDesligados] = useState<readonly string[]>(() =>
    Array.isArray(venda['descontosDesligados'])
      ? (venda['descontosDesligados'] as unknown[]).filter((x): x is string => typeof x === 'string')
      : [],
  );
  const [itens, setItens] = useState<readonly ItemEditavelV2[]>(() =>
    listaDe(venda['itens']).map(itemEditavelDeGravado),
  );
  const [regraAtual, setRegraAtual] = useState<RegraDePreco | null>(null);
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
  const [erroDaOrigem, setErroDaOrigem] = useState<string | null>(null);
  const origemReqRef = useRef(0);

  useEffect(() => {
    if (!edicaoV2) return;
    let ativo = true;
    void edicaoV2.carregarContexto(venda).then(
      (ctx) => {
        if (!ativo) return;
        if (origemReqRef.current === 0) setRegraAtual(ctx.regra);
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
      calcularEdicaoV2({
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
        contexto: { regra: regraAtual, promocoes, pagamentos },
      }),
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
      regraAtual,
      promocoes,
      pagamentos,
    ],
  );

  // A prévia do estoque usa a conta da gravação: o `estoqueAplicado` gravado contra o das linhas editadas (VENEDI-09).
  const previa = useMemo(() => previaDaTela(venda, itens, depositoNovoId), [venda, itens, depositoNovoId]);
  const erro = erroDoContexto ?? erroDaOrigem;
  const bloqueado = carregandoContexto || origemPendente || erro !== null;

  const escolherOrigem = (novaOrigemId: string) => {
    setOrigemId(novaOrigemId);
    if (!edicaoV2) return;
    const req = ++origemReqRef.current;
    setOrigemPendente(true);
    setErroDaOrigem(null);
    void Promise.all([
      edicaoV2.carregarRegraVigente(novaOrigemId, registradaEm),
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
    const tabelaPorProduto = new Map<string, Centavos>(
      [...produtosHistoricos.entries()].map(([id, p]) => [id, p.precoTabelaCentavos]),
    );
    setItens((atuais) => reaplicarPrecosDaOrigem(atuais, regraAtual, tabelaPorProduto));
    toast.success(t('vendas.editar.reaplicarFeito'));
  };

  const adicionar = (produto: ObjetoDeTelaV1) => {
    const existente = itens.findIndex((i) => i.produtoId === produto.id);
    if (existente >= 0) {
      setItens((atuais) =>
        atuais.map((item, i) => (i === existente ? alterarQuantidadeEditavel(item, item.quantidade + 1) : item)),
      );
      return;
    }
    const inserir = (hist: ProdutoParaEdicaoV2) => {
      const novo = itemEditavelNovo(hist, regraAtual, {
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
      nome: texto(produto['nome']) || 'Produto',
      precoTabelaCentavos: centavosDeReais(Number(produto['preco']) || 0),
      categoriaId: texto(produto['categoriaId']) || null,
      colecaoId: texto(produto['colecaoId']) || null,
      ativo: produto['ativo'] !== false,
      tipo: 'simples',
      unidade: 'un',
      custoUnitarioCentavos: centavosDeReais(Number(produto['precoCusto']) || 0),
    };
    if (!edicaoV2) {
      inserir(fallback);
      return;
    }
    void edicaoV2.carregarProdutoVigente(produto.id, registradaEm).then((v) => {
      inserir(v ? { ...v, custoUnitarioCentavos: centavosDeReais(Number(produto['precoCusto']) || 0) } : fallback);
    });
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
    const editada = vendaEditadaDaTela({
      venda,
      calculo: calcular,
      itens,
      origemId,
      origemOriginalId,
      nomeDaOrigem: origem?.nome || texto(venda['origemNome']) || texto(venda['eventoNome']) || 'Origem',
      forma,
      observacoes,
      descontoOriginalCentavos,
      descontosDesligados,
      depositoNovoId,
      regraDaOrigem,
    });
    const r = await editar(venda.id, editada);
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
    veCusto,
    previa,
    erro,
    bloqueado,
    salvando,
    salvar: () => void executar(),
  };
}

export type EdicaoDaVenda = ReturnType<typeof useEditarVenda>;
