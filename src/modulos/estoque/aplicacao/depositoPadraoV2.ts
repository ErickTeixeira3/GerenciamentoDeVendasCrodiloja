// Depósito padrão v2 (F6-T02.c; A3, M14; D-73): um campo só, `Lojas/{l}/Configuracoes/estoque.depositoPadraoId`, em
// vez do `padrao` espalhado pelos depósitos. "Tornar Padrão" é uma edição desse documento (ou a criação dele, se a
// loja ainda não o tem), com versão e auditoria; a lista de depósitos da tela não é mais necessária.
import type { AutoriaV2, EntidadesV2 } from '@plataforma/aplicacao/documentosV2';
import type { Dados, Escritas, UnidadeDeTrabalho } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { sucesso, type Result } from '@plataforma/dominio/erros';

export interface DependenciasDoDepositoPadraoV2 {
  readonly unidadeDeTrabalho: UnidadeDeTrabalho;
  /** `loja/Configuracoes/estoque`, declarada por documento. */
  readonly configuracao: EntidadesV2;
  /** O id que nomeia a auditoria do documento da loja (`ConfiguracaoEstoque-{lojaId}-{n}`). */
  readonly lojaId: string;
}

/** Escreve `depositoPadraoId` no documento da loja: edita o `anterior` ou cria o documento. */
export function escreverDepositoPadraoV2(
  deps: Pick<DependenciasDoDepositoPadraoV2, 'configuracao' | 'lojaId'>,
  escritas: Escritas,
  anterior: Dados | null,
  depositoPadraoId: string | null,
): void {
  const autoria: AutoriaV2 = { acao: 'definirPadrao' };
  if (anterior) deps.configuracao.editar(escritas, deps.lojaId, anterior, { depositoPadraoId }, autoria);
  else
    deps.configuracao.criar(
      escritas,
      { depositoPadraoId },
      { ...autoria, resumo: 'Depósito padrão definido' },
      deps.lojaId,
    );
}

/** "Tornar Padrão": grava o depósito padrão da loja, com a confirmação do servidor. */
export async function definirDepositoPadraoV2(
  deps: DependenciasDoDepositoPadraoV2,
  depositoId: string,
): Promise<Result<void>> {
  const anterior = await deps.configuracao.lerDoCache(deps.lojaId);
  if (anterior && anterior['depositoPadraoId'] === depositoId) {
    return sucesso(undefined);
  }
  const lote = deps.unidadeDeTrabalho.lote();
  escreverDepositoPadraoV2(deps, lote, anterior, depositoId);
  const envio = lote.enviar();
  return envio.ok ? envio.valor.noServidor : envio;
}
