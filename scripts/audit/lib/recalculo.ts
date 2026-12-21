// `audit:recalcular` (F6-T04; plano §5.3, itens 2 e 7; D-59, D-68): compara `Estoques`, `Uso` e `Resumos` gravados
// com o recálculo (`contadores.ts`) e, só no emulador, grava os valores recalculados. Um contador gravado sem nada que o
// justifique (dia sem vendas, mês sem vendas) volta ao valor vazio, sem apagar o documento. Cada contador é gravado na
// `schemaVersao` atual da coleção: os resumos na 3 (F11-T06, `semRegraCentavos`), os outros na 2.
import { SCHEMA_VERSAO_DO_RESUMO } from '@modulos/relatorios/infra/esquemas';
import { SCHEMA_VERSAO_V2 } from '@plataforma/infra/esquemas/base';
import { caminhosDaEmpresa } from '../../modelo/caminhosV2';
import { validarDocumentoV2 } from '../../modelo/validacao';
import { emLotes } from '../../ops/lib/restauracao.mjs';
import { codificarCampos, instante, mesmoDocumento, type Documento } from '../../migrations/lib/valores';
import {
  calcularEstoques,
  calcularResumos,
  calcularUsoAtual,
  calcularUsoDosMeses,
  lojasDaEmpresa,
  resumoComparavel,
  resumoVazio,
} from './contadores';
import { filhos, type Instantaneo } from './instantaneo';

const CONTROLE = new Set(['atualizadoEm', 'ultimaOperacao', 'schemaVersao']);
const semControle = (d: Documento | undefined): Documento =>
  Object.fromEntries(Object.entries(d ?? {}).filter(([k]) => !CONTROLE.has(k)));

export interface DiferencaDoContador {
  readonly caminho: string;
  readonly atual: Documento | undefined;
  /** Os campos recalculados, sem os de controle do contador. */
  readonly esperado: Documento;
  /** A versão do formato em que o recálculo grava o documento. */
  readonly schemaVersao: number;
}

export function diferencasDoRecalculo(instantaneo: Instantaneo, empresaId: string): DiferencaDoContador[] {
  const esperados = new Map<string, Documento>();
  const resumos = new Set<string>();
  const { v2 } = caminhosDaEmpresa(empresaId, 'x');
  for (const [id, saldo] of calcularEstoques(instantaneo, empresaId))
    esperados.set(v2.documento('empresa/Estoques', id), saldo);
  const usoAtual = v2.documento('empresa/Uso/atual');
  const meses = calcularUsoDosMeses(instantaneo, empresaId);
  for (const g of filhos(instantaneo, v2.colecao('empresa/Uso')))
    if (g.caminho !== usoAtual && !meses.has(g.id)) esperados.set(g.caminho, { vendas: 0 });
  esperados.set(usoAtual, calcularUsoAtual(instantaneo, empresaId));
  for (const [mes, vendas] of meses) esperados.set(v2.documento('empresa/Uso', mes), { vendas });
  for (const loja of lojasDaEmpresa(instantaneo, empresaId)) {
    const daLoja = caminhosDaEmpresa(empresaId, loja.id).v2;
    const dias = calcularResumos(instantaneo, empresaId, loja);
    for (const g of filhos(instantaneo, daLoja.colecao('loja/Resumos'))) {
      resumos.add(g.caminho);
      if (!dias.has(g.id)) esperados.set(g.caminho, resumoVazio());
    }
    for (const [dia, resumo] of dias) {
      const caminho = daLoja.documento('loja/Resumos', dia);
      resumos.add(caminho);
      esperados.set(caminho, resumo);
    }
  }
  const diferencas: DiferencaDoContador[] = [];
  for (const [caminho, esperado] of [...esperados].sort(([a], [b]) => a.localeCompare(b))) {
    const atual = instantaneo.get(caminho);
    // Num resumo, mapa ausente vale vazio e fatia zerada vale ausente (o contribuidor do lote, F6-T10.b).
    const comparar = (d: Documento) => (resumos.has(caminho) ? resumoComparavel(d) : d);
    if (!atual || !mesmoDocumento(comparar(semControle(atual)), comparar(esperado)))
      diferencas.push({
        caminho,
        atual,
        esperado,
        schemaVersao: resumos.has(caminho) ? SCHEMA_VERSAO_DO_RESUMO : SCHEMA_VERSAO_V2,
      });
  }
  return diferencas;
}

interface Gravador {
  readonly projeto: string;
  gravar(writes: unknown[], permitidos: Set<string>): Promise<{ status: number; json: any }>;
}

/** Grava os contadores recalculados, com pré-condição (`updateTime` lido, ou inexistente). */
export async function aplicarRecalculo(
  destino: Gravador,
  atualizacoes: ReadonlyMap<string, string>,
  diferencas: readonly DiferencaDoContador[],
  agora: Date = new Date(),
): Promise<number> {
  const em = instante(agora);
  const operacao = `Recalculo-${agora
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d+Z$/, 'Z')}`;
  const writes = diferencas.map((d) => {
    const dados: Documento = {
      atualizadoEm: em,
      ultimaOperacao: operacao,
      schemaVersao: d.schemaVersao,
      ...d.esperado,
    };
    const problemas = validarDocumentoV2(d.caminho, dados);
    if (problemas.length) throw new Error(`${d.caminho} recalculado não passa no esquema: ${problemas.join(' | ')}`);
    const updateTime = atualizacoes.get(d.caminho);
    return {
      update: {
        name: `projects/${destino.projeto}/databases/(default)/documents/${d.caminho}`,
        fields: codificarCampos(dados),
      },
      currentDocument: updateTime ? { updateTime } : { exists: false },
    };
  });
  const permitidos = new Set(writes.map((w) => w.update.name));
  for (const lote of emLotes(writes, 400)) {
    const r = await destino.gravar(lote, permitidos);
    if (r.status !== 200) throw new Error(`Um lote do recálculo foi recusado: HTTP ${r.status}.`);
  }
  return writes.length;
}
