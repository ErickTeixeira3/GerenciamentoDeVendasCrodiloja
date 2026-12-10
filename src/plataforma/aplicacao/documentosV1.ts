// Porta dos documentos no formato de hoje (F3-T04; D-72): o que os casos de uso precisam de um repositório v1 para
// montar gravações, sem conhecer a infra. O repositório base (`plataforma/infra/repositorioBaseV1.ts`) a implementa,
// e a raiz de composição liga um ao outro.
import type { AuditoriaV1 } from '../dominio/eventos';
import type { Alvo, Dados, Escritas } from './unidadeDeTrabalho';

export interface DocumentosV1 {
  alvo(id: string): Alvo;
  /** O documento no cache do aparelho, sem rede; fora do cache, `null`. */
  lerDoCache(id: string): Promise<Dados | null>;
  /** Acrescenta a criação a um lote, com os metadados e a 1ª entrada do histórico; devolve o id gerado no aparelho. */
  criarNoLote(escritas: Escritas, dados: Dados, registro: AuditoriaV1): string;
  /** Campos de uma edição: os dados, `atualizadoEm`, `atualizadoPor` e a entrada no histórico. */
  camposDeEdicao(campos: Dados, registro: AuditoriaV1): Dados;
  /** Campos da exclusão lógica (`excluido`, `excluidoEm`, `excluidoPor`, `excluidoPorUid`) e da edição. */
  camposDeExclusao(registro: AuditoriaV1, extras?: Dados): Dados;
  /** Só `atualizadoEm` e `atualizadoPor`, para uma gravação sem entrada no histórico (a baixa da venda). */
  metadadosDeEdicao(): Dados;
}
