// Dados iniciais de uma empresa ou loja nova (F8-T09, F11-T07.b; D-73, E-17). Os módulos dizem os documentos; aqui eles
// viram lotes. As regras do Firestore aceitam um contador do plano por lote, então cada documento que conta no plano
// abre um lote novo. O lote cujo primeiro documento já existe foi gravado numa tentativa anterior e é pulado: é o que
// deixa a criação retomável (AF-09). Na aplicação desde a F15-T05.h (AF-75), por portas.
import { gravarNoLote, type EntidadesV2 } from '@plataforma/aplicacao/documentosV2';
import type { ContadorDeUso } from '@plataforma/aplicacao/portas';
import type { Alvo, Dados, Escritas, UnidadeDeTrabalho } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { sucesso, type Result } from '@plataforma/dominio/erros';

import type { DocumentoInicial } from './empresaRegras';

export interface GravacaoDosIniciais {
  readonly unidadeDeTrabalho: UnidadeDeTrabalho;
  readonly contadorDeUso: ContadorDeUso;
  readonly agora: Date;
  /** O documento como está no servidor (sem rede, no cache); `null` se não existe. A falha volta com o motivo (AF-31). */
  readonly ler: (alvo: Alvo) => Promise<Result<Dados | null>>;
  /** A gravação da entidade do módulo dono, com a auditoria na empresa ou na loja. */
  readonly entidadesDe: (item: DocumentoInicial) => Pick<EntidadesV2, 'criar'>;
  /** Cria um contador zerado, ligado à auditoria da entidade dele. */
  readonly criarContador: (escritas: Escritas, alvo: Alvo, dados: Dados, ultimaOperacao: string) => void;
}

const alvoDoInicial = (item: DocumentoInicial): Alvo =>
  item.porDocumento === true && item.tipoDoc !== 'contador'
    ? { colecao: item.colecao }
    : { colecao: item.colecao, id: item.id };

/** Um lote por documento que conta no plano; o contador fica no lote da entidade que veio antes dele. */
export function lotesDosIniciais(docs: readonly DocumentoInicial[]): readonly (readonly DocumentoInicial[])[] {
  const lotes: DocumentoInicial[][] = [];
  for (const item of docs) {
    const grupo = lotes.at(-1);
    if (grupo && (item.tipoDoc === 'contador' || !item.contadorDoPlano)) grupo.push(item);
    else lotes.push([item]);
  }
  return lotes;
}

/** Grava os documentos iniciais, na ordem dos módulos, e para no primeiro lote que falhar. */
export async function gravarIniciais(g: GravacaoDosIniciais, docs: readonly DocumentoInicial[]): Promise<Result<void>> {
  let ultimaAuditoria = '';
  for (const itens of lotesDosIniciais(docs)) {
    const lido = await g.ler(alvoDoInicial(itens[0] as DocumentoInicial));
    if (!lido.ok) return lido;
    if (lido.valor) continue;
    const gravado = await gravarNoLote(g.unidadeDeTrabalho, (lote) => {
      for (const item of itens) {
        if (item.tipoDoc === 'contador') {
          g.criarContador(lote, alvoDoInicial(item), item.dados, ultimaAuditoria);
          continue;
        }
        const autoria = { acao: 'inicializar', evento: null, resumo: `Inicialização ${item.modulo}` };
        ultimaAuditoria = g.entidadesDe(item).criar(lote, item.dados, autoria, item.id).auditoriaId;
        if (item.contadorDoPlano) {
          const uso = { recurso: item.contadorDoPlano, quantidade: 1, em: g.agora, operacao: ultimaAuditoria };
          g.contadorDeUso.contar(lote, uso);
        }
      }
    });
    if (!gravado.ok) return gravado;
  }
  return sucesso(undefined);
}
