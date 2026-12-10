// Abre a sessão da conta logada e a devolve quando estiver aberta (F4-T01.a). Só vale a sessão da conta logada: na
// troca de conta, a anterior deixa de valer na hora. Até a F4-T06, a loja é a de hoje (raiz); depois, o gate a escolhe.
import { useEffect, useState } from 'react';

import type { ComposicaoDaSessao } from './composicao';
import { abrirSessaoDaConta } from './composicao.firebase';
import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';

export function useSessaoDaConta(conta: ContaLogada | null): ComposicaoDaSessao | null {
  const [aberta, setAberta] = useState<ComposicaoDaSessao | null>(null);
  useEffect(() => {
    if (!conta) return;
    let valendo = true;
    abrirSessaoDaConta(conta).then(
      (sessao) => valendo && setAberta(sessao),
      (erro: unknown) => console.error('Erro ao abrir a sessão:', erro),
    );
    return () => {
      valendo = false;
    };
  }, [conta]);
  return conta && aberta?.contexto.uid === conta.uid ? aberta : null;
}
