// Repositórios v2 do módulo de equipe e convites (F8-T01, F8-T11).
// Sem nomes literais de coleção aqui (as chaves vêm da raiz de composição; `check:caminhos`). Desde a F14-T05 (AF-51),
// uma leitura que falha volta com o motivo (sem rede, cota, acesso negado), e não como acesso negado ou "não existe".
import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { dataDoInstante } from '@plataforma/dominio/datas';
import { comoErroApp, erroApp, exigirExistente, falha, resultadoDe, sucesso } from '@plataforma/dominio/erros';
import type { FiltroDeLeitura } from '@plataforma/infra/leitura';
import { criarEntidadesV2, gravarEConfirmar, type ContextoDaGravacaoV2 } from '@plataforma/infra/repositorioBaseV2';
import type { ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';

import { montarNovoConvite, podeAceitarConvite, type ConviteDaEquipe } from '../aplicacao/convites';
import type {
  AceiteDeConvitePublico,
  ConferenciaDaEquipe,
  LojaDaEquipe,
  RepositorioDeEquipe,
} from '../aplicacao/equipe';
import {
  montarDadosDoMembro,
  PAPEIS_NA_LOJA,
  SEM_PERMISSOES,
  type EntradaDeMembro,
  type MembroDaEquipe,
  type PapelDaEmpresa,
  type PapelDaLoja,
  type Permissoes,
} from '../aplicacao/membros';

export interface ChavesDaEquipe {
  readonly membros: string;
  readonly convites: string;
  readonly lojas: string;
}

function membroDeDoc(id: string, d: Dados): MembroDaEquipe {
  const lojas = (typeof d['lojas'] === 'object' && d['lojas'] !== null ? d['lojas'] : {}) as Readonly<
    Record<string, PapelDaLoja>
  >;
  const permissoes = (
    typeof d['permissoes'] === 'object' && d['permissoes'] !== null ? d['permissoes'] : SEM_PERMISSOES
  ) as Permissoes;
  return {
    uid: String(d['uid'] ?? id),
    nome: String(d['nome'] ?? ''),
    papelEmpresa: (d['papelEmpresa'] as PapelDaEmpresa | null | undefined) ?? null,
    lojas,
    permissoes,
    ativo: d['ativo'] === true,
    excluido: d['excluido'] === true,
    versao: Number(d['versao']) || 1,
  };
}

function conviteDeDoc(empresaId: string, id: string, d: Dados): ConviteDaEquipe {
  const lojas = (typeof d['lojas'] === 'object' && d['lojas'] !== null ? d['lojas'] : {}) as Readonly<
    Record<string, PapelDaLoja>
  >;
  return {
    id,
    empresaId,
    email: String(d['email'] ?? ''),
    papelEmpresa: (d['papelEmpresa'] as PapelDaEmpresa | null | undefined) ?? null,
    lojas,
    situacao: String(d['situacao'] ?? 'pendente'),
    expiraEm: dataDoInstante(d['expiraEm']) ?? new Date(0),
    versao: Number(d['versao']) || 1,
  };
}

/**
 * A consulta de uma loja só (D-94): os membros ou convites com papel nela. As regras provam este filtro para o gerente
 * da loja (`temGrupoNumaDasLojas`); sem loja, a consulta é a equipe toda.
 */
const filtroDaLoja = (soDaLoja: string | undefined): readonly FiltroDeLeitura[] =>
  soDaLoja ? [{ campo: `lojas.${soDaLoja}`, op: 'in', valor: PAPEIS_NA_LOJA }] : [];

export function criarRepositorioDeEquipeV2(ctx: ContextoDoRepositorioV2, chaves: ChavesDaEquipe): RepositorioDeEquipe {
  const membrosEnt = criarEntidadesV2(chaves.membros, ctx, {
    entidade: 'Membro',
    versionada: false,
    lojaId: null,
  });
  const convitesEnt = criarEntidadesV2(chaves.convites, ctx, {
    entidade: 'Convite',
    versionada: false,
    lojaId: null,
  });

  return {
    async listarMembros(soDaLoja) {
      try {
        const docs = await ctx.leitor.consultarColecao(chaves.membros, filtroDaLoja(soDaLoja));
        const lista = docs
          .filter((doc) => doc.dados['excluido'] !== true)
          .map((doc) => membroDeDoc(doc.id, doc.dados))
          .sort((a, b) => (a.nome || a.uid).localeCompare(b.nome || b.uid, 'pt-BR'));
        return sucesso(lista);
      } catch (causa) {
        return falha(comoErroApp(causa));
      }
    },

    async listarLojas() {
      try {
        const docs = await ctx.leitor.consultarColecao(chaves.lojas, []);
        const lista: LojaDaEquipe[] = docs
          .filter((doc) => doc.dados['excluido'] !== true)
          .map((doc) => ({
            id: doc.id,
            nome: String(doc.dados['nome'] ?? doc.id),
            situacao: String(doc.dados['situacao'] ?? 'ativa'),
          }))
          .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
        return sucesso(lista);
      } catch (causa) {
        // Gerente de loja em empresa multi-loja não pode listar as lojas (acesso negado): lê a loja atual. Outra falha
        // (sem rede, cota) volta com o motivo.
        const erro = comoErroApp(causa);
        if (erro.codigo !== 'acesso.negado') return falha(erro);
        const atual = await resultadoDe(ctx.leitor.lerDocumento({ colecao: chaves.lojas, id: ctx.lojaId }));
        if (!atual.ok) return atual;
        if (!atual.valor || atual.valor['excluido'] === true) return falha(erro);
        return sucesso([
          {
            id: ctx.lojaId,
            nome: String(atual.valor['nome'] ?? ctx.lojaId),
            situacao: String(atual.valor['situacao'] ?? 'ativa'),
          },
        ]);
      }
    },

    /**
     * Grava o membro numa transação (F12-T03): relê nela cada membro da empresa (a lista vem da consulta, que a
     * transação não faz) e só grava se a conferência do caso de uso aceitar o que está no servidor. Um membro mudado em
     * outro aparelho no meio faz a transação repetir com o dado novo. Com `soDaLoja` (D-94), lê só os membros da loja:
     * um alvo fora deles é tratado como novo, e, se já existir em outra loja, as regras recusam a gravação.
     */
    async salvarMembro(entrada: EntradaDeMembro, conferir: ConferenciaDaEquipe, soDaLoja?: string) {
      const uidAlvo = entrada.uid.trim();
      if (!uidAlvo) return falha(erroApp('dados.invalidos'));
      let ids: readonly string[];
      try {
        ids = (await ctx.leitor.consultarColecao(chaves.membros, filtroDaLoja(soDaLoja))).map((doc) => doc.id);
      } catch (causa) {
        return falha(comoErroApp(causa));
      }
      const dados = montarDadosDoMembro(entrada);
      const aLer = soDaLoja ? ids : [...new Set([...ids, uidAlvo])];

      return ctx.unidadeDeTrabalho.emTransacao(async (t) => {
        const lidos = await Promise.all(aLer.map(async (id) => ({ id, doc: await t.ler(membrosEnt.alvo(id)) })));
        const membros = lidos.flatMap(({ id, doc }) => (doc && doc['excluido'] !== true ? [membroDeDoc(id, doc)] : []));
        const conferido = conferir(membros);
        if (!conferido.ok) return conferido;

        const existente = lidos.find(({ id }) => id === uidAlvo)?.doc ?? null;
        const contavaAntes = existente !== null && existente['ativo'] === true && existente['excluido'] !== true;
        const delta = (dados.ativo ? 1 : 0) - (contavaAntes ? 1 : 0);
        if (delta > 0 && ctx.limites) {
          const limite = await ctx.limites.conferir('membros', delta);
          if (!limite.ok) return limite;
        }

        const ativoAntes = existente?.['ativo'] === true;
        const grav = existente
          ? membrosEnt.editar(t, uidAlvo, existente, dados, {
              acao: ativoAntes !== dados.ativo ? (dados.ativo ? 'reativar' : 'desativar') : 'editar',
              evento: 'MembroAtualizado',
              resumo: `Membro ${dados.nome || uidAlvo}`,
            })
          : membrosEnt.criar(
              t,
              dados,
              { acao: 'criar', evento: 'MembroCriado', resumo: `Membro ${dados.nome || uidAlvo}` },
              uidAlvo,
            );
        if (delta !== 0) {
          ctx.contadorDeUso.contar(t, {
            recurso: 'membros',
            quantidade: delta,
            em: ctx.relogio.agora(),
            operacao: grav.auditoriaId,
          });
        }
        return sucesso(undefined);
      });
    },

    async listarConvites(soDaLoja) {
      try {
        const docs = await ctx.leitor.consultarColecao(chaves.convites, filtroDaLoja(soDaLoja));
        const lista = docs
          .filter((doc) => doc.dados['excluido'] !== true)
          .map((doc) => conviteDeDoc(ctx.empresaId, doc.id, doc.dados))
          .sort((a, b) => b.expiraEm.getTime() - a.expiraEm.getTime());
        return sucesso(lista);
      } catch (causa) {
        return falha(comoErroApp(causa));
      }
    },

    async criarConvite(entrada) {
      const montado = montarNovoConvite(entrada, ctx.relogio.agora());
      if (!montado.ok) return falha(erroApp('dados.invalidos', { detalhes: { motivo: montado.erro } }));
      let idCriado = '';
      const r = await gravarEConfirmar(ctx.unidadeDeTrabalho, (lote) => {
        const grav = convitesEnt.criar(lote, montado.dados, {
          acao: 'criar',
          evento: 'ConviteCriado',
          resumo: `Convite criado`,
        });
        idCriado = grav.id;
      });
      if (!r.ok) return r;
      return sucesso({
        id: idCriado,
        empresaId: ctx.empresaId,
        ...montado.dados,
        versao: 1,
      });
    },

    async cancelarConvite(convite) {
      const lido = exigirExistente(
        await resultadoDe(ctx.leitor.lerDocumento({ colecao: chaves.convites, id: convite.id })),
      );
      if (!lido.ok) return lido;
      return gravarEConfirmar(ctx.unidadeDeTrabalho, (lote) => {
        convitesEnt.editar(
          lote,
          convite.id,
          lido.valor,
          { situacao: 'cancelado' },
          { acao: 'cancelar', evento: 'ConviteCancelado', resumo: 'Convite cancelado' },
        );
      });
    },
  };
}

/** Fluxo público (fora de sessão da loja) para ler e aceitar um convite de uma empresa (F8-T11). */
export function criarAceiteDeConvitePublico(deps: {
  readonly abrirEmpresa: (
    empresaId: string,
  ) => Pick<ContextoDoRepositorioV2, 'leitor' | 'unidadeDeTrabalho' | 'contadorDeUso'>;
  readonly gravacao: Pick<ContextoDaGravacaoV2, 'geradorDeId' | 'uid' | 'appVersao' | 'auditoria'>;
  readonly relogio: ContextoDoRepositorioV2['relogio'];
  readonly chaves: Pick<ChavesDaEquipe, 'membros' | 'convites'>;
}): AceiteDeConvitePublico {
  return {
    async lerConvite(empresaId, conviteId) {
      try {
        const emp = deps.abrirEmpresa(empresaId);
        const doc = await emp.leitor.lerDocumento({ colecao: deps.chaves.convites, id: conviteId });
        if (!doc || doc['excluido'] === true) return sucesso(null);
        return sucesso(conviteDeDoc(empresaId, conviteId, doc));
      } catch (causa) {
        return falha(comoErroApp(causa));
      }
    },

    async aceitarConvite(empresaId, convite, conta: ContaLogada, nome: string) {
      const validacao = podeAceitarConvite(convite, conta.email, deps.relogio.agora());
      if (!validacao.ok) return falha(erroApp('dados.invalidos', { detalhes: { motivo: validacao.motivo } }));
      const emp = deps.abrirEmpresa(empresaId);
      const lido = exigirExistente(
        await resultadoDe(emp.leitor.lerDocumento({ colecao: deps.chaves.convites, id: convite.id })),
      );
      if (!lido.ok) return lido;
      const atual = lido.valor;

      const baseCtx: ContextoDaGravacaoV2 = { ...deps.gravacao, leitor: emp.leitor, uid: () => conta.uid };
      const convitesEnt = criarEntidadesV2(deps.chaves.convites, baseCtx, {
        entidade: 'Convite',
        versionada: false,
        lojaId: null,
      });
      const membrosEnt = criarEntidadesV2(deps.chaves.membros, baseCtx, {
        entidade: 'Membro',
        versionada: false,
        lojaId: null,
      });

      const dadosMembro = montarDadosDoMembro({
        uid: conta.uid,
        nome: nome.trim() || (conta.email?.split('@')[0] ?? ''),
        papelEmpresa: convite.papelEmpresa,
        lojas: convite.lojas,
        ativo: true,
      });

      return gravarEConfirmar(emp.unidadeDeTrabalho, (lote) => {
        convitesEnt.editar(
          lote,
          convite.id,
          atual,
          { situacao: 'aceito' },
          { acao: 'aceitar', evento: 'ConviteAceito', resumo: 'Convite aceito' },
        );
        // Grava o membro + auditoria (com `conviteId` em `alteracoes`, conferido pelas regras v2) + Uso/atual.membros +1.
        const gravMembro = membrosEnt.criar(
          lote,
          dadosMembro,
          {
            acao: 'aceitar_convite',
            evento: 'MembroCriado',
            resumo: `Membro ${dadosMembro.nome}`,
            alteracoesIniciais: { conviteId: convite.id },
          },
          conta.uid,
        );
        emp.contadorDeUso.contar(lote, {
          recurso: 'membros',
          quantidade: 1,
          em: deps.relogio.agora(),
          operacao: gravMembro.auditoriaId,
        });
      });
    },
  };
}
