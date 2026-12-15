// Limites do plano nos casos de uso (F6-T10.a; D-47, D-59; plano §5.5). O caso de uso de um cadastro pergunta
// "cabe mais um?" antes de montar o lote e, no lote, soma o uso pelo `ContadorDeUso`. A conferência no aparelho
// só dá a mensagem certa sem ir ao servidor: quem garante o limite são as regras, pelo `getAfter(Uso/atual)`.
// A venda nunca é bloqueada (`LIMITES_QUE_SO_AVISAM`), só contada.
import { verificarLimite, type Assinatura, type NomeDoLimite, type ResultadoDoLimite } from '../assinatura/assinatura';
import { erroApp, falha, sucesso, type Result } from '../dominio/erros';

/** Código do erro de um cadastro acima do limite do plano; `detalhes`: `recurso`, `limite` e `uso` (antes). */
export const LIMITE_EXCEDIDO = 'limite.excedido';

/** O documento `Uso/atual` (ou parte dele): contagem por recurso. Campo que não é número conta como 0. */
export type UsoAtual = Readonly<Record<string, unknown>>;

const contagem = (uso: UsoAtual, recurso: string): number => {
  const valor = uso[recurso];
  return typeof valor === 'number' ? valor : 0;
};

/** Confere `acrescimo` a mais de `recurso` contra a assinatura: falha com `limite.excedido` só quando bloqueia. */
export function conferirNoPlano(
  assinatura: Pick<Assinatura, 'limites'>,
  uso: UsoAtual,
  recurso: NomeDoLimite,
  acrescimo = 1,
): Result<ResultadoDoLimite> {
  const usoAntes = contagem(uso, recurso);
  const resultado = verificarLimite(assinatura, recurso, usoAntes, acrescimo);
  if (resultado.situacao !== 'sem_limite' && resultado.bloqueia) {
    return falha(erroApp(LIMITE_EXCEDIDO, { detalhes: { recurso, limite: resultado.limite, uso: usoAntes } }));
  }
  return sucesso(resultado);
}

/** A porta que os casos de uso de cadastro recebem (T02.c e T02.d). */
export interface LimitesDoPlano {
  /** Cabe mais `acrescimo` (padrão 1) de `recurso`? Lê o uso do cache do aparelho, sem esperar a rede. */
  conferir(recurso: NomeDoLimite, acrescimo?: number): Promise<Result<ResultadoDoLimite>>;
}

/** Até a virada (F6-T02) não há `Uso` nem assinatura gravados: tudo cabe. A v2 está em `infra/limites.ts`. */
export const SEM_LIMITES: LimitesDoPlano = {
  conferir: (_recurso, acrescimo = 1) => Promise.resolve(sucesso({ situacao: 'sem_limite', usoDepois: acrescimo })),
};
