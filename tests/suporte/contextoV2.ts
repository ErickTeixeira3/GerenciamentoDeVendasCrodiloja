// Contexto dos repositórios v2 em memória (F6-T02), no layout `empresas`, para os testes de unidade dos módulos.
// Empresa `emp1`, loja `loja1`, conta `u1`; relógio fixo; ids sequenciais. A auditoria e o uso são declarados aqui
// (os testes podem citar nomes de coleção); o módulo passa as próprias declarações.
import { SEM_LIMITES, type LimitesDoPlano } from '@plataforma/aplicacao/limites';
import { SEM_CONTAGEM_DE_USO, type ContadorDeUso } from '@plataforma/aplicacao/portas';
import { criarGeradorSequencial, criarRelogioManual } from '@plataforma/infra/adaptadores';
import { criarLeitorEmMemoria } from '@plataforma/infra/leitura';
import type { ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';
import { criarBancoEmMemoria, criarUnidadeDeTrabalhoEmMemoria } from '@plataforma/infra/unidadeDeTrabalho/memoria';
import { criarRegistroDeColecoes, declararColecao, type DeclaracaoDeColecao } from '@plataforma/registros/colecoes';
import { criarCaminhos } from '@plataforma/tenancy/caminhos';

export const AGORA_V2 = new Date('2026-12-15T15:00:00Z');
export const EMPRESA_V2 = 'emp1';
export const LOJA_V2 = 'loja1';
export const APP_VERSAO_V2 = '0.0.0+teste';
/** Prefixos dos caminhos no banco em memória. */
export const DA_EMPRESA = `Empresas/${EMPRESA_V2}`;
export const DA_LOJA = `${DA_EMPRESA}/Lojas/${LOJA_V2}`;

const DA_PLATAFORMA = [
  declararColecao('empresa', 'Auditoria', { dono: 'plataforma' }),
  declararColecao('empresa', 'Uso', { dono: 'plataforma', documento: 'atual' }),
  declararColecao('empresa', 'Uso', { dono: 'plataforma' }),
];

export function criarContextoV2EmMemoria(
  declaracoes: readonly DeclaracaoDeColecao[],
  portas: { readonly contadorDeUso?: ContadorDeUso; readonly limites?: LimitesDoPlano } = {},
) {
  const relogio = criarRelogioManual(AGORA_V2);
  const banco = criarBancoEmMemoria(relogio);
  const caminhos = criarCaminhos(
    { tipo: 'empresas' },
    { empresaId: EMPRESA_V2, lojaId: LOJA_V2 },
    criarRegistroDeColecoes([...DA_PLATAFORMA, ...declaracoes]),
  );
  const ctx: ContextoDoRepositorioV2 = {
    leitor: criarLeitorEmMemoria(banco, caminhos),
    unidadeDeTrabalho: criarUnidadeDeTrabalhoEmMemoria(banco, caminhos),
    geradorDeId: criarGeradorSequencial(),
    relogio,
    uid: () => 'u1',
    appVersao: APP_VERSAO_V2,
    auditoria: 'empresa/Auditoria',
    empresaId: EMPRESA_V2,
    lojaId: LOJA_V2,
    contadorDeUso: portas.contadorDeUso ?? SEM_CONTAGEM_DE_USO,
    limites: portas.limites ?? SEM_LIMITES,
  };
  return { banco, caminhos, relogio, ctx };
}

/** A lista que a tela recebe, numa promessa (o primeiro aviso do listener). */
export function primeiraLista<T>(
  ouvir: (aoMudar: (lista: T) => void, aoFalhar: (erro: unknown) => void) => () => void,
) {
  return new Promise<T>((resolver, rejeitar) => {
    const parar = ouvir(
      (lista) => {
        resolver(lista);
        queueMicrotask(() => parar());
      },
      (erro) => rejeitar(erro instanceof Error ? erro : new Error(JSON.stringify(erro))),
    );
  });
}

/** O documento gravado passa no esquema da coleção? Devolve o erro do esquema (ou `null`), para um `expect` só. */
export function erroDoEsquema(
  manifesto: Readonly<Record<string, { readonly esquema: { safeParse(d: unknown): unknown } }>>,
  chave: string,
  dados: unknown,
): unknown {
  const esquemas = manifesto[chave];
  if (!esquemas) return `sem esquema para ${chave}`;
  const r = esquemas.esquema.safeParse(dados) as { success: boolean; error?: unknown };
  return r.success ? null : r.error;
}
