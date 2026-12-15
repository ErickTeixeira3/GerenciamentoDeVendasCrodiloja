// M008 (F6-T04; plano §6.3; D-35, D-43, D-75; A2): o estoque v2, um contador por depósito (`Estoques/{depositoId}`),
// com um movimento INVENTARIO para cada par (produto, depósito). O ponto de partida é a conferência física (F6-T03),
// quando ela vem em `--contagem`; os movimentos e as vendas registrados depois dela entram por cima, como movimentos
// MIGRACAO. Sem a contagem (ensaios), o inventário é o saldo que o sistema mostra hoje em cada depósito
// (`consultarEstoqueV1`, o "efetivo"). Os depósitos de teste ficam zerados (D-35).
import { consultarEstoqueV1, estoqueDoProdutoDeLegado } from '@modulos/estoque/publico/dominio';
import { normalizarParaBusca } from '@plataforma/dominio/texto';
import { SCHEMA_VERSAO_V2 } from '@plataforma/infra/esquemas/base';
import {
  ATOR_DA_MIGRACAO,
  auditoriaDeOperacao,
  ehInstante,
  idDeReferencia,
  type DocV2,
  type Migracao,
} from '../lib/comuns';
import type { ContextoDaMigracao } from '../lib/contexto';
import type { Documento, Instante } from '../lib/valores';
import { depositoPadrao } from './m001m002';

export const OPERACAO_DO_INVENTARIO = 'Migracao-M008-1';

type Par = `${string}|${string}`;
const par = (produtoId: string, depositoId: string): Par => `${produtoId}|${depositoId}`;

interface Ajuste {
  readonly produtoId: string;
  readonly depositoId: string;
  readonly delta: number;
  readonly motivo: string;
  readonly refId: string;
  readonly em: Instante;
}

/** Ids dos depósitos de teste da configuração da empresa (pelo nome, D-35). */
export function depositosDeTeste(ctx: ContextoDaMigracao): Set<string> {
  const nomes = new Set(ctx.empresa.dadosDeTeste.depositos.map(normalizarParaBusca));
  return new Set(
    ctx
      .docs('empresa/Depositos')
      .filter((d) => nomes.has(normalizarParaBusca(String(d.dados['nome'] ?? d.dados['Nome'] ?? ''))))
      .map((d) => d.id),
  );
}

/** O saldo que o sistema mostra hoje em cada depósito (A2 incluído): o inventário sem conferência física. */
function inventarioDoSistema(ctx: ContextoDaMigracao, padraoId: string | null, avisos: string[]): Map<Par, number> {
  const saldos = new Map<Par, number>();
  const depositos = ctx.docs('empresa/Depositos').map((d) => d.id);
  let diferentes = 0;
  for (const p of ctx.docs('empresa/Produtos')) {
    const estoque = estoqueDoProdutoDeLegado(p.dados);
    let soma = 0;
    for (const depositoId of depositos) {
      const bruto = consultarEstoqueV1(estoque, depositoId, padraoId);
      const saldo = Math.round(bruto);
      if (saldo !== bruto) avisos.push(`Produto ${p.id}, depósito ${depositoId}: saldo ${bruto} arredondado.`);
      soma += saldo;
      if (saldo !== 0) saldos.set(par(p.id, depositoId), saldo);
    }
    if (soma !== estoque.legado) diferentes++;
  }
  avisos.push(
    'Sem conferência física (--contagem): o inventário é o saldo que o sistema mostra hoje em cada depósito.',
    `${diferentes} produto(s) com o total legado (estoque) diferente da soma dos depósitos (A2): vale a soma.`,
  );
  return saldos;
}

