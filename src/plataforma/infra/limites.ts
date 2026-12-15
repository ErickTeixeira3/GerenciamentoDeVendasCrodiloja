// Limites do plano na v2 (F6-T10.a; D-59): o uso vem de `Uso/atual` no cache do aparelho e a assinatura, da cópia
// resolvida na empresa (`Empresas/{id}.assinatura`), que a sessão v2 lê (T02.b). Sem o documento no cache (aparelho
// novo e sem rede), o uso conta como 0: a regra confere de novo no servidor e recusa o que passar do limite.
import type { Leitor } from './leitura';
import { conferirNoPlano, type LimitesDoPlano } from '../aplicacao/limites';
import type { Assinatura } from '../assinatura/assinatura';

export interface DependenciasDosLimitesV2 {
  readonly leitor: Pick<Leitor, 'lerDoCache'>;
  /** A chave do documento do uso (`empresa/Uso/atual`), ligada pelo `app/`. */
  readonly usoAtual: string;
  /** A assinatura da empresa da sessão, lida na hora de conferir (ela muda com o plano). */
  readonly assinatura: () => Pick<Assinatura, 'limites'>;
}

export function criarLimitesV2(deps: DependenciasDosLimitesV2): LimitesDoPlano {
  return {
    async conferir(recurso, acrescimo = 1) {
      const uso = (await deps.leitor.lerDoCache({ colecao: deps.usoAtual })) ?? {};
      return conferirNoPlano(deps.assinatura(), uso, recurso, acrescimo);
    },
  };
}
