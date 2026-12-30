// Adaptador em memória da Unidade de Trabalho (F3-T09; D-72): o banco dos testes dos casos de uso. Segue o
// Firestore no que os casos de uso dependem: caminhos montados por `caminhos.ts`, `update` de documento que não
// existe falha, campos `a.b` no `update`, `set` com `merge` mescla mapas, lote e transação atômicos, transação só com
// rede. Desde a F15-T01 (AF-35), os dois adaptadores passam pela mesma suíte de contrato (`tests/suporte/contrato`), e
// este recusa o dado que o Firestore recusa (`undefined`, lista dentro de lista) e devolve como falha o erro lançado na
// transação ou ao montar o lote. É mais estrito em um ponto: `criar` recusa documento que já existe, como as regras da F6 (o Firestore, com
// as regras de hoje, sobrescreveria). O horário do servidor vira um `Date` do relógio dado.
//
// Sem rede (`definirConexao(false)`), o lote é aplicado na hora, como no cache local, e a confirmação do servidor
// fica pendente até a conexão voltar; a transação falha com `rede.indisponivel`.
import { erroApp, falha, sucesso, type Result } from '../../dominio/erros';
import type { Relogio } from '../../aplicacao/portas';
import {
  acumularEscritas,
  conferirTamanhoDoLote,
  conferirVersao,
  ehObjetoSimples,
  ValorEspecial,
  type Alvo,
  type Dados,
  type Operacao,
  type Transacao,
  type UnidadeDeTrabalho,
} from '../../aplicacao/unidadeDeTrabalho';
import type { CaminhosDeLeitura } from '../../tenancy/caminhos';
import { erroDoFirebase } from '../firebase/erros';

type Documento = Record<string, unknown>;

export interface BancoEmMemoria {
  /** Cópia do documento, ou `null`. */
  ler(caminho: string): Documento | null;
  /** Grava um documento direto (preparação dos testes). */
  semear(caminho: string, dados: Dados): void;
  caminhos(): string[];
  definirConexao(online: boolean): void;
  readonly enviosPendentes: number;
  /** Uso interno dos adaptadores. */
  readonly interno: {
    readonly documentos: Map<string, Documento>;
    readonly relogio: Relogio;
    online: boolean;
    readonly pendentes: (() => void)[];
    readonly ouvintes: Set<() => void>;
  };
  /** Avisa a cada gravação (base do leitor em memória). Devolve o cancelamento. */
  observar(aviso: () => void): () => void;
}

export function clonar<T>(valor: T): T {
  if (valor instanceof Date) return new Date(valor) as T;
  if (Array.isArray(valor)) return valor.map(clonar) as T;
  if (ehObjetoSimples(valor)) return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, clonar(v)])) as T;
  return valor;
}

export function iguais(a: unknown, b: unknown): boolean {
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => iguais(x, b[i]));
  if (ehObjetoSimples(a) && ehObjetoSimples(b)) {
    const chaves = Object.keys(a);
    return chaves.length === Object.keys(b).length && chaves.every((k) => k in b && iguais(a[k], b[k]));
  }
  return Object.is(a, b);
}

export function criarBancoEmMemoria(relogio: Relogio = { agora: () => new Date() }): BancoEmMemoria {
  const interno = {
    documentos: new Map<string, Documento>(),
    relogio,
    online: true,
    pendentes: [] as (() => void)[],
    ouvintes: new Set<() => void>(),
  };
  return {
    interno,
    ler: (caminho) => (interno.documentos.has(caminho) ? clonar(interno.documentos.get(caminho) as Documento) : null),
    semear: (caminho, dados) => {
      interno.documentos.set(caminho, clonar({ ...dados }));
      for (const avisar of interno.ouvintes) avisar();
    },
    observar(aviso) {
      interno.ouvintes.add(aviso);
      return () => interno.ouvintes.delete(aviso);
    },
    caminhos: () => [...interno.documentos.keys()].sort(),
    definirConexao(online) {
      interno.online = online;
      if (online) for (const confirmar of interno.pendentes.splice(0)) confirmar();
    },
    get enviosPendentes() {
      return interno.pendentes.length;
    },
  };
}

/**
 * O dado tem algo que o Firestore não grava? `undefined`, lista dentro de lista, ou um valor que o banco resolve (hora
 * do servidor, incremento, união) dentro de uma lista.
 */
function temDadoInvalido(valor: unknown, naLista = false): boolean {
  if (valor === undefined) return true;
  if (valor instanceof ValorEspecial) {
    return (naLista && valor.tipo !== 'referencia') || valor.itens.some((item) => temDadoInvalido(item, true));
  }
  if (Array.isArray(valor)) return naLista || valor.some((item) => temDadoInvalido(item, true));
  return ehObjetoSimples(valor) && Object.values(valor).some((v) => temDadoInvalido(v, false));
}

/** Hora da gravação e caminho das referências. */
interface Contexto {
  readonly agora: Date;
  readonly caminhoDe: (alvo: Alvo) => string;
}

function resolver(novo: unknown, atual: unknown, ctx: Contexto): unknown {
  if (novo instanceof ValorEspecial) {
    if (novo.tipo === 'horaDoServidor') return new Date(ctx.agora);
    if (novo.tipo === 'referencia') return { id: novo.alvo?.id ?? '', caminho: ctx.caminhoDe(novo.alvo as Alvo) };
    if (novo.tipo === 'incremento') return (typeof atual === 'number' ? atual : 0) + novo.numero;
    const lista = Array.isArray(atual) ? [...atual] : [];
    for (const item of novo.itens) if (!lista.some((x) => iguais(x, item))) lista.push(clonar(item));
    return lista;
  }
  if (Array.isArray(novo)) return novo.map((x) => resolver(x, undefined, ctx));
  if (ehObjetoSimples(novo)) {
    return Object.fromEntries(Object.entries(novo).map(([k, v]) => [k, resolver(v, undefined, ctx)]));
  }
  return novo;
}

