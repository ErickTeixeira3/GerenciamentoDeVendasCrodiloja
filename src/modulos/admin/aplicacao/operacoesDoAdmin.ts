// Casos de uso do painel da plataforma (F8-T08, F8-T12; D-59, D-71, D-89; na aplicação desde a F15-T05.h, AF-75): salvar
// um plano, mudar a situação e o plano de uma empresa e registrar o acesso do admin a ela. Uma leitura que falha volta
// com o motivo, e nada é gravado: o plano que não pôde ser lido não vira um plano novo (F14-T05, AF-51).
import type { EmpresaLida } from '@modulos/empresa/publico/aplicacao';
import { gravarNoLote, type EntidadesV2 } from '@plataforma/aplicacao/documentosV2';
import type { Relogio } from '@plataforma/aplicacao/portas';
import type { Dados, Escritas, UnidadeDeTrabalho } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { erroApp, exigirExistente, falha, sucesso, type Result } from '@plataforma/dominio/erros';

import { ehSituacaoValida, validarMotivoDeAcesso, type SituacaoValida } from '../dominio/acessoPlataforma';
import { aplicarPlanoNaAssinatura, montarDadosDoPlano, type EntradaDePlano, type PlanoCadastrado } from './planos';

/** A empresa de um cliente, aberta para as operações do admin: sem loja (F14-T02, AF-48). */
export interface EmpresaAberta {
  readonly unidadeDeTrabalho: UnidadeDeTrabalho;
  readonly empresas: Pick<EntidadesV2, 'editar'>;
  /** Cria o registro `AcessoDaPlataforma` na auditoria da empresa. */
  readonly registrarAcesso: (escritas: Escritas, motivo: string) => void;
}

export interface DependenciasDoAdmin {
  readonly relogio: Relogio;
  readonly lerEmpresa: (empresaId: string) => Promise<Result<EmpresaLida | null>>;
  readonly abrirEmpresa: (empresaId: string) => EmpresaAberta;
  readonly planos: {
    readonly ler: (id: string) => Promise<Result<Dados | null>>;
    /** Grava o plano e a versão dele, sobre o documento lido (`null` = plano novo); devolve a versão. */
    readonly gravar: (id: string, dados: Dados, anterior: Dados | null) => Promise<Result<number>>;
  };
}

export async function salvarPlano(
  deps: DependenciasDoAdmin,
  entrada: EntradaDePlano,
): Promise<Result<PlanoCadastrado>> {
  const montado = montarDadosDoPlano(entrada);
  if (!montado.ok) return falha(erroApp('dados.invalidos'));
  const lido = await deps.planos.ler(montado.id);
  if (!lido.ok) return lido;
  const gravado = await deps.planos.gravar(montado.id, montado.dados, lido.valor);
  return gravado.ok ? sucesso({ id: montado.id, ...montado.dados, versao: gravado.valor }) : gravado;
}

/** Edita a empresa sobre o documento lido agora; a empresa que não existe é `documento.inexistente`. */
async function editarEmpresa(
  deps: DependenciasDoAdmin,
  empresaId: string,
  montar: (lida: EmpresaLida) => {
    readonly campos: Dados;
    readonly acao: string;
    readonly evento: string;
    readonly resumo: string;
  },
): Promise<Result<void>> {
  const lida = exigirExistente(await deps.lerEmpresa(empresaId));
  if (!lida.ok) return lida;
  const { campos, ...autoria } = montar(lida.valor);
  const { unidadeDeTrabalho, empresas } = deps.abrirEmpresa(empresaId);
  return gravarNoLote(unidadeDeTrabalho, (lote) => {
    empresas.editar(lote, empresaId, lida.valor.documento, campos, autoria);
  });
}

export async function alterarSituacaoEmpresa(
  deps: DependenciasDoAdmin,
  empresaId: string,
  situacao: SituacaoValida,
): Promise<Result<void>> {
  if (!ehSituacaoValida(situacao)) return falha(erroApp('dados.invalidos'));
  return editarEmpresa(deps, empresaId, () => ({
    campos: { situacao },
    acao: 'alterar_situacao',
    evento: 'SituacaoDaEmpresaAlterada',
    resumo: `Situação alterada para ${situacao}`,
  }));
}

/** A empresa passa a ter a cópia resolvida do plano; o teste em andamento segue a regra da assinatura (D-59). */
export const alterarPlanoEmpresa = (deps: DependenciasDoAdmin, empresaId: string, plano: PlanoCadastrado) =>
  editarEmpresa(deps, empresaId, ({ empresa }) => ({
    campos: {
      assinatura: aplicarPlanoNaAssinatura(
        plano.id,
        plano,
        plano.versao,
        deps.relogio.agora(),
        empresa.assinatura.testeAte,
      ),
    },
    acao: 'alterar_plano',
    evento: 'PlanoDaEmpresaAlterado',
    resumo: `Plano alterado para ${plano.nome}`,
  }));

/** O admin só entra numa empresa de cliente com um motivo, gravado na auditoria dela (D-71). */
export async function registrarAcessoDaPlataforma(
  deps: DependenciasDoAdmin,
  empresaId: string,
  motivo: string,
): Promise<Result<void>> {
  const validado = validarMotivoDeAcesso(motivo);
  if (!validado.ok) return falha(erroApp('dados.invalidos'));
  const { unidadeDeTrabalho, registrarAcesso } = deps.abrirEmpresa(empresaId);
  return gravarNoLote(unidadeDeTrabalho, (lote) => registrarAcesso(lote, validado.motivo));
}
