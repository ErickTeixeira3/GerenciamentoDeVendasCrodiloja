// Adaptador v2 da criação de empresa e dos dados iniciais (F8-T09, F11-T07.b; D-73, E-17). As regras (o que é gravado, em
// que ordem, os lotes e a retomada) são os casos de uso de `aplicacao/criarEmpresa.ts` e `aplicacao/inicializacao.ts`
// (F15-T05.h, AF-75); aqui só se ligam as portas: as entidades, as leituras e os metadados dos contadores.
import type { ContadorDeUso, GeradorDeId, Relogio } from '@plataforma/aplicacao/portas';
import { horaDoServidor, type Alvo, type Dados, type Escritas } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { resultadoDe, sucesso, type Result } from '@plataforma/dominio/erros';
import { empresaDoDocumento } from '@plataforma/infra/empresaGravada';
import type { DadosDaSessao, FonteDeDados } from '@plataforma/infra/fonteDeDados';
import {
  criarEntidadesV2,
  SCHEMA_VERSAO_GRAVADA,
  type ContextoDaGravacaoV2,
} from '@plataforma/infra/repositorioBaseV2';

import { criarEmpresa, type DependenciasDaCriacaoDeEmpresa } from '../aplicacao/criarEmpresa';
import type { CriadorDeEmpresa, EmpresaLida } from '../aplicacao/empresa';
import type { Inicializador, Registro } from '../aplicacao/empresaRegras';
import type { GravacaoDosIniciais } from '../aplicacao/inicializacao';

export interface ChavesDaEmpresa {
  readonly empresas: string;
  readonly lojas: string;
  readonly membros: string;
  readonly usoAtual: string;
  readonly usoDoMes: string;
  readonly alertas: string;
  readonly auditoria: string;
}

/** Lê do servidor (sem rede, do cache); a leitura que falha volta com o motivo, e não como "não existe" (AF-31). */
const leituraDe =
  (sessao: Pick<DadosDaSessao, 'leitor'>) =>
  (alvo: Alvo): Promise<Result<Dados | null>> =>
    resultadoDe(sessao.leitor.lerDocumento(alvo));

/** O documento da empresa, com a leitura dele (`empresaDoDocumento`, AF-53). */
export async function lerEmpresaV2(
  sessao: Pick<DadosDaSessao, 'leitor'>,
  colecao: string,
  empresaId: string,
): Promise<Result<EmpresaLida | null>> {
  const lido = await leituraDe(sessao)({ colecao, id: empresaId });
  if (!lido.ok) return lido;
  return sucesso(lido.valor ? { documento: lido.valor, empresa: empresaDoDocumento(empresaId, lido.valor) } : null);
}

const criarContador = (escritas: Escritas, alvo: Alvo, dados: Dados, ultimaOperacao: string) =>
  escritas.criar(alvo, {
    ...dados,
    atualizadoEm: horaDoServidor(),
    ultimaOperacao,
    schemaVersao: SCHEMA_VERSAO_GRAVADA,
  });

/** A gravação dos dados iniciais numa sessão; `lojaId` é a loja da auditoria (`null` nos dados da empresa). */
export const gravacaoDosIniciaisV2 = (
  sessao: DadosDaSessao,
  ctx: ContextoDaGravacaoV2,
  uso: { readonly contadorDeUso: ContadorDeUso; readonly agora: Date },
  lojaId: string | null,
): GravacaoDosIniciais => ({
  ...uso,
  unidadeDeTrabalho: sessao.unidadeDeTrabalho,
  ler: leituraDe(sessao),
  entidadesDe: (item) =>
    criarEntidadesV2(item.colecao, ctx, {
      entidade: item.entidade ?? item.modulo,
      versionada: item.versionada === true,
      lojaId,
      porDocumento: item.porDocumento === true,
    }),
  criarContador,
});

export function criarCriadorDeEmpresaV2(deps: {
  readonly fonteDeDados: FonteDeDados;
  readonly geradorDeId: GeradorDeId;
  readonly relogio: Relogio;
  readonly uid: () => string;
  readonly appVersao: string;
  /** Quem grava a auditoria: o app (padrão) ou o `scripts/admin/empresa.ts` (F11-T07.b). */
  readonly origem?: 'app' | 'script';
  readonly chaves: ChavesDaEmpresa;
  readonly inicializadores: Registro<Inicializador>;
  readonly criarContadorDeUso: (fusoHorario: string) => ContadorDeUso;
}): CriadorDeEmpresa {
  const { chaves, relogio, inicializadores } = deps;
  const abrir: DependenciasDaCriacaoDeEmpresa['abrir'] = ({ empresaId, lojaId, fusoHorario, agora }) => {
    const sessao = deps.fonteDeDados.abrirSessao({ empresaId, lojaId });
    const ctx: ContextoDaGravacaoV2 = {
      leitor: sessao.leitor,
      geradorDeId: deps.geradorDeId,
      uid: deps.uid,
      appVersao: deps.appVersao,
      auditoria: chaves.auditoria,
      ...(deps.origem ? { origem: deps.origem } : {}),
    };
    const uso = { contadorDeUso: deps.criarContadorDeUso(fusoHorario), agora };
    const daEmpresa = (colecao: string, entidade: string, porDocumento = false) =>
      criarEntidadesV2(colecao, ctx, { entidade, versionada: false, lojaId: null, porDocumento });
    return {
      empresas: daEmpresa(chaves.empresas, 'Empresa'),
      lojas: daEmpresa(chaves.lojas, 'Loja'),
      membros: daEmpresa(chaves.membros, 'Membro'),
      alertas: daEmpresa(chaves.alertas, 'ConfiguracoesAlertas', true),
      lerEmpresa: () => lerEmpresaV2(sessao, chaves.empresas, empresaId),
      criarUso: (escritas, dados, operacao) => criarContador(escritas, { colecao: chaves.usoAtual }, dados, operacao),
      iniciais: (escopo) => gravacaoDosIniciaisV2(sessao, ctx, uso, escopo === 'loja' ? lojaId : null),
    };
  };
  return {
    criarEmpresa: (entrada, planoId, plano, planoVersao) =>
      criarEmpresa({ relogio, inicializadores, abrir }, entrada, planoId, plano, planoVersao),
  };
}
