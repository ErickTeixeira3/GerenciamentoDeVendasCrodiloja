// Contêiner lazy da rota `/convite/:empresaId/:conviteId` (F8-T11): carrega a composição só quando acessada,
// mantendo o bundle da abertura (login) enxuto (DoD-16). Desde a F12-T05 (AF-19): a conta que entra pelo convite
// prepara o aparelho (`prepararConta`) e sai só sem envios pendentes (`sairDaConta`), como no resto do app (F4-T06).
import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
import { TelaDeConvite } from '@modulos/equipe/publico/ui/convite';

import { autenticacao } from './autenticacao.firebase';
import type { ComposicaoDoApp } from './composicao';
import { composicaoDoApp, prepararConta, sairDaConta } from './composicao.firebase';

/**
 * O aceite pede a composição a cada chamada: preparar o aparelho para outra conta descarta o Firestore da anterior, e
 * a leitura e o aceite usam o novo.
 */
const aceite: ComposicaoDoApp['convitePublico'] = {
  lerConvite: (empresaId, conviteId) => composicaoDoApp().convitePublico.lerConvite(empresaId, conviteId),
  aceitarConvite: (empresaId, convite, conta, nome) =>
    composicaoDoApp().convitePublico.aceitarConvite(empresaId, convite, conta, nome),
};

export function TelaDeConviteRota({
  empresaId,
  conviteId,
  conta,
  aoConcluir,
  aoIrParaLogin,
}: {
  readonly empresaId: string;
  readonly conviteId: string;
  readonly conta: ContaLogada | null;
  readonly aoConcluir: () => void;
  readonly aoIrParaLogin: () => void;
}) {
  return (
    <TelaDeConvite
      empresaId={empresaId}
      conviteId={conviteId}
      conta={conta}
      autenticacao={autenticacao()}
      aceite={aceite}
      prepararConta={prepararConta}
      sair={sairDaConta}
      aoConcluir={aoConcluir}
      aoIrParaLogin={aoIrParaLogin}
    />
  );
}
