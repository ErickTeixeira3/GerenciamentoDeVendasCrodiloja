// Módulo de exemplo do teste de extensibilidade (F4-T08.d; D-62, D-63, D-73; DoD-27). Mostra que uma função nova entra
// só por pontos de extensão, sem editar `src/modulos/`: as partes de dados e de interface, uma ação, um recurso, uma
// coleção, um contribuidor do lote de venda, uma contribuição de slot, um assinante de eventos, uma fonte de alerta, um
// tipo de promoção, um relatório e um provedor das telas. Desde a F14-T02.f, tudo passa pela montagem do app: os
// registros pela raiz de composição (`registrarExtensoesDoExemplo`), a interface pela `montarInterfaceDoApp` e o
// provedor pelo registro do shell (`registrarProvedorDoExemplo`). Cada ponto de extensão novo ganha um caso aqui
// (plano §4.8).
import type { ContextoDosAlertas } from '@app/alertasDaSessao';
import type { RegistrosDeExtensao } from '@app/composicao';
import type { ProvedoresDoShell } from '@app/layout/provedoresDoShell';
import type { ComponenteDaSecao } from '@app/modulos.ui';
import type { EstrategiaDePromocao } from '@modulos/promocoes/publico/dominio';
import type { FonteDeAlerta } from '@plataforma/alertas/alertas';
import { centavos, dividirArredondando } from '@plataforma/dominio/dinheiro';
import { declararColecao } from '@plataforma/registros/colecoes';
import type { ModuloDadosDef, ModuloUiDef } from '@plataforma/registros/modulo';
import type { ComponenteDeSlot } from '@plataforma/ui/layout/Slots';

import { IconeDoExemplo, ProvedorDoExemplo, SlotDoExemplo, TelaDoExemplo } from './TelaDoExemplo';

/** A coleção do exemplo: um resumo por loja, atualizado no mesmo lote de cada venda. */
export const COLECAO_DE_RESUMOS = declararColecao('loja', 'ResumosDeExemplo', { dono: 'exemplo' });

export const DADOS_DO_EXEMPLO: ModuloDadosDef = {
  id: 'exemplo',
  dependeDe: ['vendas'],
  requerRecurso: 'exemplo',
  colecoes: [COLECAO_DE_RESUMOS],
  acoes: { 'exemplo.ver': { grupo: 'vendas.ver' } },
};

/** A parte de interface: o mesmo recurso da parte de dados, que as seções, as abas e o slot herdam ou repetem. */
export const UI_DO_EXEMPLO: ModuloUiDef<ComponenteDaSecao, ComponenteDeSlot> = {
  id: 'exemplo',
  requerRecurso: 'exemplo',
  secoes: [
    {
      id: 'exemplo',
      rotulo: 'exemplo.titulo',
      ordem: 90,
      icone: IconeDoExemplo,
      acoesQualquer: ['exemplo.ver'],
      Tela: TelaDoExemplo,
    },
  ],
  // F5-T05.a: uma aba nova numa seção de outro módulo, com sub-rota própria.
  abas: [
    {
      secao: 'produtos',
      sub: 'exemplo',
      ordem: 99,
      rotulo: 'exemplo.titulo',
      carregarTela: async () => Promise.resolve({ default: TelaDoExemplo }),
    },
  ],
  // F7-T08: uma contribuição para um slot de outro módulo, só com o recurso do plano ligado.
  contribuicoesDeSlot: [
    {
      slot: 'catalogo.produto.card',
      contribuicao: { id: 'exemplo.resumo', ordem: 99, componente: SlotDoExemplo, requerRecurso: 'exemplo' },
    },
  ],
};

/** Uma fonte de alerta (D-61): avisa quando os produtos ativos passam do número da configuração, só com o recurso. */
export const FONTE_DE_ALERTA: FonteDeAlerta<ContextoDosAlertas> = {
  requerRecurso: 'exemplo',
  avaliar: ({ configuracao, colecoes }) => {
    const { acimaDe } = configuracao['exemplo.produtos'] as { readonly acimaDe: number };
    const ativos = colecoes.produtos.filter((p) => !p.excluido).length;
    return ativos > acimaDe ? [{ nivel: 'info', mensagem: `${ativos} produtos no catálogo` }] : [];
  },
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

/**
 * O que o exemplo registra na raiz de composição (D-63, D-69, D-73): um contribuidor do lote, um assinante, uma fonte
 * de alerta, um tipo de promoção e um relatório. O contribuidor só cria e incrementa; o documento do resumo viria de um
 * inicializador do módulo (aqui, o teste o semeia).
 */
export function registrarExtensoesDoExemplo(recebidos: string[]) {
  return (r: RegistrosDeExtensao) => {
    r.contribuidoresDoLoteDeVenda.registrar('exemplo.resumo', {
      contribuir: ({ vendaId, operacao }, escritas) =>
        escritas.mesclar(
          { colecao: 'loja/ResumosDeExemplo', id: 'dia' },
          { vendas: 1, ultima: vendaId, ultimaOperacao: operacao },
        ),
    });
    r.assinantesDeEventos.registrar('exemplo.aviso', {
      tipos: ['VendaRegistrada'],
      reagir: (evento) => recebidos.push(evento.agregadoId),
    });
    r.fontesDeAlerta.registrar('exemplo.produtos', FONTE_DE_ALERTA);
    r.estrategiasDePromocao.registrar('exemplo.leveNPagueMenosUm', LEVE_N_PAGUE_MENOS_UM);
    // E-14 / F9-T02: um relatório customizado, com a permissão de uma ação do próprio módulo (conferida na montagem).
    r.relatorios.registrar('exemplo.margemPorLoja', {
      id: 'exemplo.margemPorLoja',
      titulo: 'Margem por loja',
      escopo: 'empresa',
      permissao: 'exemplo.ver',
      fonte: 'resumos',
      requerRecurso: 'exemplo',
    });
  };
}

/** O provedor das telas do exemplo no shell (F14-T02.e), registrado sem editar o `AppShell`. */
export function registrarProvedorDoExemplo(r: ProvedoresDoShell): void {
  r.registrar('exemplo', { Provedor: ProvedorDoExemplo });
}