/** Vendas e logs de estoque registrados depois da contagem (D-75), para aplicar por cima dela. */
function ajustesDepoisDaContagem(
  ctx: ContextoDaMigracao,
  contadaEm: Instante,
  padraoId: string | null,
  avisos: string[],
): Ajuste[] {
  const depois = (v: unknown): v is Instante => ehInstante(v) && v.ms() > contadaEm.ms();
  const ajustes: Ajuste[] = [];
  let editadas = 0;
  for (const v of ctx.docs('loja/Vendas')) {
    const d = v.dados;
    const depositoId = idDeReferencia(d['depositoId']) ?? padraoId;
    if (!depositoId) continue;
    const cancelada = Boolean(d['cancelada'] || d['excluido']);
    const criadaDepois = depois(d['criadoEm']);
    const canceladaDepois = cancelada && depois(d['excluidoEm'] ?? d['atualizadoEm']);
    if (!criadaDepois && depois(d['atualizadoEm']) && !cancelada) editadas++;
    // Criada depois e ativa: baixa. Criada antes e cancelada depois: devolve. Criada e cancelada depois: nada.
    const sinal = criadaDepois && !cancelada ? -1 : !criadaDepois && canceladaDepois ? 1 : 0;
    if (!sinal) continue;
    for (const i of (d['itens'] as Documento[] | undefined) ?? []) {
      const produtoId = idDeReferencia(i['produtoId']);
      const qtd = Number(i['quantidade']) || 0;
      if (!produtoId || !qtd) continue;
      ajustes.push({
        produtoId,
        depositoId,
        delta: sinal * qtd,
        motivo: sinal < 0 ? 'Venda depois da contagem' : 'Cancelamento depois da contagem',
        refId: v.id,
        em: (sinal < 0 ? d['criadoEm'] : (d['excluidoEm'] ?? d['atualizadoEm'])) as Instante,
      });
    }
  }
  if (editadas) avisos.push(`${editadas} venda(s) editada(s) depois da contagem: a edição não é reaplicada.`);
  for (const p of ctx.docs('empresa/Produtos')) {
    const logs = (p.dados['historicoLogs'] as Documento[] | undefined) ?? [];
    logs.forEach((log, n) => {
      const em = typeof log['em'] === 'string' ? Date.parse(log['em']) : Number.NaN;
      if (!(em > contadaEm.ms())) return;
      const alt = (log['alteracoes'] as Documento | undefined) ?? {};
      const delta =
        log['acao'] === 'REPOSICAO_LOTE'
          ? Number(alt['quantidadeAdicionada'])
          : log['acao'] === 'AJUSTE_ESTOQUE'
            ? Number(alt['delta'])
            : 0;
      const depositoId = idDeReferencia(alt['depositoId']) ?? padraoId;
      if (!delta || !depositoId) return;
      ajustes.push({
        produtoId: p.id,
        depositoId,
        delta,
        motivo: `${String(log['acao'])} depois da contagem`,
        refId: `${p.id}-log-${n + 1}`,
        em: contadaEm,
      });
    });
  }
  return ajustes;
}

