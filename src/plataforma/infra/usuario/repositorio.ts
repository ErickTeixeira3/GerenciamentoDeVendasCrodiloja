// Repositório do perfil global do usuário (`Usuarios/{uid}`, F8-T13; D-49): lê e atualiza `aceites` dos termos
// de uso e política de privacidade, seguindo `ESQUEMA_DO_USUARIO`.
import type { PerfilDoUsuario, RepositorioDeUsuario } from '../../aplicacao/usuario';
import { horaDoServidor, type UnidadeDeTrabalho } from '../../aplicacao/unidadeDeTrabalho';
import { dataDoInstante } from '../../dominio/datas';
import { erroApp, falha, sucesso } from '../../dominio/erros';
import type { AceiteDeTermo } from '../../dominio/termos';
import type { Leitor } from '../leitura';
import { gravarEConfirmar, SCHEMA_VERSAO_GRAVADA } from '../repositorioBaseV2';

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

export function criarRepositorioDeUsuario(
  colecao: string,
  leitor: Leitor,
  unidadeDeTrabalho: UnidadeDeTrabalho,
): RepositorioDeUsuario {
  return {
    async lerPerfil(uid) {
      try {
        const dados = await leitor.lerDocumento({ colecao, id: uid });
        if (!dados) return sucesso(null);
        const perfil: PerfilDoUsuario = {
          uid,
          nome: typeof dados['nome'] === 'string' ? dados['nome'] : '',
          aceites: lerAceites(dados['aceites']),
          versao: Number(dados['versao']) || 1,
        };
        return sucesso(perfil);
      } catch (causa) {
        return falha(erroApp('erro.inesperado', { causa }));
      }
    },

    async salvarAceites(uid, aceites) {
      const atual = await leitor.lerDocumento({ colecao, id: uid }).catch(() => null);
      const lista = aceites.map((a) => ({ documento: a.documento, versao: a.versao, em: a.em }));
      return gravarEConfirmar(unidadeDeTrabalho, (lote) => {
        if (atual) {
          lote.atualizarParcial(
            { colecao, id: uid },
            {
              aceites: lista,
              atualizadoEm: horaDoServidor(),
              atualizadoPorUid: uid,
              versao: (Number(atual['versao']) || 1) + 1,
            },
          );
        } else {
          lote.criar(
            { colecao, id: uid },
            {
              nome: '',
              ultimoContexto: null,
              preferencias: {},
              aceites: lista,
              criadoEm: horaDoServidor(),
              criadoPorUid: uid,
              atualizadoEm: horaDoServidor(),
              atualizadoPorUid: uid,
              versao: 1,
              schemaVersao: SCHEMA_VERSAO_GRAVADA,
              excluido: false,
              excluidoEm: null,
              excluidoPorUid: null,
            },
          );
        }
      });
    },
  };
}
