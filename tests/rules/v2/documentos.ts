// Documentos válidos gerados dos esquemas v2 (F6-T06.b), para os testes das regras: o mínimo que cada esquema aceita
// (o teste de paridade grava estes e versões alteradas de propósito). Os metadados e os campos que as regras amarram a
// outros documentos são sobrescritos por quem grava (`suporte.ts`).
import { Timestamp } from 'firebase/firestore';

import { descreverEsquema, type Descricao } from '@plataforma/infra/esquemas/descrever';

import { TODOS_OS_ESQUEMAS } from '../../../scripts/modelo/manifestos';

/** Um instante fixo para os dados de antes (os de agora vêm do `serverTimestamp()`). */
export const ONTEM = Timestamp.fromDate(new Date(Date.now() - 86_400_000));

const EXEMPLOS_DE_REGEX: Readonly<Record<string, string>> = {
  '^\\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])$': '2026-12-14',
  '^\\d{4}-(0[1-9]|1[0-2])$': '2026-12',
  '^[A-Z]{2}$': 'BR',
  '^[A-Z]{3}$': 'BRL',
};

/** O menor valor que a descrição aceita. */
export function valorValido(d: Descricao): unknown {
  switch (d.tipo) {
    case 'texto':
      if (d.valores) return d.valores[0];
      if (d.id) return 'id-1';
      if (d.regex) {
        const exemplo = EXEMPLOS_DE_REGEX[d.regex];
        if (!exemplo) throw new Error(`sem exemplo para a regex ${d.regex}`);
        return exemplo;
      }
      return 'a'.repeat(d.min ?? 0);
    case 'inteiro':
      // Um `refine` (opaco) costuma recusar o zero (o delta do movimento): o menor positivo.
      return d.opaco ? Math.max(d.min ?? 1, 1) : (d.min ?? 0);
    case 'numero':
      return 0;
    case 'booleano':
      return false;
    case 'nulo':
      return null;
    case 'instante':
      return ONTEM;
    case 'literal':
      return d.valores[0];
    case 'anulavel':
      return null;
    case 'opcional':
      return valorValido(d.de);
    case 'lista':
      return Array.from({ length: d.min ?? 0 }, () => valorValido(d.de));
    case 'mapa':
      return {};
    case 'objeto':
      return Object.fromEntries(Object.entries(d.campos).map(([k, v]) => [k, valorValido(v)]));
    case 'uniao':
      return valorValido(d.opcoes[0] as Descricao);
    case 'qualquer':
      return null;
  }
}

export const descricaoDe = (chave: string, versao = false): Descricao => {
  const esquemas = TODOS_OS_ESQUEMAS[chave];
  if (!esquemas) throw new Error(`sem esquema: ${chave}`);
  return descreverEsquema(versao ? esquemas.esquemaDaVersao : esquemas.esquema);
};

/** Documento válido da coleção (`chave` do manifesto), com os campos sobrescritos. */
export function documentoValido(chave: string, sobrescrever: Record<string, unknown> = {}): Record<string, unknown> {
  return { ...(valorValido(descricaoDe(chave)) as Record<string, unknown>), ...sobrescrever };
}

/** Um valor de outro tipo, para a paridade: texto vira número, e o resto vira texto. */
export function valorDeOutroTipo(d: Descricao): unknown {
  if (d.tipo === 'texto' || d.tipo === 'literal') return 12345;
  if (d.tipo === 'anulavel' || d.tipo === 'opcional') return valorDeOutroTipo(d.de);
  return 'outro tipo';
}
