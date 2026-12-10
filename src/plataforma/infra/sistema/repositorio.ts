// Leitura de `Sistema/app` (F4-T03.d; D-44) pelo leitor da sessão: o caminho de uma coleção global não depende da
// empresa nem da loja. A chave da coleção e o id do documento vêm da raiz de composição (`plataforma/modulo.dados.ts`).
import type { Dados } from '../../aplicacao/unidadeDeTrabalho';
import type { ConfiguracaoDoSistema, RepositorioDoSistema } from '../../aplicacao/sistema';
import type { Leitor } from '../leitura';

/** Só um texto não vazio vale como versão mínima; qualquer outra coisa é "sem mínimo". */
export function lerConfiguracaoDoSistema(dados: Dados): ConfiguracaoDoSistema {
  const versao = dados['versaoMinimaApp'];
  return { versaoMinimaApp: typeof versao === 'string' && versao.trim() !== '' ? versao.trim() : null };
}

export function criarRepositorioDoSistema(leitor: Leitor, chave: string, id: string): RepositorioDoSistema {
  return {
    ouvir: (aoMudar, aoFalhar) =>
      leitor.ouvirDocumento(
        { colecao: chave, id },
        (dados) => aoMudar(dados ? lerConfiguracaoDoSistema(dados) : null),
        aoFalhar,
      ),
  };
}
