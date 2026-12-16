// As gravações do modal de depósitos (F5-T05.e; antes `DepositosModal.jsx` 34-183; TAXDEP-07 a TAXDEP-12): criar (o
// primeiro é sempre o padrão), a criação rápida do principal, renomear, tornar padrão (todos num lote só), excluir
// (desfazendo antes o vínculo das origens) e ligar uma origem a um depósito.
import { useState } from 'react';

import { existeNomeDuplicado } from '@plataforma/dominio/texto';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { confirmDialog } from '@plataforma/ui/confirmacao/confirmar';
import { resumoDoDepositoV1, type EstoqueDoProdutoV1 } from '../../dominio/estoqueV1';
import type { AcoesDoEstoque } from '../dependencias';
import type { DepositoDaTela } from '../estoque/useEstoque';

export interface OrigemDoDeposito {
  readonly id: string;
  readonly nome: string;
  readonly depositoId: string;
}

const erro = (chave: string, e: Parameters<typeof mensagemDoErro>[0]) =>
  toast.error(t(chave, { mensagem: mensagemDoErro(e) }));

export interface ExclusaoPendente {
  readonly deposito: DepositoDaTela;
  readonly unidades: number;
  readonly ligadas: readonly OrigemDoDeposito[];
}

export function useDepositos(
  depositos: readonly DepositoDaTela[],
  origens: readonly OrigemDoDeposito[],
  estoques: readonly EstoqueDoProdutoV1[],
  padraoId: string | null,
  acoes: AcoesDoEstoque,
) {
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [padrao, setPadrao] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [edicao, setEdicao] = useState<{ id: string; nome: string; descricao: string } | null>(null);
  const [exclusaoPendente, setExclusaoPendente] = useState<ExclusaoPendente | null>(null);

  const criar = async () => {
    if (!nome.trim()) {
      toast.warning(t('estoque.depositos.semNome'));
      return;
    }
    const limpo = nome.trim();
    if (existeNomeDuplicado(depositos, limpo)) toast.warning(t('estoque.depositos.nomeDuplicado', { nome: limpo }));
    setEnviando(true);
    try {
      const r = await acoes.criarDeposito({
        nome: nome.trim(),
        descricao: descricao.trim(),
        padrao: depositos.length === 0 ? true : padrao,
      });
      if (r.ok) {
        toast.success(t('estoque.depositos.criado', { nome: nome.trim() }));
        setNome('');
        setDescricao('');
        setPadrao(false);
      } else erro('estoque.depositos.erroCriar', r.erro);
    } finally {
      setEnviando(false);
    }
  };

  const criarPrincipal = async () => {
    setEnviando(true);
    try {
      const r = await acoes.criarDeposito({
        nome: t('estoque.depositos.principalNome'),
        descricao: t('estoque.depositos.principalDescricao'),
        padrao: true,
      });
      if (r.ok) toast.success(t('estoque.depositos.principalCriado'));
      else erro('estoque.depositos.erroPrincipal', r.erro);
    } finally {
      setEnviando(false);
    }
  };

  const salvarEdicao = async () => {
    if (!edicao) return;
    if (!edicao.nome.trim()) {
      toast.warning(t('estoque.depositos.nomeVazio'));
      return;
    }
    const limpo = edicao.nome.trim();
    if (existeNomeDuplicado(depositos, limpo, edicao.id))
      toast.warning(t('estoque.depositos.nomeDuplicado', { nome: limpo }));
    const r = await acoes.atualizarDeposito(edicao.id, {
      nome: edicao.nome.trim(),
      descricao: edicao.descricao.trim(),
    });
    if (r.ok) {
      toast.success(t('estoque.depositos.atualizado'));
      setEdicao(null);
    } else erro('estoque.depositos.erroAtualizar', r.erro);
  };

  const tornarPadrao = async (id: string) => {
    const r = await acoes.definirDepositoPadrao(
      id,
      depositos.map((d) => d.id),
    );
    if (r.ok) toast.success(t('estoque.depositos.padraoAlterado'));
    else erro('estoque.depositos.erroPadrao', r.erro);
  };

  const finalizarExclusao = async (
    d: DepositoDaTela,
    ligadas: readonly OrigemDoDeposito[],
    transferirParaId?: string,
  ) => {
    setEnviando(true);
    try {
      const desligadas = await Promise.all(ligadas.map((o) => acoes.vincularOrigem(o.id, null)));
      const falhaVinculo = desligadas.find((r) => !r.ok);
      if (falhaVinculo && !falhaVinculo.ok) {
        erro('estoque.depositos.erroExcluir', falhaVinculo.erro);
        return;
      }
      const r = await acoes.excluirDeposito(d.id, transferirParaId ? { transferirParaId } : undefined);
      if (r.ok) {
        toast.success(t('estoque.depositos.excluido', { nome: d.nome }));
        setExclusaoPendente(null);
      } else erro('estoque.depositos.erroExcluir', r.erro);
    } finally {
      setEnviando(false);
    }
  };

  const excluir = async (d: DepositoDaTela) => {
    const ligadas = origens.filter((o) => o.depositoId === d.id);
    const { unidades } = resumoDoDepositoV1(estoques, d.id, padraoId);
    if (unidades !== 0) {
      setExclusaoPendente({ deposito: d, unidades, ligadas });
      return;
    }
    const confirmado = await confirmDialog({
      title: t('estoque.depositos.excluirTitulo'),
      message:
        ligadas.length > 0
          ? t('estoque.depositos.excluirLigadas', { n: ligadas.length, nomes: ligadas.map((o) => o.nome).join(', ') })
          : t('estoque.depositos.excluirMensagem', { nome: d.nome }),
      confirmText: t('catalogo.excluir.confirmar'),
      cancelText: t('catalogo.excluir.cancelar'),
      danger: true,
    });
    if (!confirmado) return;
    await finalizarExclusao(d, ligadas);
  };

  const vincular = async (origem: OrigemDoDeposito, depositoId: string) => {
    const r = await acoes.vincularOrigem(origem.id, depositoId || null);
    if (!r.ok) {
      erro('estoque.depositos.erroVinculo', r.erro);
      return;
    }
    const alvo = depositos.find((d) => d.id === depositoId);
    if (depositoId)
      toast.success(t('estoque.depositos.vinculada', { origem: origem.nome, deposito: alvo?.nome ?? 'Depósito' }));
    else toast.info(t('estoque.depositos.desvinculada', { origem: origem.nome }));
  };

  return {
    nome,
    setNome,
    descricao,
    setDescricao,
    padrao,
    setPadrao,
    enviando,
    edicao,
    editar: (d: DepositoDaTela) => setEdicao({ id: d.id, nome: d.nome, descricao: d.descricao }),
    mudarEdicao: (campos: { nome?: string; descricao?: string }) => setEdicao((e) => (e ? { ...e, ...campos } : e)),
    cancelarEdicao: () => setEdicao(null),
    criar,
    criarPrincipal,
    salvarEdicao,
    tornarPadrao,
    excluir,
    exclusaoPendente,
    cancelarExclusao: () => setExclusaoPendente(null),
    confirmarExclusao: (transferirParaId?: string) =>
      exclusaoPendente
        ? finalizarExclusao(exclusaoPendente.deposito, exclusaoPendente.ligadas, transferirParaId)
        : Promise.resolve(),
    vincular,
  };
}

export type GestaoDosDepositos = ReturnType<typeof useDepositos>;
