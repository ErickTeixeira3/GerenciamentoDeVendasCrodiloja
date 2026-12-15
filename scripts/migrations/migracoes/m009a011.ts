// M009 a M011 (F6-T04; plano §6.3; M4, M5, D-37, D-75; REGRA-32): regras de preço (id = origem), promoções (escopo
// sem o sentinela `['todas']`) e formas de pagamento (fim do formato misturado), cada uma com `Versoes/1`.
import { configDePagamentosDeLegado } from '@modulos/pagamentos/publico/dominio';
import { regraDeLegado } from '@modulos/precificacao/publico/dominio';
import { promocaoDeLegado } from '@modulos/promocoes/publico/dominio';
import type { Ajuste } from '@plataforma/dominio/dinheiro';
import {
  contagemDaColecao,
  documentosDaEntidade,
  ehInstante,
  nomeV2,
  textoV1,
  type DocV2,
  type Migracao,
} from '../lib/comuns';
import type { DocDaRaiz } from '../lib/contexto';
import type { Documento } from '../lib/valores';
import { metadadosComExclusao } from './m003a005';

const ajusteV2 = (a: Ajuste | null): Documento | null =>
  a === null
    ? null
    : a.modo === 'percentual'
      ? { modo: 'percentual', bp: a.bp }
      : { modo: 'valor', centavos: a.centavos };

const instanteMs = (v: unknown): number => (ehInstante(v) ? v.ms() : 0);

export const M009: Migracao = {
  id: 'M009',
  descricao: 'Regras de preço: id = origemId (M4), centavos e Versoes/1',
  dependeDe: ['M004'],
  gerar(ctx) {
    const avisos: string[] = [];
    const origens = new Set(ctx.docs('loja/Origens').map((o) => o.id));
    const regras = ctx.docs('loja/RegrasPreco');
    const porOrigem = new Map<string, DocDaRaiz>();
    for (const r of regras) {
      const origemId = textoV1(r.dados['origemId'], r.dados['eventoId']);
      if (!origemId) {
        avisos.push(`Regra ${r.id} sem origem: não é migrada.`);
        continue;
      }
      if (!origens.has(origemId)) avisos.push(`Regra ${r.id}: a origem ${origemId} não existe (referência órfã).`);
      const atual = porOrigem.get(origemId);
      if (atual) {
        const nova = instanteMs(r.dados['atualizadoEm']) > instanteMs(atual.dados['atualizadoEm']) ? r : atual;
        const fora = nova === r ? atual : r;
        avisos.push(`Origem ${origemId} tem mais de uma regra: fica a ${nova.id}; a ${fora.id} não é migrada (M4).`);
        porOrigem.set(origemId, nova);
      } else {
        porOrigem.set(origemId, r);
      }
    }
    const documentos: DocV2[] = [];
    for (const [origemId, r] of porOrigem) {
      const regra = regraDeLegado(r.dados);
      const nome = nomeV2(
        `Regra - ${textoV1(r.dados['origemNome'], r.dados['eventoNome']) || origemId}`,
        r.dados['nomeRegra'],
        r.dados['nome'],
      );
      documentos.push(
        ...documentosDaEntidade(ctx, {
          chave: 'loja/RegrasPreco',
          id: origemId,
          origemNaRaiz: `${ctx.naRaiz.colecao('loja/RegrasPreco')}/${r.id}`,
          dados: {
            ...metadadosComExclusao(ctx, r.dados),
            nome,
            ativo: regra.ativo,
            comissao: ajusteV2(regra.comissao),
            descontoPadrao: ajusteV2(regra.descontoPadrao),
            precosPorCategoriaCentavos: { ...regra.precosPorCategoria },
            precosPorColecaoCentavos: { ...regra.precosPorColecao },
            precosPorProdutoCentavos: { ...regra.precosPorProduto },
          },
        }),
      );
    }
    if (regras.some((r) => r.id !== textoV1(r.dados['origemId'], r.dados['eventoId'])))
      avisos.push('O id antigo das regras (idLegado) fica só na auditoria da migração: o esquema v2 não tem o campo.');
    return {
      documentos,
      avisos,
      contagens: [contagemDaColecao(ctx, 'RegrasPreco', regras.length, documentos, 'loja/RegrasPreco')],
    };
  },
};

export const M010: Migracao = {
  id: 'M010',
  descricao: 'Promoções: desconto como Ajuste, escopo, tipo, ordem e Versoes/1 (D-37)',
  dependeDe: ['M004'],
  gerar(ctx) {
    const avisos: string[] = [];
    const promocoes = [...ctx.docs('empresa/Promocoes')].sort(
      (a, b) => instanteMs(a.dados['criadoEm']) - instanteMs(b.dados['criadoEm']) || a.id.localeCompare(b.id),
    );
    const documentos = promocoes.flatMap((p, ordem) => {
      const promo = promocaoDeLegado({ ...p.dados, id: p.id });
      if (promo.origemIds === null && Array.isArray(p.dados['origemIds']) && p.dados['origemIds'].length)
        avisos.push(`Promoção ${p.id}: origens "todas" viram escopo.origemIds = null.`);
      return documentosDaEntidade(ctx, {
        chave: 'empresa/Promocoes',
        id: p.id,
        origemNaRaiz: `${ctx.naRaiz.colecao('empresa/Promocoes')}/${p.id}`,
        dados: {
          ...metadadosComExclusao(ctx, p.dados),
          nome: nomeV2('Promoção sem nome', promo.nome),
          ativo: promo.ativo,
          tipo: 'quantidade',
          tipoAlvo: promo.tipoAlvo,
          alvoIds: [...promo.alvoIds],
          quantidadeMinima: promo.quantidadeMinima,
          modoAplicacao: promo.modoAplicacao,
          desconto: ajusteV2(promo.desconto),
          escopo: { lojaIds: null, origemIds: promo.origemIds ? [...promo.origemIds] : null },
          ordem,
        },
      });
    });
    return {
      documentos,
      avisos,
      contagens: [contagemDaColecao(ctx, 'Promocoes', promocoes.length, documentos, 'empresa/Promocoes')],
    };
  },
};

const ajusteAtivavel = (a: { readonly ativo: boolean; readonly ajuste: Ajuste }): Documento => ({
  ativo: a.ativo,
  ...(ajusteV2(a.ajuste) as Documento),
});

export const M011: Migracao = {
  id: 'M011',
  descricao: 'Formas de pagamento: esquema v2 (fim do formato misturado, M5) e Versoes/1',
  dependeDe: [],
  gerar(ctx) {
    const avisos: string[] = [];
    const doc = ctx.documento('loja/Configuracoes/formasPagamento');
    if (!doc) avisos.push('A raiz não tem a configuração das formas: todas ficam habilitadas, sem taxa nem desconto.');
    const config = configDePagamentosDeLegado(doc?.dados ?? {});
    const metodos = Object.fromEntries(
      Object.entries(config).map(([forma, c]) => [
        forma,
        { habilitado: true, taxa: ajusteAtivavel(c.taxa), desconto: ajusteAtivavel(c.desconto) },
      ]),
    );
    const documentos = documentosDaEntidade(ctx, {
      chave: 'loja/Configuracoes/formasPagamento',
      id: 'formasPagamento',
      origemNaRaiz: ctx.naRaiz.documento('loja/Configuracoes/formasPagamento'),
      dados: { ...metadadosComExclusao(ctx, doc?.dados ?? {}), metodos },
    });
    return {
      documentos,
      avisos,
      contagens: doc ? [{ rotulo: 'Configuracoes/formasPagamento', raiz: 1, empresa: 1 }] : [],
    };
  },
};
