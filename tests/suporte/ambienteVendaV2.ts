// Ambiente em memória reutilizável para testar `registrarVendaV2`, `editarVendaV2` e `cancelarVendaV2` nos testes de
// extensão (F6-T09.b, F7-T05).
import { criarPoliticasDeLoteV1, type LoteDisponivel } from '@modulos/estoque/publico/dominio';
import { criarContribuidorDoResumo } from '@modulos/relatorios/publico/aplicacao';
import {
  criarRegistroDeContribuidoresDoLoteV2,
  type ContribuidorDoLoteDeVendaV2,
  type DependenciasDeVendasV2,
} from '@modulos/vendas/publico/aplicacao';
import { camposAlteradosDaVendaV2, vendaDeDocumentoV2, vendaParaDocumentoV2 } from '@modulos/vendas/publico/infra';
import { diaNoFuso } from '@plataforma/dominio/datas';
import { quantidade, type Quantidade } from '@plataforma/dominio/quantidade';
import { criarRegistroDeAssinantes } from '@plataforma/eventos/registros';
import { criarGeradorSequencial, criarRelogioManual } from '@plataforma/infra/adaptadores';
import { REGISTROS } from './registros';
import { criarContadorDeUsoV2 } from '@plataforma/infra/contadorDeUso';
import { criarLeitorEmMemoria } from '@plataforma/infra/leituraEmMemoria';
import { criarContadoresV2, criarEntidadesV2 } from '@plataforma/infra/repositorioBaseV2';
import { criarBancoEmMemoria, criarUnidadeDeTrabalhoEmMemoria } from '@plataforma/infra/unidadeDeTrabalho/memoria';
import { criarRegistroDeColecoes, declararColecao } from '@plataforma/registros/colecoes';
import { criarCaminhos } from '@plataforma/tenancy/caminhos';

export function criarAmbienteVendaV2(
  extras: Partial<Pick<DependenciasDeVendasV2, 'tipos' | 'politicas' | 'lotes' | 'status'>> & {
    readonly contribuidoresExtras?: Readonly<Record<string, ContribuidorDoLoteDeVendaV2>>;
  } = {},
) {
  const colecoes = criarRegistroDeColecoes([
    declararColecao('empresa', 'Auditoria', { dono: 'plataforma' }),
    declararColecao('empresa', 'Uso', { dono: 'plataforma', documento: 'atual' }),
    declararColecao('empresa', 'Uso', { dono: 'plataforma' }),
    declararColecao('empresa', 'Estoques', { dono: 'estoque' }),
    declararColecao('loja', 'Vendas', { dono: 'vendas' }),
    declararColecao('loja', 'Resumos', { dono: 'relatorios' }),
    declararColecao('loja', 'Caixas', { dono: 'plataforma' }),
  ]);
  const agora = new Date('2026-12-15T15:00:00Z');
  const banco = criarBancoEmMemoria(criarRelogioManual(agora));
  const caminhos = criarCaminhos({ tipo: 'empresas' }, { empresaId: 'emp1', lojaId: 'loja1' }, colecoes);
  const ut = criarUnidadeDeTrabalhoEmMemoria(banco, caminhos);
  const gerador = criarGeradorSequencial();
  const entidades = criarEntidadesV2(
    'loja/Vendas',
    {
      leitor: criarLeitorEmMemoria(banco, caminhos),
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
  for (const [nome, contribuidor] of Object.entries(extras.contribuidoresExtras ?? {})) {
    contribuidores.registrar(nome, contribuidor);
  }
  const { contribuidoresExtras: _, ...depsExtras } = extras;
  const deps: DependenciasDeVendasV2 = {
    unidadeDeTrabalho: ut,
    relogio: criarRelogioManual(agora),
    uid: () => 'u1',
    diaDe: (em) => diaNoFuso(em, 'America/Sao_Paulo'),
    vendas: {
      novoId: () => gerador.novoId(),
      criar: (e, id, v, a) => entidades.criar(e, vendaParaDocumentoV2(v), a, id),
      async ler(t, id) {
        const dados = await t.ler(entidades.alvo(id));
        if (!dados) return null;
        return { versao: Number(dados['versao']) || 1, venda: vendaDeDocumentoV2(dados), dados };
      },
      editar: (e, id, lida, nova, a) =>
        entidades.editar(
          e,
          id,
          lida.dados,
          camposAlteradosDaVendaV2(
            lida.dados,
            vendaParaDocumentoV2(nova, {
              cancelamentoNoServidor: nova.status === 'cancelada' && lida.venda.status === 'ativa',
            }),
          ),
          a,
        ),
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
    tipos: REGISTROS.tiposDeProduto,
    politicas: REGISTROS.politicasDeLote,
    status: REGISTROS.statusDaVenda,
    ...depsExtras,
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
