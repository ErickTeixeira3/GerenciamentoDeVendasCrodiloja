// Registro de erros do app (F8-T08; D-78; plano §5.1 e §5.2): id determinístico `{uid}-{AAAA-MM-DD}-{hash}`,
// limites de tamanho conforme `ESQUEMA_DO_ERRO_DO_APP` (mensagem ≤ 2000, pilha ≤ 8192, rota ≤ 500, appVersao ≤ 80).
import { diaNoFuso } from './datas';

const MAX_ROTA = 500;
const MAX_MENSAGEM = 2000;
const MAX_PILHA = 8192;
const MAX_VERSAO = 80;
const FUSO_PADRAO = 'America/Sao_Paulo';

export type ValorDeContexto = string | number | boolean | null;

export interface EntradaDeErroDoApp {
  readonly uid: string;
  readonly agora: Date;
  readonly appVersao: string;
  readonly rota: string;
  readonly erro: unknown;
  readonly empresaId?: string | null;
  readonly lojaId?: string | null;
  readonly contexto?: Readonly<Record<string, unknown>>;
  readonly fusoHorario?: string;
}

export interface ErroDoAppPreparado {
  readonly id: string;
  readonly dados: {
    readonly empresaId: string | null;
    readonly lojaId: string | null;
    readonly appVersao: string;
    readonly rota: string;
    readonly mensagem: string;
    readonly pilha: string;
    readonly contexto: Record<string, ValorDeContexto>;
  };
}

/** Hash FNV-1a 32 bits em 8 dígitos hexadecimais, determinístico e sem dependência externa. */
export function hashFnv1a(texto: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < texto.length; i += 1) {
    hash ^= texto.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function extrairMensagemEPilha(erro: unknown): { readonly mensagem: string; readonly pilha: string } {
  if (erro instanceof Error) {
    return {
      mensagem: (erro.message || erro.name || 'Erro desconhecido').slice(0, MAX_MENSAGEM),
      pilha: (erro.stack ?? '').slice(0, MAX_PILHA),
    };
  }
  const texto =
    typeof erro === 'string' ? erro : erro === null || erro === undefined ? 'Erro desconhecido' : String(erro);
  return { mensagem: texto.slice(0, MAX_MENSAGEM), pilha: '' };
}

export function sanitizarContexto(contexto?: Readonly<Record<string, unknown>>): Record<string, ValorDeContexto> {
  if (!contexto) return {};
  const saida: Record<string, ValorDeContexto> = {};
  for (const [chave, valor] of Object.entries(contexto)) {
    if (typeof valor === 'string') saida[chave] = valor.slice(0, 500);
    else if (typeof valor === 'number' && Number.isFinite(valor)) saida[chave] = valor;
    else if (typeof valor === 'boolean' || valor === null) saida[chave] = valor;
  }
  return saida;
}

/** Id determinístico `{uid}-{AAAA-MM-DD}-{hash}` (um documento por erro, conta e dia, D-78). */
export function idDoErroDoApp(uid: string, dia: string, rota: string, mensagem: string, pilha: string): string {
  const primeiraLinha = pilha.split('\n')[1]?.trim() ?? '';
  return `${uid}-${dia}-${hashFnv1a(`${rota}|${mensagem}|${primeiraLinha}`)}`;
}

export function prepararErroDoApp(entrada: EntradaDeErroDoApp): ErroDoAppPreparado {
  const { mensagem, pilha } = extrairMensagemEPilha(entrada.erro);
  const rota = entrada.rota.slice(0, MAX_ROTA);
  const dia = diaNoFuso(entrada.agora, entrada.fusoHorario ?? FUSO_PADRAO);
  const id = idDoErroDoApp(entrada.uid, dia, rota, mensagem, pilha);
  return {
    id,
    dados: {
      empresaId: entrada.empresaId ?? null,
      lojaId: entrada.lojaId ?? null,
      appVersao: entrada.appVersao.slice(0, MAX_VERSAO),
      rota,
      mensagem,
      pilha,
      contexto: sanitizarContexto(entrada.contexto),
    },
  };
}
