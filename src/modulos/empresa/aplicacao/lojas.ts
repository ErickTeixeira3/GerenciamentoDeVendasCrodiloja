// Casos de uso das lojas da empresa (F8-T09, F11-T07.b, F12-T01; D-59, D-89; na aplicação desde a F15-T05.h, AF-75).
// A loja nova conta no limite do plano, entra como `ativa` em `situacaoLojas` da empresa no mesmo lote e recebe os
// dados iniciais dos módulos. Encerrar é a volta: a última loja ativa não encerra.
import { gravarNoLote, type EntidadesV2 } from '@plataforma/aplicacao/documentosV2';
import type { LimitesDoPlano } from '@plataforma/aplicacao/limites';
import type { ContadorDeUso, GeradorDeId, Relogio } from '@plataforma/aplicacao/portas';
import type { UnidadeDeTrabalho } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { erroApp, exigirExistente, falha, sucesso, type Result } from '@plataforma/dominio/erros';
import { ehIdDeDocumento } from '@plataforma/dominio/ids';

import type { EmpresaLida, LojaLida } from './empresa';
import { montarDadosNovaLoja, podeEncerrarLoja, type EntradaDeNovaLoja, type LojaResumo } from './empresaRegras';

export interface DependenciasDasLojas {
  readonly empresaId: string;
  readonly unidadeDeTrabalho: UnidadeDeTrabalho;
  readonly relogio: Relogio;
  readonly geradorDeId: GeradorDeId;
  readonly contadorDeUso: ContadorDeUso;
  readonly limites?: LimitesDoPlano | undefined;
  /** `Empresas/{e}` e `Empresas/{e}/Lojas`. */
  readonly empresas: Pick<EntidadesV2, 'editar'>;
  readonly lojas: Pick<EntidadesV2, 'criar' | 'editar'>;
  readonly lerEmpresa: () => Promise<Result<EmpresaLida | null>>;
  readonly lerLoja: (lojaId: string) => Promise<Result<LojaLida | null>>;
  /** Grava na loja os dados iniciais dos módulos, pulando os que já existem. */
  readonly inicializarLoja: (lojaId: string) => Promise<Result<void>>;
}

/** O primeiro passo da loja nova: a loja, a situação dela na empresa e o uso (+1), num lote. */
async function criarSoALoja(
  deps: DependenciasDasLojas,
  lojaId: string,
  dados: ReturnType<typeof montarDadosNovaLoja>,
): Promise<Result<void>> {
  if (deps.limites) {
    const cabe = await deps.limites.conferir('lojas', 1);
    if (!cabe.ok) return cabe;
  }
  const lida = exigirExistente(await deps.lerEmpresa());
  if (!lida.ok) return lida;
  const { documento, empresa } = lida.valor;
  return gravarNoLote(deps.unidadeDeTrabalho, (lote) => {
    const { auditoriaId } = deps.lojas.criar(
      lote,
      dados,
      { acao: 'criar', evento: 'LojaCriada', resumo: `Loja ${dados.nome}` },
      lojaId,
    );
    deps.empresas.editar(
      lote,
      deps.empresaId,
      documento,
      { situacaoLojas: { ...empresa.situacaoLojas, [lojaId]: 'ativa' } },
      { acao: 'criar_loja', evento: 'LojaCriada', resumo: `Loja ${dados.nome} adicionada` },
    );
    deps.contadorDeUso.contar(lote, {
      recurso: 'lojas',
      quantidade: 1,
      em: deps.relogio.agora(),
      operacao: auditoriaId,
    });
  });
}

/**
 * Cria a loja e as configurações dela. Retomável (F11-T07.b, AF-09): com o `lojaId` de uma tentativa que falhou no meio,
 * a loja que já existe não é criada nem contada de novo, só o que faltou é gravado, e ela volta como está.
 */
export async function criarLoja(deps: DependenciasDasLojas, entrada: EntradaDeNovaLoja): Promise<Result<LojaResumo>> {
  if (!entrada.nome.trim()) return falha(erroApp('dados.invalidos'));
  const lojaId = entrada.lojaId?.trim() || deps.geradorDeId.novoId();
  if (!ehIdDeDocumento(lojaId)) return falha(erroApp('dados.invalidos'));
  const lida = entrada.lojaId ? await deps.lerLoja(lojaId) : sucesso(null);
  if (!lida.ok) return lida;
  const dados = montarDadosNovaLoja(entrada);
  if (!lida.valor) {
    const criada = await criarSoALoja(deps, lojaId, dados);
    if (!criada.ok) return criada;
  }
  const inicializada = await deps.inicializarLoja(lojaId);
  if (!inicializada.ok) return inicializada;
  return sucesso(
    lida.valor?.loja ?? {
      id: lojaId,
      nome: dados.nome,
      situacao: dados.situacao,
      fusoHorario: dados.localizacao.fusoHorario,
      versao: 1,
    },
  );
}

export async function encerrarLoja(deps: DependenciasDasLojas, lojaId: string): Promise<Result<void>> {
  const lida = exigirExistente(await deps.lerEmpresa());
  if (!lida.ok) return lida;
  const { documento, empresa } = lida.valor;
  if (!podeEncerrarLoja(empresa.situacaoLojas, lojaId)) {
    return falha(erroApp('dados.invalidos', { detalhes: { motivo: 'ultimaLojaAtiva' } }));
  }
  const lojaLida = exigirExistente(await deps.lerLoja(lojaId));
  if (!lojaLida.ok) return lojaLida;
  const { documento: lojaDoc, loja } = lojaLida.valor;

  return gravarNoLote(deps.unidadeDeTrabalho, (lote) => {
    const { auditoriaId } = deps.lojas.editar(
      lote,
      lojaId,
      lojaDoc,
      { situacao: 'encerrada' },
      { acao: 'encerrar', evento: 'LojaEncerrada', resumo: `Loja ${loja.nome} encerrada` },
    );
    deps.empresas.editar(
      lote,
      deps.empresaId,
      documento,
      { situacaoLojas: { ...empresa.situacaoLojas, [lojaId]: 'encerrada' } },
      { acao: 'encerrar_loja', evento: 'LojaEncerrada', resumo: `Loja ${lojaId} encerrada` },
    );
    deps.contadorDeUso.contar(lote, {
      recurso: 'lojas',
      quantidade: -1,
      em: deps.relogio.agora(),
      operacao: auditoriaId,
    });
  });
}
