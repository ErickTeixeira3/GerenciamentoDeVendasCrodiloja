// A conta no aparelho (F4-T06.b; D-25, D-56; plano §4.6, passo 5, e §4.7, "Dados no aparelho"). Quando entra uma conta
// diferente da última deste aparelho, o cache local do banco e as chaves da conta anterior são apagados antes de
// carregar qualquer dado. Apagar o cache também apagaria envios pendentes: por isso a saída só acontece sem eles.
import { apagarDadosDaConta, type ArmazenamentoLocal } from './armazenamentoLocal';
import { sucesso, type Result } from '../dominio/erros';

/** O cache local do banco no aparelho (no navegador, o IndexedDB do Firestore). */
export interface CacheDoAparelho {
  /** Espera os envios pendentes subirem; `false` se não subiram no prazo (sem rede, por exemplo). */
  esperarEnvios(prazoMs: number): Promise<boolean>;
  /** Apaga o cache local e prepara um cliente novo. Erro: `aparelho.cacheEmUso` (outra aba aberta) ou inesperado. */
  limpar(): Promise<Result<void>>;
}

/** Chave da última conta do aparelho; sem separador, para não ser confundida com uma chave de conta. */
export const CHAVE_DA_ULTIMA_CONTA = 'crodiloja_ultima_conta';

/** O prazo para os envios pendentes subirem antes de sair. */
export const PRAZO_DOS_ENVIOS_MS = 3000;

/**
 * Prepara o aparelho para a conta que entrou: com outra conta antes, limpa o cache e apaga as chaves dela. Devolve se
 * limpou. Se a limpeza falhar, a conta anterior continua como a última, para tentar de novo.
 */
export async function prepararContaNoAparelho(
  armazenamento: ArmazenamentoLocal,
  cache: CacheDoAparelho,
  uid: string,
): Promise<Result<boolean>> {
  const anterior = armazenamento.ler(CHAVE_DA_ULTIMA_CONTA);
  const trocou = anterior !== null && anterior !== uid;
  if (trocou) {
    const limpo = await cache.limpar();
    if (!limpo.ok) return limpo;
    apagarDadosDaConta(armazenamento, anterior);
  }
  armazenamento.gravar(CHAVE_DA_ULTIMA_CONTA, uid);
  return sucesso(trocou);
}
