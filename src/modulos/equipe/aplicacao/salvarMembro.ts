// Salvar um membro da equipe (F12-T03; AF-16, plano §5.3 item 6, D-93). As regras da equipe valem aqui, e não só na
// tela: primeiro o que se confere só com a mudança (ninguém muda o próprio membro, só o admin mexe no titular, todo
// membro ativo tem um papel) e quem pode mexer no membro; depois, na transação da gravação, as invariantes contra os
// membros lidos do servidor (um titular ativo só; a loja ativa não perde quem a administre). A tela só mostra o motivo.
import type { AcaoDef, Ator } from '@plataforma/acesso/acesso';
import { erroApp, falha, sucesso, type Result } from '@plataforma/dominio/erros';
import type { Registro } from '@plataforma/registros/registro';

import type { RepositorioDeEquipe } from './equipe';
import {
  escopoDeGestaoDaEquipe,
  lojaDaEquipeVista,
  podeGerirMembro,
  validarInvariantesDaEquipe,
  validarMudancaDoMembro,
  type EntradaDeMembro,
  type MembroDaEquipe,
  type ResultadoDaValidacaoDeEquipe,
} from './membros';

/** Quem salva: o ator da sessão, a conta, a loja aberta e as ações declaradas. */
export interface QuemMexeNaEquipe {
  readonly ator: Ator;
  readonly uid: string;
  readonly lojaId: string | undefined;
  readonly acoes: Registro<AcaoDef>;
}

export interface PedidoDeMembro {
  readonly entrada: EntradaDeMembro;
  /** O membro como a tela o mostra (nulo no membro novo). As invariantes usam o do servidor, lido na transação. */
  readonly anterior: MembroDaEquipe | null;
  /** As lojas ativas da empresa, como a tela as lista. */
  readonly lojasAtivas: readonly string[];
}

/** A recusa vira o erro `equipe.<motivo>`, que a tela mostra pelo catálogo (`erro.equipe.<motivo>`). */
function comoResultado(validacao: ResultadoDaValidacaoDeEquipe): Result<void> {
  if (validacao.valido || !validacao.erro) return sucesso(undefined);
  const detalhes = validacao.lojaSemGestorId ? { detalhes: { lojaId: validacao.lojaSemGestorId } } : {};
  return falha(erroApp(`equipe.${validacao.erro}`, detalhes));
}

export async function salvarMembroDaEquipe(
  repositorio: Pick<RepositorioDeEquipe, 'salvarMembro'>,
  quem: QuemMexeNaEquipe,
  pedido: PedidoDeMembro,
): Promise<Result<void>> {
  const { entrada, anterior, lojasAtivas } = pedido;
  const previa = validarMudancaDoMembro(entrada, anterior, quem.uid, quem.ator.admin);
  if (!previa.valido) return comoResultado(previa);
  if (!podeGerirMembro(quem.ator, quem.uid, anterior ?? entrada, quem.lojaId, quem.acoes, entrada)) {
    return falha(erroApp('acesso.negado'));
  }
  // O gerente de uma loja só lê a equipe dela (D-94), e só mexe em vendedores, que não mudam as invariantes.
  const soDaLoja = lojaDaEquipeVista(escopoDeGestaoDaEquipe(quem.ator, quem.lojaId, quem.acoes), quem.lojaId);
  return repositorio.salvarMembro(
    entrada,
    (membros) => comoResultado(validarInvariantesDaEquipe(membros, lojasAtivas, entrada, quem.uid, quem.ator.admin)),
    soDaLoja,
  );
}
