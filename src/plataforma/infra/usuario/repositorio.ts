// Repositório do perfil global do usuário (`Usuarios/{uid}`, F8-T13; D-49), seguindo `ESQUEMA_DO_USUARIO`. Desde a
// F12-T06 (AF-12), é o único que grava o documento: os aceites dos termos e o `ultimoContexto` passam por uma transação
// da `UnidadeDeTrabalho`, que relê o documento e sobe a `versao` em 1. As regras conferem a versão antes da
// precondição da transação: a que perde uma disputa é negada, e o SDK não a repete. Por isso:
// - no aparelho, as gravações vão numa fila (o primeiro acesso grava as duas, pela entrada na loja e pelo `TermosGate`);
// - entre aparelhos da conta, a gravação negada é tentada mais uma vez, relendo o documento.
import type { PerfilDoUsuario, RepositorioDeUsuario, UltimoContexto } from '../../aplicacao/usuario';
import { horaDoServidor, type Dados, type UnidadeDeTrabalho } from '../../aplicacao/unidadeDeTrabalho';
import { dataDoInstante } from '../../dominio/datas';
import { comoErroApp, falha, sucesso, type Result } from '../../dominio/erros';
import type { AceiteDeTermo } from '../../dominio/termos';
import type { Leitor } from '../leitura';
import { SCHEMA_VERSAO_GRAVADA } from '../repositorioBaseV2';

function lerAceites(bruto: unknown): readonly AceiteDeTermo[] {
  if (!Array.isArray(bruto)) return [];
  const saida: AceiteDeTermo[] = [];
  for (const item of bruto) {
    if (typeof item !== 'object' || item === null) continue;
    const reg = item as Record<string, unknown>;
    const documento = typeof reg['documento'] === 'string' ? reg['documento'] : '';
    const versao = typeof reg['versao'] === 'string' ? reg['versao'] : '';
    const em = dataDoInstante(reg['em']);
    if (documento && versao && em) saida.push({ documento, versao, em });
  }
  return saida;
}

function lerUltimoContexto(bruto: unknown): UltimoContexto | null {
  if (typeof bruto !== 'object' || bruto === null) return null;
  const { empresaId, lojaId } = bruto as Record<string, unknown>;
  return typeof empresaId === 'string' && empresaId && typeof lojaId === 'string' && lojaId
    ? { empresaId, lojaId }
    : null;
}

/** O documento novo: o único lugar do app que monta `Usuarios/{uid}` inteiro. */
function documentoNovo(uid: string, campos: Dados): Dados {
  return {
    nome: '',
    ultimoContexto: null,
    preferencias: {},
    aceites: [],
    ...campos,
    criadoEm: horaDoServidor(),
    criadoPorUid: uid,
    atualizadoEm: horaDoServidor(),
    atualizadoPorUid: uid,
    versao: 1,
    schemaVersao: SCHEMA_VERSAO_GRAVADA,
    excluido: false,
    excluidoEm: null,
    excluidoPorUid: null,
  };
}

export function criarRepositorioDeUsuario(
  colecao: string,
  leitor: Leitor,
  unidadeDeTrabalho: UnidadeDeTrabalho,
): RepositorioDeUsuario {
  /** Cria o documento ou atualiza só `campos`, com a `versao` + 1, numa transação. */
  const transacao = (uid: string, campos: Dados): Promise<Result<void>> =>
    unidadeDeTrabalho.emTransacao(async (t) => {
      const alvo = { colecao, id: uid };
      const atual = await t.ler(alvo);
      if (atual) {
        t.atualizarParcial(alvo, {
          ...campos,
          atualizadoEm: horaDoServidor(),
          atualizadoPorUid: uid,
          versao: (Number(atual['versao']) || 1) + 1,
        });
      } else {
        t.criar(alvo, documentoNovo(uid, campos));
      }
      return sucesso(undefined);
    });

  let fila: Promise<unknown> = Promise.resolve();
  const gravar = (uid: string, campos: Dados): Promise<Result<void>> => {
    const vez = fila.then(async () => {
      const primeira = await transacao(uid, campos);
      return !primeira.ok && primeira.erro.codigo === 'acesso.negado' ? transacao(uid, campos) : primeira;
    });
    fila = vez.catch(() => undefined);
    return vez;
  };

  return {
    async lerPerfil(uid) {
      try {
        const dados = await leitor.lerDocumento({ colecao, id: uid });
        if (!dados) return sucesso(null);
        const perfil: PerfilDoUsuario = {
          uid,
          nome: typeof dados['nome'] === 'string' ? dados['nome'] : '',
          aceites: lerAceites(dados['aceites']),
          ultimoContexto: lerUltimoContexto(dados['ultimoContexto']),
          versao: Number(dados['versao']) || 1,
        };
        return sucesso(perfil);
      } catch (causa) {
        // A falha volta com o motivo (F14-T05, AF-51): sem rede não é um erro inesperado.
        return falha(comoErroApp(causa));
      }
    },

    salvarAceites: (uid, aceites) =>
      gravar(uid, { aceites: aceites.map((a) => ({ documento: a.documento, versao: a.versao, em: a.em })) }),

    salvarUltimoContexto: (uid, contexto) =>
      gravar(uid, { ultimoContexto: { empresaId: contexto.empresaId, lojaId: contexto.lojaId } }),
  };
}
