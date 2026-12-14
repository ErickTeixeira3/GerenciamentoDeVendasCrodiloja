// A reposição em lote (F5-T05.c; antes `ProdutosManager.jsx` 174-184, 397-486 e 599-610; EST-11 a EST-14): o depósito
// de destino (o escolhido, senão o padrão, senão o 1º), as quantidades por produto, os filtros (o pipeline único) e a
// confirmação. O botão fica travado durante a gravação.
import { useState } from 'react';

import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { confirmDialog } from '@plataforma/ui/confirmacao/confirmar';
import { useAsyncAction } from '@plataforma/ui/hooks/useAsyncAction';
import { useFiltrosProdutos, type ProdutoDaTela } from '@modulos/catalogo/publico/ui/telas';
import type { Eixo } from '@modulos/catalogo/publico/dominio';
import { estoqueDoProdutoDeLegado, temEntradaNoDeposito, TODOS_OS_DEPOSITOS } from '../../dominio/estoqueV1';
import type { AcoesDoEstoque } from '../dependencias';
import { estoqueNoDeposito, type EstadoDoEstoque } from '../estoque/useEstoque';

export function useReposicao(
  e: EstadoDoEstoque,
  depositoId: string,
  agrupamento: readonly [Eixo, (eixo: Eixo) => void],
  repor: AcoesDoEstoque['repor'],
  aoFechar: () => void,
) {
  const [destino, setDestino] = useState(() =>
    depositoId !== TODOS_OS_DEPOSITOS ? depositoId : (e.padraoId ?? e.depositos[0]?.id ?? ''),
  );
  const [quantidades, setQuantidades] = useState<Readonly<Record<string, number>>>({});
  const filtros = useFiltrosProdutos({
    produtos: e.produtos,
    categorias: e.categorias,
    colecoes: e.colecoes,
    agrupamentoGuardado: agrupamento,
  });

  const definir = (id: string, n: number) =>
    setQuantidades((atuais) => {
      const copia = { ...atuais };
      if (isNaN(n) || n <= 0) delete copia[id];
      else copia[id] = n;
      return copia;
    });

  const atualDe = (p: ProdutoDaTela) => estoqueNoDeposito(p, destino || depositoId, e.padraoId);
  const entradas = Object.entries(quantidades).filter(([, q]) => q > 0);
  const unidades = entradas.reduce((soma, [, q]) => soma + q, 0);

  // Só a gravação trava o botão ("Gravando…"), não a confirmação, como hoje.
  const gravar = useAsyncAction((itens: Parameters<typeof repor>[0], alvo: string | null) => repor(itens, alvo));

  const confirmar = async () => {
    if (entradas.length === 0) {
      toast.warning(t('estoque.reposicao.semQuantidade'));
      return;
    }
    const itens = entradas.map(([produtoId, quantidade]) => {
      const p = e.produtos.find((x) => x.id === produtoId);
      return {
        produtoId,
        quantidade,
        currentDepositStock: p ? estoqueNoDeposito(p, destino, e.padraoId) : 0,
        hasExplicitDepositStock: p ? temEntradaNoDeposito(estoqueDoProdutoDeLegado(p.doc), destino) : false,
      };
    });
    if (e.depositos.length > 0 && !destino) {
      toast.warning(t('estoque.reposicao.semDestino'));
      return;
    }
    const alvo = e.depositos.find((d) => d.id === destino);
    const noDeposito = alvo ? t('estoque.reposicao.noDeposito', { nome: alvo.nome }) : '';
    const confirmado = await confirmDialog({
      title: t('estoque.reposicao.confirmarTitulo'),
      message: t('estoque.reposicao.confirmarMensagem', { unidades, produtos: entradas.length, noDeposito }),
      confirmText: t('estoque.reposicao.confirmarBotao', { unidades }),
      cancelText: t('catalogo.excluir.cancelar'),
      danger: false,
    });
    if (!confirmado) return;
    const r = await gravar.executar(itens, destino || null);
    if (!r) return;
    if (r.ok) {
      aoFechar();
      toast.success(t('estoque.reposicao.feita', { unidades, noDeposito }));
    } else toast.error(t('estoque.reposicao.erro', { mensagem: mensagemDoErro(r.erro) }));
  };

  return {
    destino,
    setDestino,
    quantidades,
    filtros,
    atualDe,
    produtosNoLote: entradas.length,
    unidades,
    mudarQuantidade: (id: string, texto: string) => definir(id, parseInt(texto, 10)),
    somar: (id: string, passo: number) => definir(id, (quantidades[id] ?? 0) + passo),
    limpar: () => setQuantidades({}),
    confirmar: () => void confirmar(),
    gravando: gravar.executando,
  };
}

export type Reposicao = ReturnType<typeof useReposicao>;
