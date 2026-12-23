// O estado e as contas da aba Estoque (F5-T05.c; antes `ProdutosManager.jsx` 134-172, 368-395 e 586-597; EST-*): o
// depósito escolhido (da sessão), o estoque de cada produto nele (com o A2, pelo domínio), os indicadores, os filtros
// (o pipeline único do catálogo, mais situação e nível) e o ajuste direto. M16: a edição de um produto vale só no
// depósito em que começou; trocar de depósito a cancela.
import { useMemo, useState } from 'react';

import { useEstadoDaAba } from '@plataforma/ui/layout/abas';

import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { classificacoesEmOrdem, useFiltrosProdutos, type ProdutoDaTela } from '@modulos/catalogo/publico/ui/telas';
import {
  filtrarEstoqueV1,
  type ClassificacaoDoCatalogo,
  type ClassificacoesValidas,
  type FiltroDeProdutosV1,
} from '@modulos/catalogo/publico/dominio';
import { depositoPadrao, depositosEmOrdem, type Deposito } from '../../dominio/deposito';
import { saldoNoDeposito, temSaldoNoDeposito, valorEmEstoque } from '../../dominio/saldos';
import type { AcoesDoEstoque } from '../dependencias';

/** O saldo do produto no depósito; sem depósito (`null`, "todos"), a soma dos depósitos (F13-T03). */
export const estoqueNoDeposito = (p: ProdutoDaTela, depositoId: string | null) =>
  saldoNoDeposito(p.estoquePorDeposito, depositoId);

interface Entrada {
  /** Já em ordem e com o saldo (`useProdutosDaTela`). */
  readonly produtos: readonly ProdutoDaTela[];
  readonly categorias: readonly ClassificacaoDoCatalogo[];
  readonly colecoes: readonly ClassificacaoDoCatalogo[];
  /** As entidades, excluídos inclusive. */
  readonly depositos: readonly Deposito[];
  /** O depósito escolhido; `null` = todos. */
  readonly depositoId: string | null;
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
  const depositos = useMemo(() => depositosEmOrdem(deps), [deps]);
  const padraoId = useMemo(() => depositoPadrao(depositos)?.id ?? null, [depositos]);
  const deposito = depositoId === null ? null : (depositos.find((d) => d.id === depositoId) ?? null);
  const estoqueDe = useMemo(() => (p: ProdutoDaTela) => estoqueNoDeposito(p, depositoId), [depositoId]);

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
    const valor = valorEmEstoque(
      produtos.map((p) => ({ ativo: p.ativo, precoCentavos: p.precoCentavos, saldo: p.estoquePorDeposito })),
      depositoId,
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
  }, [produtos, estoqueDe, depositoId]);

  // O ajuste direto ("Definir X"): o produto, o valor digitado e o depósito em que começou (M16).
  const [edicao, setEdicao] = useState<{ id: string; valor: string; deposito: string | null } | null>(null);
  const editando = edicao && edicao.deposito === depositoId ? edicao : null;

  const salvarDireto = async (p: ProdutoDaTela, valor: string) => {
    if (depositoId === null) return;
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
    if (depositoId === null) return;
    const temEntrada = temSaldoNoDeposito(p.estoquePorDeposito, depositoId);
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
