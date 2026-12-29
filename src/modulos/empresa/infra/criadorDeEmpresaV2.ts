// Caso de uso / adaptador de criação de empresa e aplicação dos inicializadores de módulo (F8-T09; D-73, E-17).
// F11-T07.b (AF-09): é a criação única, do app (painel do admin e tela da empresa) e do `scripts/admin/empresa.ts`,
// que a roda em memória e grava o resultado num commit só. No app, as regras pedem um lote por contador do plano
// (`Uso/atual`) e a loja ativa antes das configurações dela; por isso a criação é retomável: cada passo confere se o
// documento dele já existe e, se existe, é pulado. Repetir a criação depois de uma falha termina o que faltou, sem
// duplicar nada nem contar de novo.
import { empresaDoDocumento } from '@plataforma/infra/empresaGravada';
import type { ContadorDeUso, GeradorDeId, Relogio } from '@plataforma/aplicacao/portas';
import { horaDoServidor, type Alvo, type Dados, type Lote } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { erroApp, falha, resultadoDe, sucesso, type Result } from '@plataforma/dominio/erros';
import { ehIdDeDocumento } from '@plataforma/dominio/ids';
import type { DadosDaSessao, FonteDeDados } from '@plataforma/infra/fonteDeDados';
import {
  criarEntidadesV2,
  gravarEConfirmar,
  SCHEMA_VERSAO_GRAVADA,
  type ContextoDaGravacaoV2,
} from '@plataforma/infra/repositorioBaseV2';

import type { CriadorDeEmpresa } from '../aplicacao/empresa';
import {
  DIAS_ALERTA_VALIDADE_PADRAO,
  documentosIniciais,
  FUSO_BRASIL_PADRAO,
  montarDadosNovaEmpresa,
  montarDadosNovaLoja,
  montarUsoInicial,
  resolverPermissoes,
  type ContextoDeInicializacao,
  type DocumentoInicial,
  type EntradaDeNovaEmpresa,
  type EscopoDeInicializacao,
  type Inicializador,
  type PlanoDef,
  type Registro,
} from '../aplicacao/empresaRegras';

export interface ChavesDaEmpresa {
  readonly empresas: string;
  readonly lojas: string;
  readonly membros: string;
  readonly usoAtual: string;
  readonly usoDoMes: string;
  readonly alertas: string;
  readonly auditoria: string;
}

/**
 * O documento como está no servidor (sem rede, no cache); `null` se não existe. A leitura que falha volta com o
 * motivo, e a criação para ali, sem tentar o passo às cegas (F14-T05, AF-31; antes, a falha virava "não existe").
 */
export const lerSeExiste = (sessao: Pick<DadosDaSessao, 'leitor'>, alvo: Alvo): Promise<Result<Dados | null>> =>
  resultadoDe(sessao.leitor.lerDocumento(alvo));

const alvoDoInicial = (item: DocumentoInicial): Alvo =>
  item.porDocumento === true && item.tipoDoc !== 'contador'
    ? { colecao: item.colecao }
    : { colecao: item.colecao, id: item.id };

/**
 * Aplica documentos iniciais de um escopo em lotes respeitando `Uso/atual` (1 contador por lote nas regras v2). O lote
 * cujo primeiro documento já existe foi gravado numa tentativa anterior e é pulado (F11-T07.b).
 */
