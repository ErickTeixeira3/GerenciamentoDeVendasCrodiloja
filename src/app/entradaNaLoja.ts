// A entrada numa loja (F4-T06.a, F6-T02.f; D-71, D-83; plano §4.6, passos 2 a 4), separada de `composicao.ts` na F12-T06:
// as lojas da conta, o ator na empresa, o acesso da plataforma (D-71, AF-20), a situação da empresa e da loja (D-83) e
// o fuso da loja. Desde a F12-T06:
// - o admin que não é membro da empresa só entra com o acesso registrado; sem ele, volta `acesso.motivoNecessario`, e
//   o gate pede o motivo;
// - a leitura da empresa que falha não abre a sessão (AF-21): o erro volta, e o gate mostra o motivo;
// - a loja aberta vai para `Usuarios/{uid}.ultimoContexto` pelo repositório do usuário, sem esperar (AF-12).
// Desde a F14-T01 (AF-26), a empresa num `formatoDosDados` que o app não conhece não abre: o gate pede a atualização.
// Desde a F14-T05 (AF-51), a leitura da loja que falha também não abre a sessão, como a da empresa: antes, a loja virava
// "sem fuso", e a sessão abria no fuso padrão. Desde a F14-T06 (D-53, AF-32), a cor da loja (`marca.tema`) vai para a
// sessão, e o shell a aplica. Desde a F14-T07.d (AF-53), a empresa é lida pelo `empresaDoDocumento` da plataforma
// (a assinatura, a situação e a das lojas), no lugar da leitura à mão que havia aqui. Desde a F15-T05.d:
// - a sessão aberta acompanha a situação da empresa e da loja (`acompanharSituacao`, AF-66): antes, ela só era lida na
//   entrada, e um tablet aberto continuava oferecendo vender com a empresa suspensa;
// - a escolha da loja mostra os nomes (`nomesDasLojas`, AF-70), lidos só quando ela aparece.
import { acompanharDocumento } from './acompanharDocumento';
import { MOTIVO_NECESSARIO } from './acessosDaPlataforma';
import type { Ator } from '@plataforma/acesso/acesso';
import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
import {
  atorNaEmpresa,
  lojasAcessiveis,
  type FonteDeParticipacoes,
  type LojaAcessivel,
} from '@plataforma/aplicacao/participacoes';
import type { ContextoDaSessao, Relogio } from '@plataforma/aplicacao/portas';
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import type { RepositorioDeUsuario } from '@plataforma/aplicacao/usuario';
import { PLANO_INTERNO, type Limites, type Recursos } from '@plataforma/assinatura/assinatura';
import { acessoPelaSituacao, type AvisoDaSituacao } from '@plataforma/assinatura/situacao';
import { formatoConhecido } from '@plataforma/dominio/formatoDosDados';
import {
  ehErroApp,
  ERRO_INESPERADO,
  erroApp,
  falha,
  resultadoDe,
  sucesso,
  type Result,
} from '@plataforma/dominio/erros';
import { empresaDoDocumento } from '@plataforma/infra/empresaGravada';
import type { DadosDaSessao } from '@plataforma/infra/fonteDeDados';
import type { Leitor } from '@plataforma/infra/leitura';
import type { StoreDaSessao } from '@plataforma/ui/sessao/store';

/** A empresa e a loja em que a conta entra (a conta vem à parte). */
export type EmpresaELoja = Omit<ContextoDaSessao, 'uid'>;

export interface OpcoesDaSessao {
  readonly assinatura?: { readonly limites: Limites; readonly recursos: Recursos };
  readonly avisos?: readonly AvisoDaSituacao[];
  readonly soLeitura?: boolean;
  readonly fusoHorario?: string;
  /** A cor que a loja escolheu (`Lojas/{lojaId}.marca.tema`, D-53); o shell cai na padrão se ela não existir. */
  readonly corDaLoja?: string;
  /** Dados já abertos da fonte (quando `entrarNaLoja` leu `Lojas/{lojaId}` antes). */
  readonly dados?: DadosDaSessao;
}

export const FUSO_PADRAO = 'America/Sao_Paulo';

