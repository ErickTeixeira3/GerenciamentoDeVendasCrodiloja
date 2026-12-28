// Limites do plano na v2 (F6-T10.a; D-59) e no servidor (F14-T03.b; AF-28; plano §4.6, passos 1 e 5): a assinatura
// vem da cópia resolvida na empresa (`Empresas/{id}.assinatura`), lida pela sessão. Sem limite para o cadastro (o plano
// `interno`), cabe sem ler nada. Com limite, o uso vem de `Uso/atual` lido no servidor, e não do cache, que podia nem
// ter o documento (o uso contava como 0): sem rede, o cadastro é recusado com `limite.semConexao`, para não ser recusado
// depois pela regra, que confere de novo no lote.
import type { Leitor } from './leitura';
import { conferirNoPlano, LIMITE_SEM_CONEXAO, type LimitesDoPlano } from '../aplicacao/limites';
import { verificarLimite, type Assinatura } from '../assinatura/assinatura';
import { ehErroApp, ERRO_INESPERADO, erroApp, falha, sucesso } from '../dominio/erros';

export interface DependenciasDosLimitesV2 {
  readonly leitor: Pick<Leitor, 'lerDoServidor'>;
  /** A chave do documento do uso (`empresa/Uso/atual`), ligada pelo `app/`. */
  readonly usoAtual: string;
  /** A assinatura da empresa da sessão, lida na hora de conferir (ela muda com o plano). */
  readonly assinatura: () => Pick<Assinatura, 'limites'>;
}

export function criarLimitesV2(deps: DependenciasDosLimitesV2): LimitesDoPlano {
  return {
    async conferir(recurso, acrescimo = 1) {
      const assinatura = deps.assinatura();
      const semLer = verificarLimite(assinatura, recurso, 0, acrescimo);
      if (semLer.situacao === 'sem_limite') return sucesso(semLer);
      try {
        const uso = (await deps.leitor.lerDoServidor({ colecao: deps.usoAtual })) ?? {};
        return conferirNoPlano(assinatura, uso, recurso, acrescimo);
      } catch (causa) {
        if (ehErroApp(causa) && causa.codigo === 'rede.indisponivel') {
          return falha(erroApp(LIMITE_SEM_CONEXAO, { causa, detalhes: { recurso } }));
        }
        return falha(ehErroApp(causa) ? causa : erroApp(ERRO_INESPERADO, { causa }));
      }
    },
  };
}
