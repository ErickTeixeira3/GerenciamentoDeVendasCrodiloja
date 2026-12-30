// Contexto dos repositórios v2 em memória (F6-T02), no layout `empresas`, para os testes de unidade dos módulos.
// Empresa `emp1`, loja `loja1`, conta `u1`; relógio fixo; ids sequenciais. A auditoria e o uso são declarados aqui
// (os testes podem citar nomes de coleção); o módulo passa as próprias declarações.
import { SEM_LIMITES, type LimitesDoPlano } from '@plataforma/aplicacao/limites';
import { SEM_CONTAGEM_DE_USO, type ContadorDeUso } from '@plataforma/aplicacao/portas';
import type { Limites } from '@plataforma/assinatura/assinatura';
import { criarGeradorSequencial, criarRelogioManual } from '@plataforma/infra/adaptadores';
import { criarContadorDeUsoV2 } from '@plataforma/infra/contadorDeUso';
import { criarLimitesV2 } from '@plataforma/infra/limites';
import { criarContadoresV2 } from '@plataforma/infra/repositorioBaseV2';
import type { EstadoDaLeitura } from '@plataforma/infra/leitura';
import { criarLeitorEmMemoria } from '@plataforma/infra/leituraEmMemoria';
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
  portas: {
    readonly contadorDeUso?: ContadorDeUso;
    readonly limites?: LimitesDoPlano;
    /** Uso e limites de verdade (`Uso/atual` e a assinatura com estes limites), no lugar das portas acima. */
    readonly plano?: Limites;
  } = {},
) {
  const relogio = criarRelogioManual(AGORA_V2);
  const banco = criarBancoEmMemoria(relogio);
  const caminhos = criarCaminhos(
    { tipo: 'empresas' },
    { empresaId: EMPRESA_V2, lojaId: LOJA_V2 },
    criarRegistroDeColecoes([...DA_PLATAFORMA, ...declaracoes]),
  );
  const leitor = criarLeitorEmMemoria(banco, caminhos);
  const plano = portas.plano;
  const ctx: ContextoDoRepositorioV2 = {
    leitor,
    unidadeDeTrabalho: criarUnidadeDeTrabalhoEmMemoria(banco, caminhos),
    geradorDeId: criarGeradorSequencial(),
    relogio,
    uid: () => 'u1',
    appVersao: APP_VERSAO_V2,
    auditoria: 'empresa/Auditoria',
    empresaId: EMPRESA_V2,
    lojaId: LOJA_V2,
    contadorDeUso: plano
      ? criarContadorDeUsoV2({
          usoAtual: criarContadoresV2('empresa/Uso/atual'),
          usoDoMes: criarContadoresV2('empresa/Uso'),
          fusoHorario: 'America/Sao_Paulo',
        })
      : (portas.contadorDeUso ?? SEM_CONTAGEM_DE_USO),
    limites: plano
      ? criarLimitesV2({ leitor, usoAtual: 'empresa/Uso/atual', assinatura: () => ({ limites: plano }) })
      : (portas.limites ?? SEM_LIMITES),
  };
  // O `Uso/atual` que a M001 cria (T04): todos os cadastros em 0.
  if (plano) {
    banco.semear(`${DA_EMPRESA}/Uso/atual`, {
      lojas: 0,
      produtos: 0,
      depositos: 0,
      membros: 0,
      fotos: 0,
      atualizadoEm: AGORA_V2,
      ultimaOperacao: 'M001',
      schemaVersao: 2,
    });
  }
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

/**
 * O listener tipado (`ouvir`, com o estado da leitura; F13-T01) no formato `(aoMudar, aoFalhar)` de `primeiraLista` e
 * do `esperarAviso` da integração: cada valor pronto vai para `aoMudar`, e a falha para `aoFalhar`.
 */
export const valoresDe =
  <T>(ouvir: (aoMudar: (estado: EstadoDaLeitura<T>) => void) => () => void) =>
  (aoMudar: (valor: T) => void, aoFalhar: (erro: unknown) => void): (() => void) =>
    ouvir((estado) => {
      if (estado.situacao === 'pronto') aoMudar(estado.valor);
      if (estado.situacao === 'erro') aoFalhar(estado.erro);
    });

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

type Manifesto = Parameters<typeof erroDoEsquema>[0];

/**
 * Os documentos do banco que não passam no esquema: cada caminho vai para a 1ª regra `[prefixo ou RegExp, manifesto, chave]`
 * que o cobre (os caminhos sem regra, ou com o manifesto `null`, são ignorados). Devolve `[caminho, erro]`, para um `expect(...).toEqual([])`.
 */
export function errosDosEsquemas(
  banco: { caminhos(): string[]; ler(caminho: string): unknown },
  regras: readonly (readonly [caminho: string | RegExp, manifesto: Manifesto | null, chave: string])[],
): [string, unknown][] {
  const erros: [string, unknown][] = [];
  for (const caminho of banco.caminhos()) {
    const regra = regras.find(([p]) => (typeof p === 'string' ? caminho.startsWith(p) : p.test(caminho)));
    const erro = regra?.[1] ? erroDoEsquema(regra[1], regra[2], banco.ler(caminho)) : null;
    if (erro !== null) erros.push([caminho, erro]);
  }
  return erros;
}