/** Uma loja da escolha, com os nomes que a pessoa conhece. */
export interface LojaComNome extends LojaAcessivel {
  readonly nomeDaEmpresa: string;
  readonly nomeDaLoja: string;
}

interface SituacaoNaLoja {
  readonly avisos: readonly AvisoDaSituacao[];
  readonly soLeitura: boolean;
}

/** O que a empresa e a loja deixam fazer agora (D-83); a encerrada e o formato desconhecido (AF-26) não abrem. */
function situacaoNaLoja(onde: EmpresaELoja, doc: Dados, admin: boolean, agora: Date): Result<SituacaoNaLoja> {
  const formato = doc['formatoDosDados'];
  if (!formatoConhecido(formato)) {
    return falha(erroApp('empresa.formatoDesconhecido', { detalhes: { empresaId: onde.empresaId, formato } }));
  }
  const { situacao, situacaoLojas, assinatura } = empresaDoDocumento(onde.empresaId, doc);
  const acesso = acessoPelaSituacao(
    { situacao, testeAte: assinatura.testeAte, situacaoLojas },
    onde.lojaId,
    admin,
    agora,
  );
  if (!acesso.entra) return falha(erroApp('acesso.negado', { detalhes: { motivo: acesso.motivo } }));
  return sucesso({ avisos: acesso.avisos, soLeitura: acesso.soLeitura });
}

/** O nome gravado no documento; sem ele (ou sem a leitura), o id. */
function nomeLido(lido: Result<Dados | null>, id: string): string {
  const nome = lido.ok ? lido.valor?.['nome'] : null;
  return typeof nome === 'string' && nome.trim() ? nome : id;
}

export interface DependenciasDaEntrada<S> {
  readonly participacoes: FonteDeParticipacoes;
  readonly leitorGlobal: Pick<Leitor, 'lerDocumento' | 'lerDoCache' | 'ouvirDocumento'>;
  readonly abrirDados: (onde: EmpresaELoja) => DadosDaSessao;
  readonly relogio: Relogio;
  readonly usuario: Pick<RepositorioDeUsuario, 'salvarUltimoContexto'>;
  /** O acesso da plataforma a esta empresa já foi registrado (`AcessosDaPlataforma.registrado`)? */
  readonly acessoRegistrado: (uid: string, empresaId: string) => boolean;
  readonly chaves: { readonly empresas: string; readonly lojas: string };
  readonly abrirSessao: (conta: ContaLogada, onde: EmpresaELoja, ator: Ator, opcoes: OpcoesDaSessao) => S;
}

