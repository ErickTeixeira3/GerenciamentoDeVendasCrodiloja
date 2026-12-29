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
// sessão, e o shell a aplica.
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
import { dataDoInstante } from '@plataforma/dominio/datas';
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
import type { DadosDaSessao } from '@plataforma/infra/fonteDeDados';
import type { Leitor } from '@plataforma/infra/leitura';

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

function extrairAssinatura(empresa: Dados | null) {
  const a = (empresa?.['assinatura'] ?? {}) as Dados;
  const limites = (a['limites'] ?? PLANO_INTERNO.limites) as Limites;
  const recursos = (a['recursos'] ?? PLANO_INTERNO.recursos) as Recursos;
  const testeAte = dataDoInstante(a['testeAte']);
  return { limites, recursos, testeAte };
}

export interface DependenciasDaEntrada<S> {
  readonly participacoes: FonteDeParticipacoes;
  readonly leitorGlobal: Pick<Leitor, 'lerDocumento'>;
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
        empresaDoc = await deps.leitorGlobal.lerDocumento({ colecao: deps.chaves.empresas, id: onde.empresaId });
      } catch (causa) {
        return falha(ehErroApp(causa) ? causa : erroApp(ERRO_INESPERADO, { causa }));
      }
      const assinatura = extrairAssinatura(empresaDoc);
      let avisos: readonly AvisoDaSituacao[] = [];
      let soLeitura = false;
      if (empresaDoc) {
        const formato = empresaDoc['formatoDosDados'];
        if (!formatoConhecido(formato)) {
          return falha(erroApp('empresa.formatoDesconhecido', { detalhes: { empresaId: onde.empresaId, formato } }));
        }
        const situacao = String(empresaDoc['situacao'] ?? 'ativa');
        const situacaoLojas = (empresaDoc['situacaoLojas'] ?? {}) as Readonly<Record<string, string>>;
        const acesso = acessoPelaSituacao(
          { situacao, testeAte: assinatura.testeAte, situacaoLojas },
          onde.lojaId,
          ator.admin,
          deps.relogio.agora(),
        );
        if (!acesso.entra) return falha(erroApp('acesso.negado', { detalhes: { motivo: acesso.motivo } }));
        avisos = acesso.avisos;
        soLeitura = acesso.soLeitura;
      }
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
          avisos,
          soLeitura,
          fusoHorario: typeof fuso === 'string' && fuso ? fuso : FUSO_PADRAO,
          ...(typeof tema === 'string' && tema ? { corDaLoja: tema } : {}),
          dados,
        }),
      );
    },
  };
}