export const M008: Migracao = {
  id: 'M008',
  descricao: 'Estoque: Estoques/{depositoId} e um movimento INVENTARIO por produto e depósito (base: F6-T03)',
  dependeDe: ['M005', 'M006'],
  gerar(ctx) {
    const avisos: string[] = [];
    const { lojaId } = ctx.empresa;
    const padraoId = depositoPadrao(ctx, []);
    const teste = depositosDeTeste(ctx);
    const depositos = ctx.docs('empresa/Depositos');
    const excluidos = new Set(depositos.filter((d) => d.dados['excluido']).map((d) => d.id));
    const contagem = ctx.contagem;
    const inicial = new Map<Par, number>();
    if (contagem) {
      for (const i of contagem.itens) inicial.set(par(i.produtoId, i.depositoId), Math.round(i.quantidade));
    } else {
      for (const [k, v] of inventarioDoSistema(ctx, padraoId, avisos)) inicial.set(k, v);
    }
    const ajustes = contagem ? ajustesDepoisDaContagem(ctx, contagem.contadaEm, padraoId, avisos) : [];

    // Depósitos de teste e excluídos ficam zerados (D-35; invariante 2).
    let zeradas = 0;
    for (const [k, v] of inicial) {
      const depositoId = k.split('|')[1] as string;
      if (teste.has(depositoId) || excluidos.has(depositoId)) {
        zeradas += v;
        inicial.delete(k);
      }
    }
    if (zeradas) avisos.push(`${zeradas} unidade(s) dos depósitos de teste ou excluídos ficam zeradas (D-35).`);
    const validos = ajustes.filter((a) => !teste.has(a.depositoId) && !excluidos.has(a.depositoId));

    const registradoEm = contagem?.contadaEm ?? ctx.raiz.lidaEm;
    const documentos: DocV2[] = [];
    const movimento = (id: string, m: Omit<Ajuste, 'refId'> & { tipo: string; refId: string }) =>
      documentos.push({
        caminho: ctx.v2.documento('empresa/MovimentosEstoque', id),
        dados: {
          uid: ATOR_DA_MIGRACAO,
          em: ctx.raiz.lidaEm,
          schemaVersao: SCHEMA_VERSAO_V2,
          produtoId: m.produtoId,
          varianteId: m.produtoId,
          depositoId: m.depositoId,
          loteId: null,
          lojaId,
          delta: m.delta,
          tipo: m.tipo,
          motivo: m.motivo,
          refId: m.refId,
          registradoEm: m.em,
        },
      });
    const saldos = new Map<string, Record<string, number>>(depositos.map((d) => [d.id, {}]));
    const somar = (produtoId: string, depositoId: string, delta: number) => {
      const s = saldos.get(depositoId) ?? {};
      s[produtoId] = (s[produtoId] ?? 0) + delta;
      saldos.set(depositoId, s);
    };
    for (const [k, delta] of inicial) {
      const [produtoId, depositoId] = k.split('|') as [string, string];
      movimento(`M008-${depositoId}-${produtoId}`, {
        produtoId,
        depositoId,
        delta,
        tipo: 'INVENTARIO',
        motivo: contagem ? 'Conferência física (F6-T03)' : 'Saldo do sistema na migração (sem conferência física)',
        refId: 'M008',
        em: registradoEm,
      });
      somar(produtoId, depositoId, delta);
    }
    validos.forEach((a, n) => {
      movimento(`M008-ajuste-${n + 1}`, { ...a, tipo: 'MIGRACAO' });
      somar(a.produtoId, a.depositoId, a.delta);
    });
    if (validos.length) avisos.push(`${validos.length} movimento(s) depois da contagem aplicados por cima dela.`);

    let unidades = 0;
    for (const [depositoId, porProduto] of saldos) {
      const porVariante = Object.fromEntries(Object.entries(porProduto).filter(([, v]) => v !== 0));
      unidades += Object.values(porVariante).reduce((t, v) => t + v, 0);
      documentos.push({
        caminho: ctx.v2.documento('empresa/Estoques', depositoId),
        dados: {
          atualizadoEm: ctx.raiz.lidaEm,
          ultimaOperacao: OPERACAO_DO_INVENTARIO,
          schemaVersao: SCHEMA_VERSAO_V2,
          porVariante,
          porLote: {},
          lojaIds: [lojaId],
        },
      });
    }
    documentos.push(
      auditoriaDeOperacao(ctx, {
        entidade: 'Migracao',
        entidadeId: 'M008',
        lojaId: null,
        versao: 1,
        acao: 'INVENTARIO',
        resumo: contagem
          ? `Inventário da conferência física de ${contagem.contadaEm.iso()}, com ${validos.length} ajuste(s) por cima.`
          : 'Inventário pelo saldo do sistema na migração, sem conferência física.',
        em: ctx.raiz.lidaEm,
      }),
    );
    const esperado = [...inicial.values()].reduce((t, v) => t + v, 0) + validos.reduce((t, a) => t + a.delta, 0);
    return {
      documentos,
      avisos,
      contagens: [
        { rotulo: 'Depositos → Estoques', raiz: depositos.length, empresa: saldos.size },
        { rotulo: 'Unidades (inventário + ajustes) → Estoques', raiz: esperado, empresa: unidades },
      ],
    };
  },
};