export function criarEntradaNaLoja<S>(deps: DependenciasDaEntrada<S>) {
  return {
    async lojasDaConta(conta: ContaLogada): Promise<Result<readonly LojaAcessivel[]>> {
      const r = await deps.participacoes.daConta(conta.uid);
      return r.ok ? sucesso(lojasAcessiveis(r.valor)) : r;
    },

    async entrarNaLoja(conta: ContaLogada, onde: EmpresaELoja): Promise<Result<S>> {
      const r = await deps.participacoes.daConta(conta.uid);
      if (!r.ok) return r;
      const ator = atorNaEmpresa(r.valor, onde.empresaId);
      const membro = r.valor.participacoes.some((p) => p.empresaId === onde.empresaId);
      // Quem não participa entra sem acesso: o gate só chega aqui com as lojas da conta.
      if (!ator.admin && !membro) return sucesso(deps.abrirSessao(conta, onde, ator, {}));
      if (ator.admin && !membro && !deps.acessoRegistrado(conta.uid, onde.empresaId)) {
        return falha(erroApp(MOTIVO_NECESSARIO, { detalhes: { empresaId: onde.empresaId } }));
      }

      let empresaDoc: Dados | null;
      try {
        const alvo = { colecao: deps.chaves.empresas, id: onde.empresaId };
        // As participações acabaram de ler a empresa de quem a vê inteira: a do cache é a mesma, sem outra leitura
        // (F15-T05.d). Depois de aberta, a sessão a acompanha (`acompanharSituacao`).
        const jaLida = r.valor.lojasPorEmpresa?.[onde.empresaId] ? await deps.leitorGlobal.lerDoCache(alvo) : null;
        empresaDoc = jaLida ?? (await deps.leitorGlobal.lerDocumento(alvo));
      } catch (causa) {
        return falha(ehErroApp(causa) ? causa : erroApp(ERRO_INESPERADO, { causa }));
      }
      // Sem o documento da empresa, o plano interno (sem limites), sem aviso e sem conferir a situação.
      const empresa = empresaDoc ? empresaDoDocumento(onde.empresaId, empresaDoc) : null;
      const assinatura = empresa?.assinatura ?? { limites: PLANO_INTERNO.limites, recursos: PLANO_INTERNO.recursos };
      const situacao: Result<SituacaoNaLoja> = empresaDoc
        ? situacaoNaLoja(onde, empresaDoc, ator.admin, deps.relogio.agora())
        : sucesso({ avisos: [], soLeitura: false });
      if (!situacao.ok) return situacao;
      const dados = deps.abrirDados(onde);
      const lojaLida = await resultadoDe(dados.leitor.lerDocumento({ colecao: deps.chaves.lojas, id: onde.lojaId }));
      if (!lojaLida.ok) return lojaLida;
      const fuso = (lojaLida.valor?.['localizacao'] as Dados | undefined)?.['fusoHorario'];
      const tema = (lojaLida.valor?.['marca'] as Dados | undefined)?.['tema'];
      // Lembrar a loja não segura a entrada: sem conexão, a gravação falha e a entrada segue (plano §4.6, passo 3).
      void deps.usuario.salvarUltimoContexto(conta.uid, onde);
      return sucesso(
        deps.abrirSessao(conta, onde, ator, {
          assinatura: { limites: assinatura.limites, recursos: assinatura.recursos },
          ...situacao.valor,
          fusoHorario: typeof fuso === 'string' && fuso ? fuso : FUSO_PADRAO,
          ...(typeof tema === 'string' && tema ? { corDaLoja: tema } : {}),
          dados,
        }),
      );
    },

    /**
     * Enquanto a sessão está aberta, ouve a empresa: a suspensão, o encerramento da loja e a volta ao normal mudam as
     * telas na hora. Encerrada a empresa (ou num formato que o app não abre), para de ouvir e avisa uma vez: o gate
     * entra de novo e mostra o motivo.
     */
    acompanharSituacao(
      aberta: { readonly contexto: ContextoDaSessao; readonly sessao: StoreDaSessao },
      aoPerderAcesso: () => void,
    ): () => void {
      const { contexto, sessao } = aberta;
      const alvo = { colecao: deps.chaves.empresas, id: contexto.empresaId };
      return acompanharDocumento(
        (aoMudar, aoFalhar) => deps.leitorGlobal.ouvirDocumento(alvo, aoMudar, aoFalhar),
        (doc) => {
          const { ator, atualizarSituacao } = sessao.getState();
          const situacao = situacaoNaLoja(contexto, doc, ator.admin, deps.relogio.agora());
          if (situacao.ok) atualizarSituacao(situacao.valor);
          else aoPerderAcesso();
          return situacao.ok;
        },
        'a situação da empresa',
      );
    },

    /** Os nomes das empresas e das lojas, para a escolha da loja; o que não deu para ler fica com o id. */
    async nomesDasLojas(lojas: readonly LojaAcessivel[]): Promise<readonly LojaComNome[]> {
      const ler = async (leitor: Pick<Leitor, 'lerDocumento'>, colecao: string, id: string) =>
        nomeLido(await resultadoDe(leitor.lerDocumento({ colecao, id })), id);
      const ids = [...new Set(lojas.map((l) => l.empresaId))];
      const nomes = await Promise.all(ids.map((id) => ler(deps.leitorGlobal, deps.chaves.empresas, id)));
      const empresas = new Map(ids.map((id, i) => [id, nomes[i]] as const));
      return Promise.all(
        lojas.map(async (loja) => ({
          ...loja,
          nomeDaEmpresa: empresas.get(loja.empresaId) ?? loja.empresaId,
          nomeDaLoja: await ler(deps.abrirDados(loja).leitor, deps.chaves.lojas, loja.lojaId),
        })),
      );
    },
  };
}
