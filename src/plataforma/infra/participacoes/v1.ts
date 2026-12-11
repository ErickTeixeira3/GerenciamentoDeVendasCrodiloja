// Participações v1, fixas (F4-T01.a; D-70; plano §4.7, "Até a F6"). Enquanto os dados estão na raiz, a empresa é
// só a Crodiloja e a equipe são as 3 contas das regras de contenção (`firestore.rules`, R-0006), com os papéis da
// D-70. Sai na F6, quando as participações passam a vir de `Empresas/{empresaId}/Membros/{uid}`.
import type { FonteDeParticipacoes, Participacao, ParticipacoesDaConta } from '../../aplicacao/participacoes';
import { resolverPermissoes, type PapelDaEmpresa } from '../../acesso/acesso';
import { sucesso } from '../../dominio/erros';

const EMPRESA_V1 = 'crodiloja';

/** Os UIDs são os do `firestore.rules`; os e-mails não ficam no repositório. */
const MEMBROS_V1: Readonly<Record<string, PapelDaEmpresa>> = {
  Lul5uQB8UNNxoDjoSF8DfjFKvUE3: 'titular', // mar…
  fnJCZrjfmma5cxMYS1PeC4bRq3b2: 'gerente', // cro…
};

/** Admin da plataforma: não é membro de nenhuma empresa (D-70). */
const ADMINS_V1: readonly string[] = ['wItVVPfRweVF1eItgSFnXQOW1qk1']; // eri…

const participacaoV1 = (papel: PapelDaEmpresa): Participacao => ({
  empresaId: EMPRESA_V1,
  papelEmpresa: papel,
  lojas: {},
  permissoes: resolverPermissoes(papel, {}),
});

/** Até a F6, a única empresa tem uma loja só (os dados na raiz). */
const LOJAS_V1: Readonly<Record<string, readonly string[]>> = { [EMPRESA_V1]: ['principal'] };

export function participacoesV1(uid: string): ParticipacoesDaConta {
  const papel = MEMBROS_V1[uid];
  const admin = ADMINS_V1.includes(uid);
  return {
    admin,
    participacoes: papel ? [participacaoV1(papel)] : [],
    ...(admin || papel ? { lojasPorEmpresa: LOJAS_V1 } : {}),
  };
}

export const PARTICIPACOES_V1: FonteDeParticipacoes = {
  daConta: (uid) => Promise.resolve(sucesso(participacoesV1(uid))),
};
