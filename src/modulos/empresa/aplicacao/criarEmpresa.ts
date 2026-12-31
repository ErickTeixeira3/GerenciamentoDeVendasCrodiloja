// Caso de uso da criação de empresa (F8-T09, F11-T07.b; D-73, E-17; na aplicação desde a F15-T05.h, AF-75). É a criação
// única, do app (painel do admin) e do `scripts/admin/empresa.ts`, que a roda em memória e grava o resultado num commit
// só. No app, as regras pedem um lote por contador do plano (`Uso/atual`) e a loja ativa antes das configurações dela;
// por isso a criação é retomável: cada passo confere se o documento dele já existe e, se existe, é pulado. Repetir a
// criação depois de uma falha termina o que faltou, sem duplicar nada nem contar de novo.
import { gravarNoLote, type EntidadesV2 } from '@plataforma/aplicacao/documentosV2';
import type { Relogio } from '@plataforma/aplicacao/portas';
import type { Alvo, Dados, Escritas, Lote } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { erroApp, falha, sucesso, type Result } from '@plataforma/dominio/erros';
import { ehIdDeDocumento } from '@plataforma/dominio/ids';

import type { EmpresaLida } from './empresa';
import {
  DIAS_ALERTA_VALIDADE_PADRAO,
  documentosIniciais,
  FUSO_BRASIL_PADRAO,
  montarDadosNovaEmpresa,
  montarDadosNovaLoja,
  montarUsoInicial,
  resolverPermissoes,
  type EntradaDeNovaEmpresa,
  type EscopoDeInicializacao,
  type Inicializador,
  type PlanoDef,
  type Registro,
} from './empresaRegras';
import { gravarIniciais, type GravacaoDosIniciais } from './inicializacao';

/** Onde a empresa nova é gravada: as entidades dela e da primeira loja, abertas para os ids pedidos. */
export interface GravacaoDaEmpresaNova {
  readonly empresas: Pick<EntidadesV2, 'criar'>;
  readonly lojas: Pick<EntidadesV2, 'alvo' | 'criar'>;
  readonly membros: Pick<EntidadesV2, 'alvo' | 'criar'>;
  readonly alertas: Pick<EntidadesV2, 'criar'>;
  readonly lerEmpresa: () => Promise<Result<EmpresaLida | null>>;
  /** Cria o `Uso/atual` zerado, ligado à auditoria da empresa. */
  readonly criarUso: (escritas: Escritas, dados: Dados, ultimaOperacao: string) => void;
  readonly iniciais: (escopo: EscopoDeInicializacao) => GravacaoDosIniciais;
}

export interface DependenciasDaCriacaoDeEmpresa {
  readonly relogio: Relogio;
  readonly inicializadores: Registro<Inicializador>;
  readonly abrir: (onde: {
    readonly empresaId: string;
    readonly lojaId: string;
    readonly fusoHorario: string;
    readonly agora: Date;
  }) => GravacaoDaEmpresaNova;
}

export async function criarEmpresa(
  deps: DependenciasDaCriacaoDeEmpresa,
  entrada: EntradaDeNovaEmpresa,
  planoId: string,
  plano: PlanoDef,
  planoVersao: number,
): Promise<Result<{ empresaId: string; lojaId: string }>> {
  const empresaId = entrada.empresaId.trim();
  const titularUid = entrada.titularUid.trim();
  if (!ehIdDeDocumento(empresaId) || !entrada.nome.trim() || !titularUid || !entrada.nomeDaLoja.trim()) {
    return falha(erroApp('dados.invalidos'));
  }
  const agora = deps.relogio.agora();
  const { lojaId, dados: dadosEmpresa } = montarDadosNovaEmpresa(entrada, planoId, plano, planoVersao, agora);
  if (!ehIdDeDocumento(lojaId)) return falha(erroApp('dados.invalidos'));

  const fusoHorario = entrada.fusoHorario ?? FUSO_BRASIL_PADRAO;
  const g = deps.abrir({ empresaId, lojaId, fusoHorario, agora });
  const { unidadeDeTrabalho, contadorDeUso, ler } = g.iniciais('empresa');
  /** Um passo da criação: grava o lote, a não ser que o documento dele já exista. */
  const passo = async (alvo: Alvo, montar: (lote: Lote) => void): Promise<Result<void>> => {
    const lido = await ler(alvo);
    if (!lido.ok) return lido;
    return lido.valor ? sucesso(undefined) : gravarNoLote(unidadeDeTrabalho, montar);
  };

  // Retomada: a empresa que já existe é a mesma criação só se tiver o mesmo titular.
  const existente = await g.lerEmpresa();
  if (!existente.ok) return existente;
  if (existente.valor && existente.valor.empresa.titularUid !== titularUid) {
    return falha(erroApp('dados.invalidos', { detalhes: { motivo: 'empresaExistente', empresaId } }));
  }
  if (!existente.valor) {
    const criada = await gravarNoLote(unidadeDeTrabalho, (lote) => {
      const autoria = { acao: 'criar', evento: 'EmpresaCriada', resumo: `Empresa ${dadosEmpresa.nome}` };
      const { auditoriaId } = g.empresas.criar(lote, dadosEmpresa, autoria, empresaId);
      g.criarUso(lote, montarUsoInicial(), auditoriaId);
      g.alertas.criar(
        lote,
        { validade: { ativo: false, diasAntecedencia: DIAS_ALERTA_VALIDADE_PADRAO } },
        { acao: 'criar', evento: null, resumo: 'Alertas inicializados' },
        'alertas',
      );
    });
    if (!criada.ok) return criada;
  }

  const dadosLoja = montarDadosNovaLoja({
    lojaId,
    nome: entrada.nomeDaLoja,
    ...(entrada.fusoHorario ? { fusoHorario: entrada.fusoHorario } : {}),
  });
  const loja = await passo(g.lojas.alvo(lojaId), (lote) => {
    const autoria = { acao: 'criar', evento: 'LojaCriada', resumo: `Loja ${dadosLoja.nome}` };
    const { auditoriaId } = g.lojas.criar(lote, dadosLoja, autoria, lojaId);
    contadorDeUso.contar(lote, { recurso: 'lojas', quantidade: 1, em: agora, operacao: auditoriaId });
  });
  if (!loja.ok) return loja;

  const titular = await passo(g.membros.alvo(titularUid), (lote) => {
    const dados = {
      uid: titularUid,
      nome: entrada.titularNome.trim().slice(0, 200),
      papelEmpresa: 'titular',
      lojas: {},
      permissoes: { empresa: [...resolverPermissoes('titular', {}).empresa], lojas: {} },
      ativo: true,
    };
    const autoria = { acao: 'criar', evento: 'MembroCriado', resumo: `Titular ${entrada.titularNome}` };
    const { auditoriaId } = g.membros.criar(lote, dados, autoria, titularUid);
    contadorDeUso.contar(lote, { recurso: 'membros', quantidade: 1, em: agora, operacao: auditoriaId });
  });
  if (!titular.ok) return titular;

  for (const escopo of ['empresa', 'loja'] as const) {
    const docs = documentosIniciais(deps.inicializadores, escopo, { empresaId, lojaId, primeiraLoja: true });
    const iniciados = await gravarIniciais(g.iniciais(escopo), docs);
    if (!iniciados.ok) return iniciados;
  }
  return sucesso({ empresaId, lojaId });
}
