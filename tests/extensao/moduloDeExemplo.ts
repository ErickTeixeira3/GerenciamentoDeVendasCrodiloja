// Módulo de exemplo do teste de extensibilidade (F4-T08.d; D-62, D-63, D-73; DoD-27). Mostra que uma função nova entra
// só por pontos de extensão, sem editar `src/modulos/`: as partes de dados e de interface, uma ação, um recurso, uma
// coleção, um contribuidor do lote de venda, uma contribuição de slot, um assinante de eventos, uma fonte de alerta e
// um tipo de promoção. Cada ponto de extensão
// novo ganha um caso aqui (plano §4.8).
import type { RegistrosDeExtensao } from '@app/composicao';
import type { EstrategiaDePromocao } from '@modulos/promocoes/publico/dominio';
import type { FonteDeAlerta } from '@plataforma/alertas/alertas';
import { centavos, dividirArredondando } from '@plataforma/dominio/dinheiro';
import type { ComponenteDaSecao } from '@app/modulos.ui';
import { declararColecao } from '@plataforma/registros/colecoes';
import type { ModuloDadosDef, ModuloUiDef } from '@plataforma/registros/modulo';
import type { Contribuicao } from '@plataforma/registros/slots';

import { IconeDoExemplo, TelaDoExemplo } from './TelaDoExemplo';

/** A coleção do exemplo: um resumo por loja, atualizado no mesmo lote de cada venda. */
export const COLECAO_DE_RESUMOS = declararColecao('loja', 'ResumosDeExemplo', { dono: 'exemplo' });

export const DADOS_DO_EXEMPLO: ModuloDadosDef = {
  id: 'exemplo',
  dependeDe: ['vendas'],
  requerRecurso: 'exemplo',
  colecoes: [COLECAO_DE_RESUMOS],
  acoes: { 'exemplo.ver': { grupo: 'vendas.ver' } },
};

export const UI_DO_EXEMPLO: ModuloUiDef<ComponenteDaSecao> = {
  id: 'exemplo',
  secoes: [
    { id: 'exemplo', aba: 'exemplo', rotulo: 'exemplo.titulo', ordem: 90, icone: IconeDoExemplo, Tela: TelaDoExemplo },
  ],
  // F5-T05.a: uma aba nova numa seção de outro módulo, com sub-rota própria.
  abas: [
    {
      secao: 'produtos',
      sub: 'exemplo',
      ordem: 99,
      rotulo: 'exemplo.titulo',
      carregarTela: async () => ({ default: TelaDoExemplo }),
    },
  ],
};

/** Uma contribuição para um slot de outro módulo, só com o recurso do plano ligado. */
export const CONTRIBUICAO_DE_SLOT: Contribuicao<string> = {
  id: 'exemplo.resumo',
  ordem: 50,
  componente: 'ResumoNoCard',
  requerRecurso: 'exemplo',
};

/**
 * O que o exemplo registra na raiz de composição: um contribuidor do lote e um assinante (D-63, D-69). O contribuidor
 * só cria e incrementa; o documento do resumo viria de um inicializador do módulo (aqui, o teste o semeia).
 */
export function registrarExtensoesDoExemplo(recebidos: string[]) {
  return (r: RegistrosDeExtensao) => {
    r.contribuidoresDoLoteDeVenda.registrar('exemplo.resumo', {
      contribuir: (evento, escritas) =>
        escritas.incrementar(
          { colecao: 'loja/ResumosDeExemplo', id: 'dia' },
          { vendas: 1 },
          { ultima: evento.agregadoId },
        ),
    });
    r.assinantesDeEventos.registrar('exemplo.aviso', {
      tipos: ['VendaRegistrada'],
      reagir: (evento) => recebidos.push(evento.agregadoId),
    });
  };
}

/** Uma fonte de alerta (D-61): avisa quando o resumo do dia passa de um número de vendas, só com o recurso ligado. */
export const FONTE_DE_ALERTA: FonteDeAlerta<{ vendasDoDia: number }> = {
  requerRecurso: 'exemplo',
  avaliar: ({ vendasDoDia }) => (vendasDoDia >= 100 ? [{ nivel: 'info', mensagem: `${vendasDoDia} vendas hoje` }] : []),
};

/** Um tipo de promoção novo, "leve N, pague N − 1": a cada N itens, um sai de graça pelo preço médio. */
export const LEVE_N_PAGUE_MENOS_UM: EstrategiaDePromocao = {
  calcular({ quantidade, subtotalCentavos, quantidadeMinima }) {
    const multiplicador = Math.floor(quantidade / quantidadeMinima);
    return {
      descontoCentavos: centavos(dividirArredondando(subtotalCentavos * multiplicador, quantidade)),
      multiplicador,
    };
  },
  descreverCondicao: (n) => `Leve ${n}, pague ${n - 1}`,
};
