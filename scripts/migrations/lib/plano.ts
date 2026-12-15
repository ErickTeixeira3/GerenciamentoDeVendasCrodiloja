// Plano das escritas de uma execução de migrações (F6-T04; plano §6.2). Funções puras, sem rede nem disco.
//
// - Os documentos gerados são juntados pelo caminho: se duas migrações geram o mesmo documento (a M014 marca como
//   excluídos documentos da M004, da M005, da M009 e da M012), vale o da migração que roda depois.
// - Cada documento é comparado pelo valor com o que já está no destino (os tipos REST variam: o Firestore devolve o
//   horário sem os zeros finais, por exemplo): `criar`, `sobrescrever`, `igual`, ou `manter`, quando o destino tem
//   uma `versao` maior (editado depois da migração: rodar de novo nunca desfaz uma edição).
// - O plano sai no formato do `ops:restaurar` (`restauracao.mjs`), para reaproveitar o código de confirmação, as
//   escritas com pré-condição e os lotes. `manter` entra como `igual`, com o `updateTime`: se o destino mudar, o
//   código muda.
import type { DocV2, ResultadoDaMigracao } from './comuns';
import { codificarCampos, mesmoDocumento, type CamposRest, type Documento } from './valores';

export type AcaoDaMigracao = 'criar' | 'sobrescrever' | 'igual' | 'manter';

export interface DocGerado {
  readonly migracao: string;
  readonly dados: Documento;
}

export interface OperacaoDaMigracao {
  readonly caminho: string;
  readonly migracao: string;
  readonly acao: AcaoDaMigracao;
  readonly dados: Documento;
  readonly fields: CamposRest;
  /** `updateTime` do documento no destino, quando existe. */
  readonly updateTime?: string;
}

export interface EstadoDoDestino {
  readonly docs: ReadonlyMap<string, Documento>;
  readonly atualizacoes: ReadonlyMap<string, string>;
}

/** O plano no formato de `restauracao.mjs` (`codigoDeConfirmacao`, `escritasDoPlano`). */
export interface PlanoDeRestauracao {
  readonly operacoes: {
    caminho: string;
    acao: 'criar' | 'sobrescrever' | 'igual';
    fields: CamposRest;
    updateTime?: string;
  }[];
  readonly soNoDestino: string[];
}

/** Junta os documentos das migrações pelo caminho; o da migração que roda depois vale. */
export function juntarGerados(
  resultados: readonly { readonly id: string; readonly resultado: ResultadoDaMigracao }[],
): Map<string, DocGerado> {
  const gerados = new Map<string, DocGerado>();
  for (const { id, resultado } of resultados) {
    for (const d of resultado.documentos as readonly DocV2[]) gerados.set(d.caminho, { migracao: id, dados: d.dados });
  }
  return gerados;
}

const versaoDe = (d: Documento | undefined): number => (typeof d?.['versao'] === 'number' ? d['versao'] : 0);

export function planejarMigracao(
  gerados: ReadonlyMap<string, DocGerado>,
  destino: EstadoDoDestino,
): OperacaoDaMigracao[] {
  const operacoes: OperacaoDaMigracao[] = [];
  for (const [caminho, g] of [...gerados].sort(([a], [b]) => a.localeCompare(b))) {
    const atual = destino.docs.get(caminho);
    const updateTime = destino.atualizacoes.get(caminho);
    const base = { caminho, migracao: g.migracao, dados: g.dados, fields: codificarCampos(g.dados, caminho) };
    if (!atual || updateTime === undefined) {
      operacoes.push({ ...base, acao: 'criar' });
      continue;
    }
    const acao: AcaoDaMigracao = mesmoDocumento(atual, g.dados)
      ? 'igual'
      : versaoDe(atual) > versaoDe(g.dados)
        ? 'manter'
        : 'sobrescrever';
    operacoes.push({ ...base, acao, updateTime });
  }
  return operacoes;
}

export function planoDeRestauracao(operacoes: readonly OperacaoDaMigracao[]): PlanoDeRestauracao {
  return {
    operacoes: operacoes.map((o) => ({
      caminho: o.caminho,
      acao: o.acao === 'manter' ? 'igual' : o.acao,
      fields: o.fields,
      ...(o.updateTime === undefined ? {} : { updateTime: o.updateTime }),
    })),
    soNoDestino: [],
  };
}

export type ContagemDoPlano = Record<AcaoDaMigracao, number>;

/** Quantos documentos de cada ação, por migração. */
export function resumirPorMigracao(operacoes: readonly OperacaoDaMigracao[]): Map<string, ContagemDoPlano> {
  const resumo = new Map<string, ContagemDoPlano>();
  for (const o of operacoes) {
    const r = resumo.get(o.migracao) ?? { criar: 0, sobrescrever: 0, igual: 0, manter: 0 };
    r[o.acao] += 1;
    resumo.set(o.migracao, r);
  }
  return resumo;
}

/** Escritas por dia no plano Spark (cota gratuita do Firestore), para a estimativa da simulação (plano §6.2). */
export const ESCRITAS_POR_DIA_NO_SPARK = 20_000;
