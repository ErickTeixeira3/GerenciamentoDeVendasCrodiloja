// Contêiner lazy da rota `/convite/:empresaId/:conviteId` (F8-T11): carrega a composição só quando acessada,
// mantendo o bundle da abertura (login) enxuto (DoD-16).
import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
import { TelaDeConvite } from '@modulos/equipe/publico/ui/convite';

import { autenticacao } from './autenticacao.firebase';
import { composicaoDoApp } from './composicao.firebase';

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
  const app = composicaoDoApp();
  return (
    <TelaDeConvite
      empresaId={empresaId}
      conviteId={conviteId}
      conta={conta}
      autenticacao={autenticacao()}
      aceite={app.convitePublico}
      aoConcluir={aoConcluir}
      aoIrParaLogin={aoIrParaLogin}
    />
  );
}
