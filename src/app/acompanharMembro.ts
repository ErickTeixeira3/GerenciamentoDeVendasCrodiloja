// A sessão acompanha o membro (F12-T04, AF-18; D-47, D-71): enquanto a sessão está aberta, ouve o documento
// `Empresas/{empresaId}/Membros/{uid}` da conta. Papel ou permissões mudaram: troca o ator sem trocar a sessão
// (`atualizarAtor`), e as telas, que perguntam "pode fazer esta ação?", mudam junto. Membro desativado, excluído ou
// sem papel nesta loja: para de ouvir e avisa uma vez; o gate tira a conta da loja. O admin da plataforma não é
// acompanhado: o acesso dele vem da claim, não de um membro.
import { acompanharDocumento } from './acompanharDocumento';
import type { ContextoDaSessao } from '@plataforma/aplicacao/portas';
import { acessaLoja } from '@plataforma/aplicacao/participacoes';
import type { Permissoes } from '@plataforma/acesso/acesso';
import type { Leitor } from '@plataforma/infra/leitura';
import { atorDoMembro } from '@plataforma/infra/participacoes/v2';
import { COLECAO_DE_MEMBROS } from '@plataforma/modulo.dados';
import { chaveDaColecao } from '@plataforma/registros/colecoes';
import type { StoreDaSessao } from '@plataforma/ui/sessao/store';

const MEMBROS = chaveDaColecao(COLECAO_DE_MEMBROS);

/** O que é preciso da sessão aberta (`ComposicaoDaSessao`). */
export interface SessaoAcompanhada {
  readonly contexto: ContextoDaSessao;
  readonly sessao: StoreDaSessao;
  readonly dados: { readonly leitor: Pick<Leitor, 'ouvirDocumento'> };
}

/** Os mesmos grupos, na empresa e em cada loja, sem depender da ordem. */
function mesmasPermissoes(a: Permissoes, b: Permissoes): boolean {
  const texto = (p: Permissoes) =>
    JSON.stringify([
      [...p.empresa].sort(),
      Object.entries(p.lojas)
        .filter(([, grupos]) => grupos.length > 0)
        .map(([loja, grupos]) => [loja, [...grupos].sort()])
        .sort(([x], [y]) => String(x).localeCompare(String(y))),
    ]);
  return texto(a) === texto(b);
}

/** Liga o acompanhamento; devolve a função que para. `aoPerderAcesso` é chamado no máximo uma vez. */
export function acompanharMembro(sessao: SessaoAcompanhada, aoPerderAcesso: () => void): () => void {
  if (sessao.sessao.getState().ator.admin) return () => undefined;
  const { uid, lojaId } = sessao.contexto;
  return acompanharDocumento(
    (aoMudar, aoFalhar) => sessao.dados.leitor.ouvirDocumento({ colecao: MEMBROS, id: uid }, aoMudar, aoFalhar),
    (dados) => {
      const ator = atorDoMembro(dados);
      if (!ator || !acessaLoja(ator, lojaId)) {
        aoPerderAcesso();
        return false;
      }
      const estado = sessao.sessao.getState();
      if (!mesmasPermissoes(estado.ator.permissoes, ator.permissoes)) estado.atualizarAtor(ator);
      return true;
    },
    'o membro',
  );
}
