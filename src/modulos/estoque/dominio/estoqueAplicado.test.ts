import { describe, expect, it } from 'vitest';
import { quantidade, type Quantidade } from '@plataforma/dominio/quantidade';
import { criarTiposDeProdutoV1, type ProdutoParaBaixa } from '@modulos/catalogo/publico/dominio';
import { criarPoliticasDeLoteV1, planejarEstoqueAplicado, type LoteDisponivel } from './estoqueAplicado';

/** Os registros dos módulos donos, congelados como o app os monta (F14-T02.b). */
const TIPOS_DE_PRODUTO = criarTiposDeProdutoV1().congelar();
const POLITICAS_DE_LOTE = criarPoliticasDeLoteV1().congelar();

const q = quantidade;
const simples: ProdutoParaBaixa = { tipo: 'simples', controlaEstoque: true, componentes: [] };
const semTipo: ProdutoParaBaixa = { tipo: '', controlaEstoque: true, componentes: [] };
const servico: ProdutoParaBaixa = { tipo: 'simples', controlaEstoque: false, componentes: [] };
const semLote = {
  depositoId: 'loja',
  controlaLote: () => false,
  tipos: TIPOS_DE_PRODUTO,
  politicas: POLITICAS_DE_LOTE,
};

describe('estoqueAplicado (D-43, D-61; E-11 e E-13 preparadas)', () => {
  it('hoje: produto simples baixa a própria variante, sem lote; linhas da mesma variante se juntam', () => {
    expect(TIPOS_DE_PRODUTO.chaves()).toEqual(['simples']);
    expect(POLITICAS_DE_LOTE.chaves()).toEqual(['sem_lote']);
    const linhas = [
      { produto: simples, varianteId: 'v1', quantidade: q(2) },
      { produto: semTipo, varianteId: 'v2', quantidade: q(1) },
      { produto: simples, varianteId: 'v1', quantidade: q(3) },
      { produto: servico, varianteId: 'v3', quantidade: q(9) },
    ];
    expect(planejarEstoqueAplicado(linhas, semLote)).toEqual([
      { varianteId: 'v1', depositoId: 'loja', loteId: null, quantidade: 5 },
      { varianteId: 'v2', depositoId: 'loja', loteId: null, quantidade: 1 },
    ]);
  });

  it('um kit registrado só no teste baixa os componentes, sem mudar o planejamento', () => {
    const tipos = criarTiposDeProdutoV1().registrar('kit', {
      baixa: (produto, _varianteId, qtd) =>
        produto.componentes.map((c) => ({ varianteId: c.varianteId, quantidade: q(c.quantidade * qtd) })),
    });
    const kit: ProdutoParaBaixa = {
      tipo: 'kit',
      controlaEstoque: true,
      componentes: [
        { varianteId: 'anel', quantidade: q(1) },
        { varianteId: 'caixa', quantidade: q(2) },
      ],
    };
    const linhas = [
      { produto: kit, varianteId: 'kit-presente', quantidade: q(3) },
      { produto: simples, varianteId: 'anel', quantidade: q(1) },
    ];
    expect(planejarEstoqueAplicado(linhas, { ...semLote, tipos })).toEqual([
      { varianteId: 'anel', depositoId: 'loja', loteId: null, quantidade: 4 },
      { varianteId: 'caixa', depositoId: 'loja', loteId: null, quantidade: 6 },
    ]);
    expect(() => planejarEstoqueAplicado([{ produto: kit, varianteId: 'k', quantidade: q(1) }], semLote)).toThrow(
      /kit/,
    );
  });

  it('uma política FEFO de mentira reparte entre lotes só as variantes que controlam lote', () => {
    const fefo = {
      escolher: (pedido: Quantidade, lotes: readonly LoteDisponivel[]) => {
        const ordem = [...lotes].sort(
          (a, b) => (a.validade?.getTime() ?? Infinity) - (b.validade?.getTime() ?? Infinity),
        );
        const partes: { loteId: string | null; quantidade: Quantidade }[] = [];
        let falta: number = pedido;
        for (const lote of ordem) {
          if (falta <= 0) break;
          const tira = Math.min(falta, lote.disponivel);
          partes.push({ loteId: lote.loteId, quantidade: q(tira) });
          falta -= tira;
        }
        if (falta > 0) partes.push({ loteId: null, quantidade: q(falta) });
        return partes;
      },
    };
    const politicas = criarPoliticasDeLoteV1().registrar('fefo', fefo);
    const lotes: LoteDisponivel[] = [
      { loteId: 'L2', validade: new Date('2027-03-01'), disponivel: q(5) },
      { loteId: 'L1', validade: new Date('2027-01-01'), disponivel: q(2) },
    ];
    const contexto = {
      depositoId: 'loja',
      controlaLote: (v: string) => v === 'creme',
      lotesDisponiveis: (v: string) => (v === 'creme' ? lotes : []),
      politica: 'fefo',
      tipos: TIPOS_DE_PRODUTO,
      politicas,
    };
    const linhas = [
      { produto: simples, varianteId: 'creme', quantidade: q(4) },
      { produto: simples, varianteId: 'anel', quantidade: q(1) },
    ];
    expect(planejarEstoqueAplicado(linhas, contexto)).toEqual([
      { varianteId: 'creme', depositoId: 'loja', loteId: 'L1', quantidade: 2 },
      { varianteId: 'creme', depositoId: 'loja', loteId: 'L2', quantidade: 2 },
      { varianteId: 'anel', depositoId: 'loja', loteId: null, quantidade: 1 },
    ]);
    const semLotesCadastrados = {
      depositoId: 'loja',
      controlaLote: () => true,
      politica: 'fefo',
      tipos: TIPOS_DE_PRODUTO,
      politicas,
    };
    expect(planejarEstoqueAplicado(linhas.slice(0, 1), semLotesCadastrados)).toEqual([
      { varianteId: 'creme', depositoId: 'loja', loteId: null, quantidade: 4 },
    ]);
  });
});
