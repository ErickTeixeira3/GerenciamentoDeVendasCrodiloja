// O registro das conferências de auditoria dos módulos (D-74; AF-15, F12-T02), gerado nas regras por `montar.ts`.
import { textoDasRegras } from './estrutura';

/** O trecho de regras de um dono (só o arquivo e o texto importam aqui). */
interface TrechoDeRegras {
  readonly arquivo: string;
  readonly texto: string;
}

/** O documento da entidade gravada no lote: obrigatório para a entidade ter conferência. */
const DOCUMENTO_DA_CONFERENCIA = /^\s*function docDaAuditoriaDe([A-Z]\w*)\(e, a\)/gm;
/** A conferência própria, sobre o documento já lido; sem ela, vale `entidadeGravadaNoLote`. */
const CONFERENCIA_PROPRIA = /^\s*function auditoriaDe([A-Z]\w*)\(a, doc\)/gm;
/** O formato antigo, com leitura própria (um acesso a mais por entidade, na conta estática). */
const CONFERENCIA_ANTIGA = /^\s*function auditoriaDe([A-Z]\w*)\(e, a\)/gm;

export interface ConferenciasDaAuditoria {
  readonly texto: string;
  readonly entidades: readonly string[];
  readonly problemas: readonly string[];
}

/**
 * Um módulo registra, para cada entidade que ele grava, onde fica o documento gravado junto com a auditoria
 * (`function docDaAuditoriaDe<Entidade>(e, a)`) e, se precisar, a conferência própria sobre esse documento
 * (`function auditoriaDe<Entidade>(a, doc)`). O gerador lê o documento uma vez só (um acesso, qualquer que seja a
 * entidade); a entidade sem registro só é auditada pelo admin da plataforma. As entidades de `primeiro` vêm no começo
 * da escolha: cada comparação gasta expressões do limite de 1.000 por avaliação, e o lote da venda é o que chega nele
 * (o teto do `estoqueDelta`, R-0198).
 */
export function funcoesDaAuditoria(
  fragmentos: readonly TrechoDeRegras[],
  primeiro: readonly string[] = [],
): ConferenciasDaAuditoria {
  const problemas: string[] = [];
  const entidades: string[] = [];
  const proprias = new Set<string>();
  for (const f of fragmentos) {
    for (const [, ent] of f.texto.matchAll(DOCUMENTO_DA_CONFERENCIA)) entidades.push(ent as string);
    for (const [, ent] of f.texto.matchAll(CONFERENCIA_PROPRIA)) proprias.add(ent as string);
    for (const [, ent] of f.texto.matchAll(CONFERENCIA_ANTIGA)) {
      problemas.push(`${f.arquivo}: auditoriaDe${ent}(e, a) no formato antigo; use docDaAuditoriaDe${ent}(e, a)`);
    }
  }
  for (const ent of proprias) {
    if (!entidades.includes(ent)) problemas.push(`auditoriaDe${ent}(a, doc) sem docDaAuditoriaDe${ent}(e, a)`);
  }
  for (const ent of primeiro) {
    if (!entidades.includes(ent)) problemas.push(`${ent}: na frente da auditoria sem docDaAuditoriaDe${ent}(e, a)`);
  }
  const posicao = (ent: string) => (primeiro.includes(ent) ? primeiro.indexOf(ent) : primeiro.length);
  entidades.sort((x, y) => posicao(x) - posicao(y));
  const caminhos = entidades.map((ent) => `a.entidade == ${textoDasRegras(ent)} ? docDaAuditoriaDe${ent}(e, a)`);
  const conferencias = entidades
    .filter((ent) => proprias.has(ent))
    .map((ent) => `a.entidade == ${textoDasRegras(ent)} ? auditoriaDe${ent}(a, doc)`);
  const texto = [
    '    // ======================= Auditoria: conferências dos módulos (registro gerado) =======================',
    '    // Cada módulo registra onde fica o documento da entidade (`docDaAuditoriaDe<Entidade>(e, a)`) e, se precisar, a',
    '    // conferência própria (`auditoriaDe<Entidade>(a, doc)`; sem ela, `entidadeGravadaNoLote`). Um acesso só.',
    `    // Registradas: ${entidades.join(', ') || 'nenhuma'}. Sem registro (\`null\`): só o admin da plataforma audita.`,
    '    function docDaAuditoria(e, a) {',
    `      return ${[...caminhos, 'null'].join('\n        : ')};`,
    '    }',
    '    function conferenciaDaAuditoria(e, a) {',
    '      let caminho = docDaAuditoria(e, a);',
    '      return caminho == null ? ehAdmin() : auditoriaDoDocumento(a, getAfter(caminho).data); // [acesso]',
    '    }',
    '    function auditoriaDoDocumento(a, doc) {',
    `      return ${[...conferencias, 'entidadeGravadaNoLote(a, doc)'].join('\n        : ')};`,
    '    }',
  ].join('\n');
  return { texto, entidades, problemas };
}
