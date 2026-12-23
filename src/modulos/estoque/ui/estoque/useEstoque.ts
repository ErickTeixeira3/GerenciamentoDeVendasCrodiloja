// O estado e as contas da aba Estoque (F5-T05.c; antes `ProdutosManager.jsx` 134-172, 368-395 e 586-597; EST-*): o
// depósito escolhido (da sessão), o estoque de cada produto nele (com o A2, pelo domínio), os indicadores, os filtros
// (o pipeline único do catálogo, mais situação e nível) e o ajuste direto. M16: a edição de um produto vale só no
// depósito em que começou; trocar de depósito a cancela.
import { useMemo, useState } from 'react';

import { useEstadoDaAba } from '@plataforma/ui/layout/abas';

import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import type { ListaDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import { classificacoesEmOrdem, useFiltrosProdutos, type ProdutoDaTela } from '@modulos/catalogo/publico/ui/telas';
import {
  filtrarEstoqueV1,
  type ClassificacaoDoCatalogo,
  type ClassificacoesValidas,
  type FiltroDeProdutosV1,
} from '@modulos/catalogo/publico/dominio';
import {
  consultarEstoqueV1,
  depositoPadraoV1,
  temEntradaNoDeposito,
  TODOS_OS_DEPOSITOS,
  valorEmEstoqueV1,
  type EstoqueDoProdutoV1,
} from '../../dominio/estoqueV1';
import type { AcoesDoEstoque } from '../dependencias';

export interface DepositoDaTela {
  readonly id: string;
  readonly nome: string;
  readonly padrao: boolean;
  readonly descricao: string;
}

export const depositosDaTela = (lista: ListaDeTelaV1): DepositoDaTela[] =>
  lista.map((d) => ({
    id: d.id,
    nome: typeof d['nome'] === 'string' ? d['nome'] : '',
    padrao: d['padrao'] === true,
    descricao: typeof d['descricao'] === 'string' ? d['descricao'] : '',
  }));

/** O saldo do produto da tela (a soma e os depósitos com entrada), como o domínio do estoque o lê. */
export const estoqueDoProduto = (p: ProdutoDaTela): EstoqueDoProdutoV1 => ({
  legado: p.estoque,
  porDeposito: p.estoquePorDeposito,
});

/** O estoque do produto no depósito (ou a soma, em "todos"), como hoje (A2 mantido). */
export const estoqueNoDeposito = (p: ProdutoDaTela, depositoId: string, padraoId: string | null) =>
  consultarEstoqueV1(estoqueDoProduto(p), depositoId || null, padraoId);

interface Entrada {
  /** Já em ordem e com o saldo (`useProdutosDaTela`). */
  readonly produtos: readonly ProdutoDaTela[];
  readonly categorias: readonly ClassificacaoDoCatalogo[];
  readonly colecoes: readonly ClassificacaoDoCatalogo[];
  readonly depositos: ListaDeTelaV1;
  readonly depositoId: string;
  readonly acoes: AcoesDoEstoque;
}

export function useEstoque({
  produtos,
  categorias: cats,
  colecoes: cols,
  depositos: deps,
  depositoId,
  acoes,
}: Entrada) {
  const categorias = useMemo(() => classificacoesEmOrdem(cats), [cats]);
  const colecoes = useMemo(() => classificacoesEmOrdem(cols), [cols]);
  const depositos = useMemo(() => depositosDaTela(deps), [deps]);
  const padraoId = useMemo(() => depositoPadraoV1(depositos)?.id ?? null, [depositos]);
  const deposito = depositoId === TODOS_OS_DEPOSITOS ? null : (depositos.find((d) => d.id === depositoId) ?? null);
  const estoqueDe = useMemo(
    () => (p: ProdutoDaTela) => estoqueNoDeposito(p, depositoId, padraoId),
    [depositoId, padraoId],
  );

  const [marcados, setMarcados] = useEstadoDaAba<string[]>('marcados', []);
  const filtrar = useMemo(
    () => (ps: readonly ProdutoDaTela[], f: FiltroDeProdutosV1, validos?: ClassificacoesValidas) =>
      filtrarEstoqueV1(ps, { ...f, marcados }, estoqueDe, validos),
    [marcados, estoqueDe],
  );
  const filtros = useFiltrosProdutos({
    produtos,
    categorias,
    colecoes,
    filtrar,
    extra: { ativo: marcados.length > 0, limpar: () => setMarcados([]) },
    chave: 'filtros',
  });
  const alternarMarcado = (id: string) =>
    id === 'all'
      ? setMarcados([])
      : setMarcados((atuais) => (atuais.includes(id) ? atuais.filter((f) => f !== id) : [...atuais, id]));

  const indicadores = useMemo(() => {
    const ativos = produtos.filter((p) => p.ativo);
    const niveis = ativos.map(estoqueDe);
    const valor = valorEmEstoqueV1(
      produtos.map((p) => ({
        ativo: p.ativo,
        precoCentavos: p.precoCentavos,
        estoque: estoqueDoProduto(p),
      })),
      depositoId,
      padraoId,
    );
    return {
      unidades: niveis.reduce((soma, n) => soma + n, 0),
      valorEmCentavos: valor,
      negativos: niveis.filter((n) => n < 0).length,
      zerados: niveis.filter((n) => n === 0).length,
      comEstoque: niveis.filter((n) => n > 0).length,
      ativos: ativos.length,
      inativos: produtos.length - ativos.length,
    };
  }, [produtos, estoqueDe, depositoId, padraoId]);

  // O ajuste direto ("Definir X"): o produto, o valor digitado e o depósito em que começou (M16).
  const [edicao, setEdicao] = useState<{ id: string; valor: string; deposito: string } | null>(null);
  const editando = edicao && edicao.deposito === depositoId ? edicao : null;

  const salvarDireto = async (p: ProdutoDaTela, valor: string) => {
    if (depositoId === TODOS_OS_DEPOSITOS) return;
    const novo = parseInt(valor, 10);
    if (isNaN(novo)) {
      toast.warning(t('estoque.ajuste.invalido'));
      return;
    }
    const r = await acoes.definir({ produtoId: p.id, novo, depositoId, estoqueNaTela: estoqueDe(p) });
    if (r.ok) {
      setEdicao(null);
      toast.success(t('estoque.ajuste.feito'));
    } else toast.error(t('estoque.ajuste.erro', { mensagem: mensagemDoErro(r.erro) }));
  };

  const passo = async (p: ProdutoDaTela, delta: number) => {
    if (depositoId === TODOS_OS_DEPOSITOS) return;
    const temEntrada = temEntradaNoDeposito(estoqueDoProduto(p), depositoId);
    const r = await acoes.ajustar({ produtoId: p.id, delta, depositoId, estoqueNaTela: estoqueDe(p), temEntrada });
    if (!r.ok) toast.error(t('estoque.ajuste.erro', { mensagem: mensagemDoErro(r.erro) }));
  };

  return {
    produtos,
    categorias,
    colecoes,
    depositos,
    deposito,
    padraoId,
    estoqueDe,
    filtros,
    marcados,
    alternarMarcado,
    indicadores,
    editando,
    editar: (p: ProdutoDaTela) => setEdicao({ id: p.id, valor: String(estoqueDe(p)), deposito: depositoId }),
    mudarEdicao: (valor: string) => setEdicao((e) => (e ? { ...e, valor } : e)),
    cancelarEdicao: () => setEdicao(null),
    salvarDireto,
    passo,
  };
}

export type EstadoDoEstoque = ReturnType<typeof useEstoque>;
