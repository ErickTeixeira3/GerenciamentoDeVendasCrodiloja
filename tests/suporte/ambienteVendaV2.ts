// Ambiente em memória reutilizável para testar `registrarVendaV2` nos testes de extensão (F6-T09.b).
import { criarPoliticasDeLoteV1, type LoteDisponivel } from '@modulos/estoque/publico/dominio';
import { criarContribuidorDoResumo } from '@modulos/relatorios/publico/aplicacao';
import { criarRegistroDeContribuidoresDoLoteV2, type DependenciasDeVendasV2 } from '@modulos/vendas/publico/aplicacao';
import { vendaParaDocumentoV2 } from '@modulos/vendas/publico/infra';
import { diaNoFuso } from '@plataforma/dominio/datas';
import { quantidade, type Quantidade } from '@plataforma/dominio/quantidade';
import { criarRegistroDeAssinantes } from '@plataforma/eventos/registros';
import { criarGeradorSequencial, criarRelogioManual } from '@plataforma/infra/adaptadores';
import { criarContadorDeUsoV2 } from '@plataforma/infra/contadorDeUso';
import { criarContadoresV2, criarEntidadesV2 } from '@plataforma/infra/repositorioBaseV2';
import { criarBancoEmMemoria, criarUnidadeDeTrabalhoEmMemoria } from '@plataforma/infra/unidadeDeTrabalho/memoria';
import { criarRegistroDeColecoes, declararColecao } from '@plataforma/registros/colecoes';
import { criarCaminhos } from '@plataforma/tenancy/caminhos';

export function criarAmbienteVendaV2(extras: Partial<Pick<DependenciasDeVendasV2, 'tipos' | 'lotes'>> = {}) {
  const colecoes = criarRegistroDeColecoes([
    declararColecao('empresa', 'Auditoria', { dono: 'plataforma' }),
    declararColecao('empresa', 'Uso', { dono: 'plataforma', documento: 'atual' }),
    declararColecao('empresa', 'Uso', { dono: 'plataforma' }),
    declararColecao('empresa', 'Estoques', { dono: 'estoque' }),
    declararColecao('loja', 'Vendas', { dono: 'vendas' }),
    declararColecao('loja', 'Resumos', { dono: 'relatorios' }),
  ]);
  const agora = new Date('2026-12-15T15:00:00Z');
  const banco = criarBancoEmMemoria(criarRelogioManual(agora));
  const ut = criarUnidadeDeTrabalhoEmMemoria(
    banco,
    criarCaminhos({ tipo: 'empresas' }, { empresaId: 'emp1', lojaId: 'loja1' }, colecoes),
  );
  const gerador = criarGeradorSequencial();
  const entidades = criarEntidadesV2(
    'loja/Vendas',
    {
      leitor: {
        ouvirColecao: () => () => undefined,
        ouvirDocumento: () => () => undefined,
        lerDoCache: async () => null,
        lerDocumento: async () => null,
        lerColecaoDoCache: async () => [],
      },
      geradorDeId: gerador,
      uid: () => 'u1',
      appVersao: '1.0.0',
      auditoria: 'empresa/Auditoria',
    },
    { entidade: 'Venda', versionada: false, lojaId: 'loja1' },
  );
  const contribuidores = criarRegistroDeContribuidoresDoLoteV2().registrar(
    'relatorios.resumo',
    criarContribuidorDoResumo({ resumos: criarContadoresV2('loja/Resumos'), fusoHorario: 'America/Sao_Paulo' }),
  );
  const deps: DependenciasDeVendasV2 = {
    unidadeDeTrabalho: ut,
    relogio: criarRelogioManual(agora),
    uid: () => 'u1',
    diaDe: (em) => diaNoFuso(em, 'America/Sao_Paulo'),
    vendas: {
      novoId: () => gerador.novoId(),
      criar: (e, id, v, a) => entidades.criar(e, vendaParaDocumentoV2(v), a, id),
      ler: async () => null,
      editar: (e, _id, _l, nova, a) => entidades.criar(e, vendaParaDocumentoV2(nova), a),
    },
    estoques: criarContadoresV2('empresa/Estoques'),
    contadorDeUso: criarContadorDeUsoV2({
      usoAtual: criarContadoresV2('empresa/Uso/atual'),
      usoDoMes: criarContadoresV2('empresa/Uso'),
      fusoHorario: 'America/Sao_Paulo',
    }),
    contribuidores,
    assinantes: criarRegistroDeAssinantes(),
    aoFalharAssinante: () => undefined,
    ...extras,
  };
  return { banco, deps };
}

export const POLITICA_FEFO_TESTE = {
  escolher: (pedido: Quantidade, lotes: readonly LoteDisponivel[]) => {
    let falta: number = pedido;
    const out: { loteId: string | null; quantidade: Quantidade }[] = [];
    const ordenados = [...lotes].sort(
      (a, b) => (a.validade?.getTime() ?? Infinity) - (b.validade?.getTime() ?? Infinity),
    );
    for (const l of ordenados) {
      if (falta <= 0) break;
      const tira = Math.min(falta, l.disponivel);
      out.push({ loteId: l.loteId, quantidade: quantidade(tira) });
      falta -= tira;
    }
    return out;
  },
};

export function politicasFefoTeste() {
  return criarPoliticasDeLoteV1().registrar('fefo', POLITICA_FEFO_TESTE);
}