function mesclar(destino: Documento, dados: Dados, ctx: Contexto): void {
  for (const [campo, valor] of Object.entries(dados)) {
    const atual = destino[campo];
    // O mapa vazio não tem o que mesclar: o `merge` do Firestore o grava no lugar do que havia.
    if (ehObjetoSimples(valor) && ehObjetoSimples(atual) && Object.keys(valor).length > 0) mesclar(atual, valor, ctx);
    else destino[campo] = resolver(valor, atual, ctx);
  }
}

function definirCampo(destino: Documento, caminho: string, valor: unknown, ctx: Contexto): void {
  const partes = caminho.split('.');
  const ultima = partes.pop() as string;
  let mapa = destino;
  for (const parte of partes) {
    if (!ehObjetoSimples(mapa[parte])) mapa[parte] = {};
    mapa = mapa[parte] as Documento;
  }
  mapa[ultima] = resolver(valor, mapa[ultima], ctx);
}

/** Aplica as operações; o que o SDK lançaria (caminho recusado, dado inválido) vira a falha traduzida, sem gravar. */
function aplicar(
  banco: BancoEmMemoria,
  caminhoDe: (alvo: Alvo) => string,
  operacoes: readonly Operacao[],
): Result<void> {
  try {
    return aplicarTudo(banco, caminhoDe, operacoes);
  } catch (causa) {
    return falha(erroDoFirebase(causa));
  }
}

/** Aplica as operações numa cópia dos documentos tocados; só grava tudo se nenhuma falhar. */
function aplicarTudo(
  banco: BancoEmMemoria,
  caminhoDe: (alvo: Alvo) => string,
  operacoes: readonly Operacao[],
): Result<void> {
  const { documentos, relogio } = banco.interno;
  const ctx: Contexto = { agora: relogio.agora(), caminhoDe };
  const copia = new Map<string, Documento | null>();
  const atual = (caminho: string) => {
    if (!copia.has(caminho)) copia.set(caminho, banco.ler(caminho));
    return copia.get(caminho) ?? null;
  };
  const caminhosDasOperacoes = operacoes.map((op) => caminhoDe(op.alvo));
  const invalida = operacoes.findIndex((op) => temDadoInvalido(op.dados));
  if (invalida >= 0) {
    return falha(erroApp('dados.invalidos', { detalhes: { caminho: caminhosDasOperacoes[invalida] } }));
  }
  for (const [i, op] of operacoes.entries()) {
    const caminho = caminhosDasOperacoes[i] as string;
    const existente = atual(caminho);
    if (op.tipo === 'criar') {
      if (existente) return falha(erroApp('documento.existente', { detalhes: { caminho } }));
      copia.set(caminho, resolver(op.dados, undefined, ctx) as Documento);
    } else if (op.tipo === 'mesclar') {
      const doc = existente ?? {};
      mesclar(doc, op.dados, ctx);
      copia.set(caminho, doc);
    } else {
      if (!existente) return falha(erroApp('documento.inexistente', { detalhes: { caminho } }));
      for (const [campo, valor] of Object.entries(op.dados)) definirCampo(existente, campo, valor, ctx);
    }
  }
  for (const [caminho, doc] of copia) if (doc) documentos.set(caminho, doc);
  for (const avisar of banco.interno.ouvintes) avisar();
  return sucesso(undefined);
}

export function criarUnidadeDeTrabalhoEmMemoria(banco: BancoEmMemoria, caminhos: CaminhosDeLeitura): UnidadeDeTrabalho {
  const caminhoDe = (alvo: Alvo) =>
    alvo.versao === undefined
      ? caminhos.documento(alvo.colecao, alvo.id)
      : caminhos.versao(alvo.colecao, alvo.id, alvo.versao);
  return {
    lote() {
      const { escritas, operacoes, fechar } = acumularEscritas();
      return {
        ...escritas,
        get operacoes() {
          return operacoes.length;
        },
        enviar() {
          fechar();
          const tamanho = conferirTamanhoDoLote(operacoes.length);
          if (!tamanho.ok) return tamanho;
          const local = aplicar(banco, caminhoDe, operacoes);
          if (!local.ok) return local;
          if (banco.interno.online) return sucesso({ noServidor: Promise.resolve(sucesso(undefined)) });
          const noServidor = new Promise<Result<void>>((resolve) => {
            banco.interno.pendentes.push(() => resolve(sucesso(undefined)));
          });
          return sucesso({ noServidor });
        },
      };
    },

    async emTransacao<T>(executar: (t: Transacao) => Promise<Result<T>>): Promise<Result<T>> {
      if (!banco.interno.online) return falha(erroApp('rede.indisponivel'));
      const { escritas, operacoes, fechar } = acumularEscritas();
      const ler = async (alvo: Alvo): Promise<Dados | null> => Promise.resolve(banco.ler(caminhoDe(alvo)));
      try {
        const resultado = await executar({
          ...escritas,
          ler,
          exigirVersao: async (alvo, versao) => conferirVersao(await ler(alvo), alvo, versao),
        });
        fechar();
        if (!resultado.ok) return resultado;
        const gravado = aplicar(banco, caminhoDe, operacoes);
        return gravado.ok ? resultado : gravado;
      } catch (causa) {
        return falha(erroDoFirebase(causa));
      }
    },
  };
}
