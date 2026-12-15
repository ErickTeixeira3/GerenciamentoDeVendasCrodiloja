// Empresas que as migrações sabem importar da raiz (F6-T04; plano §6.3). Hoje, só a Crodiloja (D-56, D-70): os dados
// v1 da raiz viram `Empresas/crodiloja/…`, com a loja `principal`. Os UIDs são os das regras de contenção e das
// participações v1 (`src/plataforma/infra/participacoes/v1.ts`); os e-mails não ficam no repositório.

export interface DadosDeTeste {
  /** Nomes (sem acento e sem diferença de maiúsculas) das origens de teste; as vendas e a regra delas também são. */
  readonly origens: readonly string[];
  /** Nomes dos depósitos de teste: o saldo fica zerado (D-35) e o depósito recebe exclusão lógica (M014). */
  readonly depositos: readonly string[];
}

export interface ConfigDaEmpresa {
  readonly empresaId: string;
  readonly lojaId: string;
  readonly nome: string;
  readonly nomeDaLoja: string;
  readonly fusoHorario: string;
  readonly planoId: string;
  /** Titular da empresa (D-70). */
  readonly titularUid: string;
  /** Gerentes da empresa (D-57, D-70). */
  readonly gerentesUids: readonly string[];
  /** Admins da plataforma: recebem a claim `plataformaAdmin` e não são membros (D-57, D-70). */
  readonly adminsUids: readonly string[];
  readonly dadosDeTeste: DadosDeTeste;
}

export const EMPRESAS: Readonly<Record<string, ConfigDaEmpresa>> = {
  crodiloja: {
    empresaId: 'crodiloja',
    lojaId: 'principal',
    nome: 'Crodiloja',
    nomeDaLoja: 'Loja principal',
    fusoHorario: 'America/Sao_Paulo',
    planoId: 'interno',
    titularUid: 'Lul5uQB8UNNxoDjoSF8DfjFKvUE3', // mar…
    gerentesUids: ['fnJCZrjfmma5cxMYS1PeC4bRq3b2'], // cro…
    adminsUids: ['wItVVPfRweVF1eItgSFnXQOW1qk1'], // eri…
    dadosDeTeste: { origens: ['evento teste'], depositos: ['testes'] },
  },
};

export function configDaEmpresa(empresaId: string | undefined): ConfigDaEmpresa {
  const config = empresaId ? EMPRESAS[empresaId] : undefined;
  if (!config) {
    throw new Error(
      `Empresa desconhecida para a migração: ${empresaId ?? '(nenhuma)'}. Conhecidas: ${Object.keys(EMPRESAS).join(', ')}.`,
    );
  }
  return config;
}
