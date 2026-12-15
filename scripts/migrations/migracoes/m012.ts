// M012 (F6-T04; plano §6.3; D-13, D-29, D-36, D-75, S-12; R-0012): as vendas da raiz viram vendas v2 legadas
// (`legado: true`, `versaoMotor: checkout@1`), com o custo gravado em `VendasCustos`. A verificação confere cada venda
// com a da raiz e com o `checkout@1` (`lib/checkoutLegado.ts`).
import { contagemDaColecao, documentosDaEntidade, nomeV2, type DocV2, type Migracao } from '../lib/comuns';
import type { ContextoDaMigracao } from '../lib/contexto';
import { vendaV2, type Contadores, type Referencias } from '../lib/vendaLegada';
import { depositoPadrao } from './m001m002';

export function referenciasDasVendas(ctx: ContextoDaMigracao): Referencias {
  const nomes = (chave: string, padrao: string) =>
    new Map(ctx.docs(chave).map((d) => [d.id, nomeV2(padrao, d.dados['nome'], d.dados['Nome'])]));
  return {
    categorias: nomes('empresa/Categorias', 'Sem nome'),
    colecoes: nomes('empresa/Colecoes', 'Sem nome'),
    depositos: nomes('empresa/Depositos', 'Depósito sem nome'),
    padraoId: depositoPadrao(ctx, []),
  };
}

export const M012: Migracao = {
  id: 'M012',
  descricao: 'Vendas v2 legadas (checkout@1), com o custo gravado em VendasCustos',
  dependeDe: ['M001', 'M004', 'M005', 'M006', 'M009', 'M010', 'M011'],
  gerar(ctx) {
    const avisos: string[] = [];
    const refs = referenciasDasVendas(ctx);
    const c: Contadores = {
      depositoPadrao: 0,
      vendedorDesconhecido: 0,
      semAuditoria: 0,
      ajusteReconstruidoComoLegado: 0,
    };
    const documentos: DocV2[] = [];
    const vendas = ctx.docs('loja/Vendas');
    for (const v of vendas) {
      const r = vendaV2(ctx, v, refs, c);
      if ('erro' in r) {
        avisos.push(`${r.erro} Não é migrada.`);
        continue;
      }
      documentos.push(
        ...documentosDaEntidade(ctx, {
          chave: 'loja/Vendas',
          id: v.id,
          dados: r.venda,
          origemNaRaiz: `${ctx.naRaiz.colecao('loja/Vendas')}/${v.id}`,
        }),
        { caminho: ctx.v2.documento('loja/VendasCustos', v.id), dados: r.custo },
      );
    }
    if (c.depositoPadrao) avisos.push(`${c.depositoPadrao} venda(s) sem depósito recebem o depósito padrão (D-36).`);
    if (c.semAuditoria) avisos.push(`${c.semAuditoria} venda(s) com desconto e sem auditoria: ajuste LEGADO (R-0012).`);
    if (c.ajusteReconstruidoComoLegado)
      avisos.push(`${c.ajusteReconstruidoComoLegado} venda(s) com a auditoria do desconto incoerente: ajuste LEGADO.`);
    if (c.vendedorDesconhecido)
      avisos.push(`${c.vendedorDesconhecido} venda(s) sem vendedor conhecido: vendedorUid = migracao (S-12).`);
    return {
      documentos,
      avisos,
      contagens: [
        contagemDaColecao(ctx, 'Vendas', vendas.length, documentos, 'loja/Vendas'),
        contagemDaColecao(ctx, 'Vendas → VendasCustos', vendas.length, documentos, 'loja/VendasCustos'),
      ],
    };
  },
};
