// Caso de uso das formas de pagamento (F14-T07.c; AF-33, D-72): a regra que estava no repositório v2 dos pagamentos
// (`infra/repositoriosV2.ts`), que agora só liga as portas e lê. A aba grava a taxa e o desconto de cada forma; a
// habilitação de cada uma fica como estava gravada (a forma que ainda não está no documento entra habilitada), e a loja
// sem o documento o cria na versão 1.
import { gravarNoLote, type EntidadesV2 } from '@plataforma/aplicacao/documentosV2';
import type { Dados, UnidadeDeTrabalho } from '@plataforma/aplicacao/unidadeDeTrabalho';
import type { Ajuste } from '@plataforma/dominio/dinheiro';
import type { Result } from '@plataforma/dominio/erros';
import type { AjusteDaForma, ConfigDePagamentos } from '../dominio/configuracao';

export interface DependenciasDasFormas {
  readonly unidadeDeTrabalho: UnidadeDeTrabalho;
  /** `Lojas/{l}/Configuracoes/formasPagamento`, versionada, um documento só. */
  readonly formas: EntidadesV2;
  /** O documento é da loja e a `Auditoria` é da empresa: o id da loja nomeia a auditoria (`FormasPagamento-{loja}-{n}`). */
  readonly id: string;
}

const ajusteAtivavel = (a: AjusteDaForma): Dados => {
  const ajuste: Ajuste = a.ajuste;
  return ajuste.modo === 'percentual'
    ? { ativo: a.ativo, modo: 'percentual', bp: ajuste.bp }
    : { ativo: a.ativo, modo: 'valor', centavos: ajuste.centavos };
};

/** A forma está habilitada no documento gravado? Sem o documento ou sem a forma, sim. */
export function formaHabilitada(anterior: Dados | null, forma: string): boolean {
  const metodo = (anterior?.['metodos'] as Readonly<Record<string, Dados>> | undefined)?.[forma];
  return metodo ? metodo['habilitado'] !== false : true;
}

/** Grava as formas da configuração; a habilitação de cada uma fica como estava (sem documento, habilitada). */
export async function salvarFormas(deps: DependenciasDasFormas, config: ConfigDePagamentos): Promise<Result<void>> {
  const anterior = await deps.formas.lerDoCache(deps.id);
  const metodos = Object.fromEntries(
    Object.entries(config).map(([forma, c]) => [
      forma,
      {
        habilitado: formaHabilitada(anterior, forma),
        taxa: ajusteAtivavel(c.taxa),
        desconto: ajusteAtivavel(c.desconto),
      },
    ]),
  );
  return gravarNoLote(deps.unidadeDeTrabalho, (lote) => {
    if (anterior) deps.formas.editar(lote, deps.id, anterior, { metodos }, { acao: 'editar' });
    else deps.formas.criar(lote, { metodos }, { acao: 'criar' }, deps.id);
  });
}
