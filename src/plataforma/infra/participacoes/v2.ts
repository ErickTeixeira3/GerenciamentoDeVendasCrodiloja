// Participações v2 (F6-T02.b; D-57, D-71; plano §4.3 e §4.7): de que empresas a conta é membro vem dos documentos
// `Empresas/{empresaId}/Membros/{uid}` (pelo `collectionGroup`, a única consulta entre empresas), com os papéis e as
// permissões resolvidas que o membro guarda; o admin vem da claim `plataformaAdmin` do Auth. As lojas de cada empresa
// saem de `Empresas/{empresaId}.situacaoLojas`, sem listar `Lojas`. Ligadas no app na T02.f, no lugar das v1.
import type { FonteDeParticipacoes, Participacao, ParticipacoesDaConta } from '../../aplicacao/participacoes';
import { empresaDoDocumento } from '../empresaGravada';
import type { Dados } from '../../aplicacao/unidadeDeTrabalho';
import { SEM_PERMISSOES, type Ator, type PapelDaEmpresa, type PapelDaLoja, type Permissoes } from '../../acesso/acesso';
import { comoErroApp, falha, resultadoDe, sucesso } from '../../dominio/erros';
import type { DocumentoLido } from '../leitura';

/** Um documento `Membros/{uid}`, com a empresa tirada do caminho. */
export interface MembroLido {
  readonly empresaId: string;
  readonly dados: Dados;
}

/** O que a fonte v2 lê; os adaptadores (Firestore e memória) recebem as chaves das coleções do `app/`. */
export interface LeituraDasParticipacoesV2 {
  /** Os `Membros/{uid}` da conta em todas as empresas, ativos ou não. */
  membrosDaConta(uid: string): Promise<readonly MembroLido[]>;
  empresa(empresaId: string): Promise<DocumentoLido | null>;
  /** Todas as empresas (só o admin chega aqui). */
  empresas(): Promise<readonly DocumentoLido[]>;
}

/** Os chaves das coleções que a leitura usa (`chaveDaColecao` das declarações da plataforma). */
export interface ChavesDasParticipacoes {
  readonly membros: string;
  readonly empresas: string;
}

const ehMapa = (valor: unknown): valor is Readonly<Record<string, unknown>> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor) && !(valor instanceof Date);

const membroAtivo = (m: MembroLido) => m.dados['ativo'] === true && m.dados['excluido'] !== true;

const participacaoDoMembro = (m: MembroLido): Participacao => ({
  empresaId: m.empresaId,
  papelEmpresa: (m.dados['papelEmpresa'] as PapelDaEmpresa | null | undefined) ?? null,
  lojas: (ehMapa(m.dados['lojas']) ? m.dados['lojas'] : {}) as Readonly<Record<string, PapelDaLoja>>,
  permissoes: (ehMapa(m.dados['permissoes']) ? m.dados['permissoes'] : SEM_PERMISSOES) as Permissoes,
});

/**
 * O ator que o documento `Membros/{uid}` dá na empresa (F12-T04, AF-18), lido como nas participações: `null` quando
 * o membro foi desativado ou excluído (exclusão lógica).
 */
export function atorDoMembro(dados: Dados): Ator | null {
  const membro: MembroLido = { empresaId: '', dados };
  return membroAtivo(membro) ? { admin: false, permissoes: participacaoDoMembro(membro).permissoes } : null;
}

/** As lojas da empresa, do documento dela lido num lugar só (`empresaDoDocumento`, F14-T07.d). */
const lojasDaEmpresa = (empresa: DocumentoLido): readonly string[] =>
  Object.keys(empresaDoDocumento(empresa.id, empresa.dados).situacaoLojas).sort();

/** Monta as participações: só os membros ativos, na ordem das empresas; as lojas das empresas recebidas. */
export function participacoesV2(
  admin: boolean,
  membros: readonly MembroLido[],
  empresas: readonly DocumentoLido[],
): ParticipacoesDaConta {
  const participacoes = membros
    .filter(membroAtivo)
    .map(participacaoDoMembro)
    .sort((a, b) => a.empresaId.localeCompare(b.empresaId));
  const comLojas = [...empresas].sort((a, b) => a.id.localeCompare(b.id));
  return {
    admin,
    participacoes,
    ...(comLojas.length > 0
      ? { lojasPorEmpresa: Object.fromEntries(comLojas.map((e) => [e.id, lojasDaEmpresa(e)])) }
      : {}),
  };
}

/**
 * A fonte v2. O admin vê as lojas de todas as empresas; o membro, as das empresas em que tem papel na empresa toda
 * (as dos papéis de loja já vêm no próprio membro). Erros chegam traduzidos (`rede.indisponivel`, `acesso.negado`).
 */
export function criarParticipacoesV2(
  leitura: LeituraDasParticipacoesV2,
  ehAdmin: (uid: string) => Promise<boolean>,
): FonteDeParticipacoes {
  return {
    async daConta(uid) {
      try {
        const [admin, membros] = await Promise.all([ehAdmin(uid), resultadoDe(leitura.membrosDaConta(uid))]);
        // O admin entra sem ser membro: a falta de rede para saber se ele é não o barra (F15-T05.c).
        if (!membros.ok && !(admin && membros.erro.codigo === 'rede.indisponivel')) return membros;
        const ativos = membros.ok ? membros.valor.filter(membroAtivo) : [];
        const empresas = admin
          ? await leitura.empresas()
          : (
              await Promise.all(ativos.filter((m) => m.dados['papelEmpresa']).map((m) => leitura.empresa(m.empresaId)))
            ).filter((e): e is DocumentoLido => e !== null);
        return sucesso(participacoesV2(admin, ativos, empresas));
      } catch (erro) {
        return falha(comoErroApp(erro));
      }
    },
  };
}
