// Adaptadores do navegador para a raiz de composição do app (F3-T09; D-72): Firestore com cache persistente,
// relógio do aparelho, ids gerados no aparelho e `localStorage`. Montada uma vez, na primeira vez que é pedida.
import { criarComposicaoDoApp, type ComposicaoDoApp } from './composicao';
import { SEM_CONTAGEM_DE_USO } from '@plataforma/aplicacao/portas';
import {
  criarArmazenamentoDoNavegador,
  criarGeradorAleatorio,
  RELOGIO_DO_SISTEMA,
} from '@plataforma/infra/adaptadores';
import { db } from '@plataforma/infra/firebase/cliente';
import { criarFonteFirestore } from '@plataforma/infra/fonteDeDados';

let composicao: ComposicaoDoApp | null = null;

export function composicaoDoApp(): ComposicaoDoApp {
  composicao ??= criarComposicaoDoApp({
    criarFonteDeDados: (colecoes) => criarFonteFirestore(db, colecoes),
    relogio: RELOGIO_DO_SISTEMA,
    geradorDeId: criarGeradorAleatorio(),
    armazenamento: criarArmazenamentoDoNavegador(),
    contadorDeUso: SEM_CONTAGEM_DE_USO,
  });
  return composicao;
}
