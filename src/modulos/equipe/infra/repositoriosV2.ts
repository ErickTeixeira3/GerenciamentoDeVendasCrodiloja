// Repositórios v2 do módulo de equipe e convites (F8-T01, F8-T11).
// Sem nomes literais de coleção aqui (as chaves vêm da raiz de composição; `check:caminhos`).
import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { dataDoInstante } from '@plataforma/dominio/datas';
import { erroApp, falha, sucesso } from '@plataforma/dominio/erros';
import { criarEntidadesV2, gravarEConfirmar, type ContextoDaGravacaoV2 } from '@plataforma/infra/repositorioBaseV2';
import type { ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';

import { montarNovoConvite, podeAceitarConvite, type ConviteDaEquipe } from '../aplicacao/convites';
import type { AceiteDeConvitePublico, LojaDaEquipe, RepositorioDeEquipe } from '../aplicacao/equipe';
import {
  montarDadosDoMembro,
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
    async listarMembros() {
      try {
        const docs = await ctx.leitor.consultarColecao(chaves.membros, []);
        const lista = docs
          .filter((doc) => doc.dados['excluido'] !== true)
          .map((doc) => membroDeDoc(doc.id, doc.dados))
          .sort((a, b) => (a.nome || a.uid).localeCompare(b.nome || b.uid, 'pt-BR'));
        return sucesso(lista);
      } catch (causa) {
        return falha(erroApp('acesso.negado', { causa }));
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
        // Gerente de loja em empresa multi-loja não pode listar lojas sem acesso: lê a loja atual.
        try {
          const atual = await ctx.leitor.lerDocumento({ colecao: chaves.lojas, id: ctx.lojaId });
          if (atual && atual['excluido'] !== true) {
            return sucesso([
              {
                id: ctx.lojaId,
                nome: String(atual['nome'] ?? ctx.lojaId),
                situacao: String(atual['situacao'] ?? 'ativa'),
              },
            ]);
          }
        } catch {
          // Segue para acesso negado se nem a loja atual puder ser lida.
        }
        return falha(erroApp('acesso.negado', { causa }));
      }
    },

    async salvarMembro(entrada: EntradaDeMembro, anterior?: MembroDaEquipe | null) {
      const uidAlvo = entrada.uid.trim();
      if (!uidAlvo) return falha(erroApp('dados.invalidos'));
      const existente = await ctx.leitor.lerDocumento({ colecao: chaves.membros, id: uidAlvo }).catch(() => null);
      const dados = montarDadosDoMembro(entrada);
      const contavaAntes = existente !== null && existente['ativo'] === true && existente['excluido'] !== true;
      const contaDepois = dados.ativo;
      const delta = (contaDepois ? 1 : 0) - (contavaAntes ? 1 : 0);

      if (delta > 0 && ctx.limites) {
        const limite = await ctx.limites.conferir('membros', delta);
        if (!limite.ok) return limite;
      }

      return gravarEConfirmar(ctx.unidadeDeTrabalho, (lote) => {
        const grav = existente
          ? membrosEnt.editar(lote, uidAlvo, existente, dados, {
              acao: anterior && anterior.ativo !== dados.ativo ? (dados.ativo ? 'reativar' : 'desativar') : 'editar',
              evento: 'MembroAtualizado',
              resumo: `Membro ${dados.nome || uidAlvo}`,
            })
          : membrosEnt.criar(
              lote,
              dados,
              { acao: 'criar', evento: 'MembroCriado', resumo: `Membro ${dados.nome || uidAlvo}` },
              uidAlvo,
            );
        if (delta !== 0) {
          ctx.contadorDeUso.contar(lote, {
            recurso: 'membros',
            quantidade: delta,
            em: ctx.relogio.agora(),
            operacao: grav.auditoriaId,
          });
        }
      });
    },

    async listarConvites() {
      try {
        const docs = await ctx.leitor.consultarColecao(chaves.convites, []);
        const lista = docs
          .filter((doc) => doc.dados['excluido'] !== true)
          .map((doc) => conviteDeDoc(ctx.empresaId, doc.id, doc.dados))
          .sort((a, b) => b.expiraEm.getTime() - a.expiraEm.getTime());
        return sucesso(lista);
      } catch (causa) {
        return falha(erroApp('acesso.negado', { causa }));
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
      const atual = await ctx.leitor.lerDocumento({ colecao: chaves.convites, id: convite.id }).catch(() => null);
      if (!atual) return falha(erroApp('documento.inexistente'));
      return gravarEConfirmar(ctx.unidadeDeTrabalho, (lote) => {
        convitesEnt.editar(
          lote,
          convite.id,
          atual,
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
        return falha(erroApp('acesso.negado', { causa }));
      }
    },

    async aceitarConvite(empresaId, convite, conta: ContaLogada, nome: string) {
      const validacao = podeAceitarConvite(convite, conta.email, deps.relogio.agora());
      if (!validacao.ok) return falha(erroApp('dados.invalidos', { detalhes: { motivo: validacao.motivo } }));
      const emp = deps.abrirEmpresa(empresaId);
      const atual = await emp.leitor.lerDocumento({ colecao: deps.chaves.convites, id: convite.id }).catch(() => null);
      if (!atual) return falha(erroApp('documento.inexistente'));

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