export async function aplicarInicializadores(
  docs: readonly DocumentoInicial[],
  escopo: EscopoDeInicializacao,
  sessao: DadosDaSessao,
  ctxGravacao: ContextoDaGravacaoV2,
  contadorDeUso: ContadorDeUso,
  agora: Date,
  lojaId: string | null,
) {
  let ultimoAuditoriaId = '';
  const lotes: (readonly DocumentoInicial[])[] = [];
  let grupo: DocumentoInicial[] = [];
  for (const item of docs) {
    if (item.tipoDoc === 'contador' && grupo.length > 0) {
      grupo.push(item);
      continue;
    }
    if (item.contadorDoPlano) {
      if (grupo.length > 0) lotes.push(grupo);
      grupo = [item];
    } else {
      grupo.push(item);
    }
  }
  if (grupo.length > 0) lotes.push(grupo);

  for (const itens of lotes) {
    const primeiro = itens[0];
    if (primeiro) {
      const lido = await lerSeExiste(sessao, alvoDoInicial(primeiro));
      if (!lido.ok) return lido;
      if (lido.valor) continue;
    }
    const res = await gravarEConfirmar(sessao.unidadeDeTrabalho, (lote: Lote) => {
      for (const item of itens) {
        if (item.tipoDoc === 'contador') {
          lote.criar(
            { colecao: item.colecao, id: item.id },
            {
              ...item.dados,
              atualizadoEm: horaDoServidor(),
              ultimaOperacao: ultimoAuditoriaId,
              schemaVersao: SCHEMA_VERSAO_GRAVADA,
            },
          );
          continue;
        }
        const ent = criarEntidadesV2(item.colecao, ctxGravacao, {
          entidade: item.entidade ?? item.modulo,
          versionada: item.versionada === true,
          lojaId: escopo === 'loja' ? lojaId : null,
          porDocumento: item.porDocumento === true,
        });
        const grav = ent.criar(
          lote,
          item.dados,
          { acao: 'inicializar', evento: null, resumo: `Inicialização ${item.modulo}` },
          item.id,
        );
        ultimoAuditoriaId = grav.auditoriaId;
        if (item.contadorDoPlano) {
          contadorDeUso.contar(lote, {
            recurso: item.contadorDoPlano,
            quantidade: 1,
            em: agora,
            operacao: grav.auditoriaId,
          });
        }
      }
    });
    if (!res.ok) return res;
  }
  return sucesso(undefined);
}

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
  const { chaves } = deps;
  return {
    async criarEmpresa(entrada: EntradaDeNovaEmpresa, planoId: string, plano: PlanoDef, planoVersao: number) {
      const empresaId = entrada.empresaId.trim();
      if (
        !ehIdDeDocumento(empresaId) ||
        !entrada.nome.trim() ||
        !entrada.titularUid.trim() ||
        !entrada.nomeDaLoja.trim()
      ) {
        return falha(erroApp('dados.invalidos'));
      }
      const agora = deps.relogio.agora();
      const { lojaId, dados: dadosEmpresa } = montarDadosNovaEmpresa(entrada, planoId, plano, planoVersao, agora);
      if (!ehIdDeDocumento(lojaId)) return falha(erroApp('dados.invalidos'));

      const sessao = deps.fonteDeDados.abrirSessao({ empresaId, lojaId });
      const ctxGrav: ContextoDaGravacaoV2 = {
        leitor: sessao.leitor,
        geradorDeId: deps.geradorDeId,
        uid: deps.uid,
        appVersao: deps.appVersao,
        auditoria: chaves.auditoria,
        ...(deps.origem ? { origem: deps.origem } : {}),
      };
      const contadorDeUso = deps.criarContadorDeUso(entrada.fusoHorario ?? FUSO_BRASIL_PADRAO);

      const empresaEnt = criarEntidadesV2(chaves.empresas, ctxGrav, {
        entidade: 'Empresa',
        versionada: false,
        lojaId: null,
      });
      const alertasEnt = criarEntidadesV2(chaves.alertas, ctxGrav, {
        entidade: 'ConfiguracoesAlertas',
        versionada: false,
        lojaId: null,
        porDocumento: true,
      });
      const lojasEnt = criarEntidadesV2(chaves.lojas, ctxGrav, { entidade: 'Loja', versionada: false, lojaId: null });
      const membrosEnt = criarEntidadesV2(chaves.membros, ctxGrav, {
        entidade: 'Membro',
        versionada: false,
        lojaId: null,
      });

      // Retomada: a empresa que já existe é a mesma criação só se tiver o mesmo titular.
      const empresaLida = await lerSeExiste(sessao, { colecao: chaves.empresas, id: empresaId });
      if (!empresaLida.ok) return empresaLida;
      const existente = empresaLida.valor;
      if (existente && empresaDoDocumento(empresaId, existente).titularUid !== entrada.titularUid.trim()) {
        return falha(erroApp('dados.invalidos', { detalhes: { motivo: 'empresaExistente', empresaId } }));
      }
      const l1 = existente
        ? sucesso(undefined)
        : await gravarEConfirmar(sessao.unidadeDeTrabalho, (lote) => {
            const gravEmp = empresaEnt.criar(
              lote,
              dadosEmpresa,
              { acao: 'criar', evento: 'EmpresaCriada', resumo: `Empresa ${dadosEmpresa.nome}` },
              empresaId,
            );
            lote.criar(
              { colecao: chaves.usoAtual },
              {
                ...montarUsoInicial(),
                atualizadoEm: horaDoServidor(),
                ultimaOperacao: gravEmp.auditoriaId,
                schemaVersao: SCHEMA_VERSAO_GRAVADA,
              },
            );
            alertasEnt.criar(
              lote,
              { validade: { ativo: false, diasAntecedencia: DIAS_ALERTA_VALIDADE_PADRAO } },
              { acao: 'criar', evento: null, resumo: 'Alertas inicializados' },
              'alertas',
            );
          });
      if (!l1.ok) return l1;

      const dadosLoja = montarDadosNovaLoja({
        lojaId,
        nome: entrada.nomeDaLoja,
        ...(entrada.fusoHorario ? { fusoHorario: entrada.fusoHorario } : {}),
      });
      const lojaLida = await lerSeExiste(sessao, { colecao: chaves.lojas, id: lojaId });
      if (!lojaLida.ok) return lojaLida;
      const l2 = lojaLida.valor
        ? sucesso(undefined)
        : await gravarEConfirmar(sessao.unidadeDeTrabalho, (lote) => {
            const gravLoja = lojasEnt.criar(
              lote,
              dadosLoja,
              { acao: 'criar', evento: 'LojaCriada', resumo: `Loja ${dadosLoja.nome}` },
              lojaId,
            );
            contadorDeUso.contar(lote, { recurso: 'lojas', quantidade: 1, em: agora, operacao: gravLoja.auditoriaId });
          });
      if (!l2.ok) return l2;

      const perms = resolverPermissoes('titular', {});
      const titularLido = await lerSeExiste(sessao, { colecao: chaves.membros, id: entrada.titularUid.trim() });
      if (!titularLido.ok) return titularLido;
      const l3 = titularLido.valor
        ? sucesso(undefined)
        : await gravarEConfirmar(sessao.unidadeDeTrabalho, (lote) => {
            const gravTit = membrosEnt.criar(
              lote,
              {
                uid: entrada.titularUid.trim(),
                nome: entrada.titularNome.trim().slice(0, 200),
                papelEmpresa: 'titular',
                lojas: {},
                permissoes: { empresa: [...perms.empresa], lojas: {} },
                ativo: true,
              },
              { acao: 'criar', evento: 'MembroCriado', resumo: `Titular ${entrada.titularNome}` },
              entrada.titularUid.trim(),
            );
            contadorDeUso.contar(lote, { recurso: 'membros', quantidade: 1, em: agora, operacao: gravTit.auditoriaId });
          });
      if (!l3.ok) return l3;

      const ctxInit: ContextoDeInicializacao = { empresaId, lojaId, primeiraLoja: true };
      const rEmp = await aplicarInicializadores(
        documentosIniciais(deps.inicializadores, 'empresa', ctxInit),
        'empresa',
        sessao,
        ctxGrav,
        contadorDeUso,
        agora,
        null,
      );
      if (!rEmp.ok) return rEmp;

      const rLoja = await aplicarInicializadores(
        documentosIniciais(deps.inicializadores, 'loja', ctxInit),
        'loja',
        sessao,
        ctxGrav,
        contadorDeUso,
        agora,
        lojaId,
      );
      if (!rLoja.ok) return rLoja;

      return sucesso({ empresaId, lojaId });
    },
  };
}
