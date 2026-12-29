// O documento `Empresas/{empresaId}` lido num lugar só (F14-T07.d; AF-33, AF-53): o nome, o titular, a situação da
// empresa e das lojas e a assinatura resolvida (D-59). Antes, cinco lugares o interpretavam à mão (o módulo empresa, o
// admin, a entrada na loja, as participações e o criador de empresa), cada um com os próprios padrões. Os valores que
// faltam ficam como antes: o nome é o id, a situação é `ativa`, o plano é o `interno` e o início da assinatura é 1970.
import type { Dados } from '../aplicacao/unidadeDeTrabalho';
import { PLANO_INTERNO, type Assinatura } from '../assinatura/assinatura';
import { dataDoInstante } from '../dominio/datas';

export interface EmpresaGravada {
  readonly id: string;
  readonly nome: string;
  readonly documento: string | null;
  /** `ativa`, `em_teste`, `suspensa` ou `encerrada` (enum aberto, D-64). */
  readonly situacao: string;
  readonly titularUid: string;
  /** A situação de cada loja da empresa (`ativa` ou `encerrada`); sem o mapa, vazio. */
  readonly situacaoLojas: Readonly<Record<string, string>>;
  readonly assinatura: Assinatura;
  readonly versao: number;
}

const ehMapa = (valor: unknown): valor is Readonly<Record<string, unknown>> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor) && !(valor instanceof Date);

export function empresaDoDocumento(id: string, d: Dados): EmpresaGravada {
  const a = ehMapa(d['assinatura']) ? d['assinatura'] : {};
  return {
    id,
    nome: String(d['nome'] ?? id),
    documento: typeof d['documento'] === 'string' ? d['documento'] : null,
    situacao: String(d['situacao'] ?? 'ativa'),
    titularUid: String(d['titularUid'] ?? ''),
    situacaoLojas: (ehMapa(d['situacaoLojas']) ? d['situacaoLojas'] : {}) as Readonly<Record<string, string>>,
    assinatura: {
      planoId: String(a['planoId'] ?? 'interno'),
      planoVersao: Number(a['planoVersao']) || 1,
      limites: (a['limites'] ?? PLANO_INTERNO.limites) as Assinatura['limites'],
      recursos: (a['recursos'] ?? PLANO_INTERNO.recursos) as Assinatura['recursos'],
      testeAte: dataDoInstante(a['testeAte']),
      desde: dataDoInstante(a['desde']) ?? new Date(0),
    },
    versao: Number(d['versao']) || 1,
  };
}
