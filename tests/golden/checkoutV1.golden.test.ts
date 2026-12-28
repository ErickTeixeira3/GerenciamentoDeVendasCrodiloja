// Golden master do `checkout@1` (F2-T09): recalcula cada venda da semente local com o motor do domínio e compara com
// o que está gravado. Este arquivo não tem dados: lê a semente na hora (`CRODILOJA_SEMENTE` ou
// `~/crodiloja-dados/seed/teste`) e grava o relatório com os valores em `~/crodiloja-dados/golden/`, fora do git.
// Sem a semente (no CI, por exemplo), o teste é pulado. Roda com `npm run test:golden`.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { bpDePercentual, centavosDeReais, type Ajuste, type Centavos } from '../../src/plataforma/dominio/dinheiro';
import { codigoCurto } from '../../src/plataforma/dominio/ids';
import { configDePagamentosDeLegado } from '../../scripts/migrations/lib/v1/pagamentos';
import { resolverPrecoUnitario } from '../../src/modulos/precificacao/publico/dominio';
import {
  itemPrecificavelDeProdutoV1,
  origemPrecoV1,
  regraDeLegado,
} from '../../scripts/migrations/lib/v1/precificacao';
import { promocaoDeLegado } from '../../scripts/migrations/lib/v1/promocoes';
import {
  calcularCheckoutV1,
  subtotalDoItem,
  type CampoDeDesconto,
  type ItemDoCarrinho,
} from '../../src/modulos/vendas/publico/dominio';
import { abrirSemente, pastaDosDados, sementePadrao } from '../../scripts/seed/lib/arquivos.mjs';
import { REGISTROS } from '../suporte/registros';

type Doc = Record<string, any>;

/** Valor no formato da API REST do Firestore → valor simples. */
function decodificar(v: any): any {
  if (v === null || v === undefined) return v;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return { seconds: Date.parse(v.timestampValue) / 1000 };
  if ('referenceValue' in v) return String(v.referenceValue).split('/').pop();
  if ('mapValue' in v) return campos(v.mapValue.fields ?? {});
  if ('arrayValue' in v) return (v.arrayValue.values ?? []).map(decodificar);
  throw new Error(`Valor desconhecido na semente: ${Object.keys(v).join(',')}`);
}
const campos = (f: Record<string, unknown>): Doc =>
  Object.fromEntries(Object.entries(f).map(([k, v]) => [k, decodificar(v)]));

const pasta = (() => {
  try {
    const p = sementePadrao();
    return fs.existsSync(path.join(p, 'manifesto.json')) ? p : null;
  } catch {
    return null;
  }
})();

interface Diferenca {
  venda: string;
  campo: string;
  gravado: unknown;
  recalculado: unknown;
}

const reais = (v: unknown): Centavos => centavosDeReais(Number(v) || 0);
const ajusteDoInput = (tipo: unknown, valor: unknown): Ajuste =>
  tipo === 'pct'
    ? { modo: 'percentual', bp: bpDePercentual(Number(valor) || 0) }
    : { modo: 'valor', centavos: reais(valor) };

