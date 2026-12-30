// Um documento que a sessão aberta acompanha (F12-T04, F15-T05.d; AF-18, AF-66): o membro da conta
// (`acompanharMembro.ts`) e a empresa (`entradaNaLoja.ts`). `aoMudar` devolve `false` quando a conta não pode mais ficar
// na loja: a escuta para ali, e um aviso atrasado é ignorado.
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';

export type OuvirDocumento = (aoMudar: (dados: Dados | null) => void, aoFalhar: (erro: unknown) => void) => () => void;

/** Liga a escuta; devolve a função que para. `rotulo` é o do console, quando a escuta falha. */
export function acompanharDocumento(
  ouvir: OuvirDocumento,
  aoMudar: (dados: Dados) => boolean,
  rotulo: string,
): () => void {
  let encerrado = false;
  let parar: (() => void) | null = null;
  const encerrar = () => {
    encerrado = true;
    parar?.();
    parar = null;
  };
  const desligar = ouvir(
    (dados) => {
      // Sem o documento, nada muda: ele nunca é apagado (exclusão lógica, regra 10); fora da rede, o cache do aparelho
      // pode ainda não tê-lo, e isso não tira ninguém da loja.
      if (encerrado || dados === null) return;
      if (!aoMudar(dados)) encerrar();
    },
    // Uma falha da escuta não tira ninguém da loja: as regras continuam conferindo cada gravação (F12-T07). Ela fica no
    // console (F14-T05).
    (erro) => console.error(`Erro ao acompanhar ${rotulo} da sessão:`, erro),
  );
  if (encerrado) desligar();
  else parar = desligar;
  return encerrar;
}