describe.skipIf(pasta === null)('golden master: checkout@1 nas vendas da semente (F2-T09)', () => {
  it('recalcula cada venda e só aceita diferenças explicadas', () => {
    const { documentos } = abrirSemente(pasta as string) as {
      documentos: { caminho: string; fields?: Record<string, unknown> }[];
    };
    const da = (colecao: string): Doc[] =>
      documentos
        .filter((d) => d.caminho.startsWith(`${colecao}/`))
        .map((d): Doc => ({ id: d.caminho.split('/')[1] as string, ...campos(d.fields ?? {}) }));
    const vendas = da('Vendas');
    const regras = new Map(da('RegrasPreco').map((r) => [String(r.id), regraDeLegado(r)]));
    const produtos = new Map(da('Produtos').map((p) => [String(p.id), itemPrecificavelDeProdutoV1(p)]));
    const promocoes = da('Promocoes').map(promocaoDeLegado);

    const diferencas: Diferenca[] = [];
    const contagem = { vendas: 0, itens: 0, comAuditoria: 0, promocoesAplicariamHoje: 0, precoIgualAoDeHoje: 0 };
    const comparar = (venda: string, campo: string, gravado: unknown, recalculado: unknown) => {
      if (gravado !== recalculado) diferencas.push({ venda, campo, gravado, recalculado });
    };

    for (const v of vendas) {
      contagem.vendas++;
      const codigo = codigoCurto(v.id);
      const regra = v.regraPrecoId ? (regras.get(v.regraPrecoId) ?? null) : null;
      const itens: ItemDoCarrinho[] = (v.itens ?? []).map((i: Doc) => ({
        produtoId: String(i.produtoId ?? ''),
        nome: String(i.nome ?? ''),
        quantidade: Number(i.quantidade),
        preco: {
          precoUnitarioCentavos: reais(i.precoUnitario),
          precoTabelaCentavos: reais(i.precoOriginal ?? i.precoUnitario),
          origemPreco: origemPrecoV1(i.origemPreco),
          regraId: i.regraPrecoId ?? null,
          regraNome: i.regraPrecoNome ?? null,
        },
        precoCustoCentavos: reais(i.precoCusto),
        categoriaId: i.categoriaId || null,
        colecaoId: i.colecaoId || null,
      }));
      itens.forEach((item, n) => {
        contagem.itens++;
        const gravado = v.itens[n];
        comparar(codigo, `itens[${n}].subtotal`, reais(gravado.subtotal), subtotalDoItem(item));
        const produto = produtos.get(item.produtoId);
        if (produto && item.preco.origemPreco !== 'MANUAL') {
          const hoje = resolverPrecoUnitario(produto, regra, REGISTROS.elosDePreco);
          if (hoje.precoUnitarioCentavos === item.preco.precoUnitarioCentavos) contagem.precoIgualAoDeHoje++;
        }
      });

      const aud: Doc | undefined = v.auditoriaDesconto;
      if (aud) contagem.comAuditoria++;
      const editado = aud ? Boolean(aud.foiEditadoManualmente) : Number(v.desconto) > 0;
      const campo: CampoDeDesconto = {
        entrada: aud
          ? ajusteDoInput(aud.inputInformado?.tipo, aud.inputInformado?.valor)
          : ajusteDoInput('val', v.desconto),
        editado,
        automaticoAnterior: reais(0),
        modo: aud?.natureza === 'REGRA_ORIGEM' ? 'REGRA_ORIGEM' : editado ? 'MANUAL' : 'AUTO',
      };
      // A configuração de pagamento da época é a que a venda gravou (taxa e desconto da forma).
      const forma = String(v.formaPagamento || 'pix');
      const taxaCfg = v.taxaPagamentoConfig;
      const descCfg = aud?.descontoFormaPagamento;
      const pagamentos = configDePagamentosDeLegado({
        [forma]: {
          taxa: taxaCfg
            ? { ativo: true, tipo: taxaCfg.tipo, valor: taxaCfg.valor }
            : { ativo: false, tipo: 'pct', valor: 0 },
          desconto: descCfg
            ? { ativo: true, tipo: descCfg.tipo, valor: descCfg.valorConfigurado }
            : { ativo: false, tipo: 'pct', valor: 0 },
        },
      });
      const r = calcularCheckoutV1(
        itens,
        { origemId: v.origemId || v.eventoId || null, regra, promocoes, pagamentos, formaId: forma },
        campo,
      );
      if (!aud && r.promocoesCentavos > 0) contagem.promocoesAplicariamHoje++;
      comparar(codigo, 'subtotal', reais(v.subtotal), r.subtotalCentavos);
      comparar(codigo, 'desconto', reais(v.desconto), r.descontoCentavos);
      comparar(codigo, 'valorTotal', reais(v.valorTotal), r.totalCentavos);
      comparar(codigo, 'taxaPagamento', reais(v.taxaPagamento), r.taxaCentavos);
      comparar(codigo, 'comissao', reais(v.comissao), r.comissaoCentavos);
      if (v.valorLiquido !== undefined) comparar(codigo, 'valorLiquido', reais(v.valorLiquido), r.liquidoCentavos);
      if (aud) {
        comparar(codigo, 'natureza', aud.natureza, r.natureza);
        comparar(codigo, 'valorCalculadoAutomatico', reais(aud.valorCalculadoAutomatico), r.automaticoCentavos);
      }
    }

    const relatorio = { geradoEm: new Date().toISOString(), contagem, diferencas };
    const destino = path.join(pastaDosDados(), 'golden');
    fs.mkdirSync(destino, { recursive: true });
    fs.writeFileSync(path.join(destino, 'checkout-v1.json'), `${JSON.stringify(relatorio, null, 2)}\n`);
    const porCampo = diferencas.reduce<Record<string, number>>((t, d) => {
      const chave = d.campo.replace(/\[\d+\]/, '[]');
      return { ...t, [chave]: (t[chave] ?? 0) + 1 };
    }, {});
    console.info('golden master checkout@1:', JSON.stringify({ contagem, diferencasPorCampo: porCampo }));

    expect(diferencas).toEqual([]);
  });
});
