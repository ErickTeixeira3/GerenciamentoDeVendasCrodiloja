// Suporte dos testes das regras v2 (F6-T06.b): o ambiente no emulador, os dados sintéticos (duas empresas, a A com
// três lojas, uma encerrada, e a B com uma loja de mesmo id), as contas de cada papel e a gravação de uma entidade
// como o app grava (a entidade, a auditoria `{Entidade}-{id}-{versao}`, as `Versoes` e o contador do plano no mesmo
// lote). Nada aqui vem dos dados reais.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  doc,
  type DocumentReference,
  type Firestore,
  getDoc,
  increment,
  serverTimestamp,
  type WriteBatch,
  writeBatch,
} from 'firebase/firestore';

import { COLECOES_DECLARADAS } from '@app/modulos';
import { resolverPermissoes } from '@plataforma/acesso/acesso';
import { criarRegistroDeColecoes } from '@plataforma/registros/colecoes';
import { criarCaminhos } from '@plataforma/tenancy/caminhos';

import { configuracaoDoEmulador } from '../../../scripts/emu/portas.mjs';
import { PASTA_DA_COBERTURA, resumirCobertura } from './cobertura.global';
import { documentoValido, ONTEM } from './documentos';

export const REGRAS_V2 = readFileSync('firestore.rules', 'utf8');

export const A = 'emp-a';
export const B = 'emp-b';
export const L1 = 'loja-1';
export const L2 = 'loja-2';
/** Loja encerrada da empresa A. */
export const L3 = 'loja-3';
export const DEP1 = 'dep-1';
export const DEP2 = 'dep-2';

/** As contas. O admin só tem a claim; os outros são membros (ou não) das empresas. */
export const ADMIN = 'admin-plataforma';
export const TITULAR = 'titular-a';
export const GERENTE_EMPRESA = 'gerente-a';
export const GERENTE_LOJA = 'gerente-loja-1';
export const VENDEDOR = 'vendedor-loja-1';
export const VENDEDOR_L2 = 'vendedor-loja-2';
export const VENDEDOR_L3 = 'vendedor-loja-3';
export const INATIVO = 'vendedor-inativo';
export const TITULAR_B = 'titular-b';
export const VENDEDOR_B = 'vendedor-b-loja-1';
export const SEM_EMPRESA = 'sem-empresa';

export type Papel = 'admin' | 'titular' | 'gerenteEmpresa' | 'gerenteLoja' | 'vendedor';
export const CONTA_DO_PAPEL: Readonly<Record<Papel, string>> = {
  admin: ADMIN,
  titular: TITULAR,
  gerenteEmpresa: GERENTE_EMPRESA,
  gerenteLoja: GERENTE_LOJA,
  vendedor: VENDEDOR,
};

export const SEM_LIMITES = {
  lojas: null,
  produtos: null,
  depositos: null,
  membros: null,
  fotos: null,
  vendasMes: null,
};

let ambiente: RulesTestEnvironment;
let projetoDoArquivo = '';
let regrasDoArquivo = '';

/**
 * Sobe o ambiente num projeto próprio do arquivo de teste (`<projeto>-<arquivo>`): cada projeto guarda a sua
 * cobertura das regras, que o `encerrarAmbiente` salva para o relatório final (globalSetup).
 */
export async function iniciarAmbiente(arquivo: string, regras = REGRAS_V2): Promise<RulesTestEnvironment> {
  const { projeto, emuladores } = configuracaoDoEmulador(process.env);
  projetoDoArquivo = `${projeto}-${arquivo}`;
  regrasDoArquivo = regras;
  ambiente = await initializeTestEnvironment({
    projectId: projetoDoArquivo,
    firestore: { rules: regras, host: emuladores.firestore.host, port: emuladores.firestore.port },
  });
  return ambiente;
}

export async function encerrarAmbiente(): Promise<void> {
  if (regrasDoArquivo === REGRAS_V2) {
    const { host, port } = configuracaoDoEmulador(process.env).emuladores.firestore;
    const r = await fetch(`http://${host}:${port}/emulator/v1/projects/${projetoDoArquivo}:ruleCoverage`);
    mkdirSync(PASTA_DA_COBERTURA, { recursive: true });
    writeFileSync(
      path.join(PASTA_DA_COBERTURA, `${projetoDoArquivo}.json`),
      JSON.stringify(resumirCobertura(await r.json())),
    );
  }
  await ambiente.cleanup();
}

const REGISTRO_DE_COLECOES = criarRegistroDeColecoes(COLECOES_DECLARADAS);

/** Os caminhos v2 de uma loja (layout `empresas`), pelas declarações dos módulos. */
export const caminhos = (empresaId = A, lojaId = L1) =>
  criarCaminhos({ tipo: 'empresas' }, { empresaId, lojaId }, REGISTRO_DE_COLECOES);

/** Lê um documento como a conta (`null` = sem login). */
export const ler = (uid: string | null, caminho: string) => getDoc(doc(banco(uid), caminho));

/** O Firestore de uma conta (o admin ganha a claim `plataformaAdmin`); `null` = sem login. */
export function banco(uid: string | null, extraClaims: Record<string, unknown> = {}): Firestore {
  if (uid === null) return ambiente.unauthenticatedContext().firestore() as unknown as Firestore;
  const claims = { ...(uid === ADMIN ? { plataformaAdmin: true } : {}), ...extraClaims };
  return ambiente.authenticatedContext(uid, claims).firestore() as unknown as Firestore;
}

/** Grava sem regras (a semente e os ajustes de cada teste). */
export function semRegras(gravar: (db: Firestore) => Promise<unknown>): Promise<void> {
  return ambiente.withSecurityRulesDisabled(async (contexto) => {
    await gravar(contexto.firestore() as unknown as Firestore);
  });
}

// ——— Documentos da semente ———

const metadadosAntigos = (versao = 1) => ({
  criadoEm: ONTEM,
  criadoPorUid: 'semente',
  atualizadoEm: ONTEM,
  atualizadoPorUid: 'semente',
  versao,
  schemaVersao: 2,
  excluido: false,
  excluidoEm: null,
  excluidoPorUid: null,
});

export const contadorAntigo = (ultimaOperacao = 'Semente-x-1') => ({
  atualizadoEm: ONTEM,
  ultimaOperacao,
  schemaVersao: 2,
});

export function empresa(sobrescrever: Record<string, unknown> = {}) {
  return documentoValido('global/Empresas', {
    ...metadadosAntigos(),
    nome: 'Empresa',
    situacao: 'ativa',
    assinatura: {
      planoId: 'interno',
      planoVersao: 1,
      limites: SEM_LIMITES,
      recursos: {},
      testeAte: null,
      desde: ONTEM,
    },
    titularUid: TITULAR,
    situacaoLojas: { [L1]: 'ativa', [L2]: 'ativa', [L3]: 'encerrada' },
    formatoDosDados: 2,
    ...sobrescrever,
  });
}

export const loja = (nome: string, situacao = 'ativa') =>
  documentoValido('empresa/Lojas', {
    ...metadadosAntigos(),
    nome,
    situacao,
    localizacao: { pais: 'BR', moeda: 'BRL', idioma: 'pt-BR', fusoHorario: 'America/Sao_Paulo' },
    marca: { logo: null, tema: 'claro' },
  });

export function membro(
  uid: string,
  papelEmpresa: 'titular' | 'gerente' | null,
  lojas: Record<string, 'gerente' | 'vendedor'>,
  ativo = true,
) {
  return documentoValido('empresa/Membros', {
    ...metadadosAntigos(),
    uid,
    nome: uid,
    papelEmpresa,
    lojas,
    permissoes: resolverPermissoes(papelEmpresa, lojas),
    ativo,
  });
}

export const produto = (id: string, sobrescrever: Record<string, unknown> = {}) =>
  documentoValido('empresa/Produtos', {
    ...metadadosAntigos(),
    nome: `Produto ${id}`,
    nomeBusca: `produto ${id}`,
    precoCentavos: 1000,
    canais: ['pdv'],
    variantes: [
      {
        id,
        atributos: {},
        sku: null,
        codigoBarras: null,
        precoCentavos: null,
        unidade: 'un',
        casasDecimais: 0,
        controlaLote: false,
        ativo: true,
      },
    ],
    ativo: true,
    ...sobrescrever,
  });

export const deposito = (lojaIds: string[]) =>
  documentoValido('empresa/Depositos', { ...metadadosAntigos(), nome: 'Depósito', descricao: '', lojaIds });

export const estoque = (lojaIds: string[], porVariante: Record<string, number>) =>
  documentoValido('empresa/Estoques', { ...contadorAntigo(), porVariante, porLote: {}, lojaIds });

export const usoAtual = (uso: Partial<Record<'lojas' | 'produtos' | 'depositos' | 'membros' | 'fotos', number>> = {}) =>
  documentoValido('empresa/Uso/atual', { ...contadorAntigo(), ...uso });

/** Saldo inicial dos testes: 1.000 unidades de 60 variantes em cada depósito. */
export const SALDO_INICIAL = Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`var-${i + 1}`, 1000]));

/** Os documentos da semente: caminho → dados. */
export function semente(): Record<string, Record<string, unknown>> {
  const docs: Record<string, Record<string, unknown>> = {
    [`Empresas/${A}`]: empresa(),
    [`Empresas/${A}/Lojas/${L1}`]: loja('Loja 1'),
    [`Empresas/${A}/Lojas/${L2}`]: loja('Loja 2'),
    [`Empresas/${A}/Lojas/${L3}`]: loja('Loja 3', 'encerrada'),
    [`Empresas/${A}/Membros/${TITULAR}`]: membro(TITULAR, 'titular', {}),
    [`Empresas/${A}/Membros/${GERENTE_EMPRESA}`]: membro(GERENTE_EMPRESA, 'gerente', {}),
    [`Empresas/${A}/Membros/${GERENTE_LOJA}`]: membro(GERENTE_LOJA, null, { [L1]: 'gerente' }),
    [`Empresas/${A}/Membros/${VENDEDOR}`]: membro(VENDEDOR, null, { [L1]: 'vendedor' }),
    [`Empresas/${A}/Membros/${VENDEDOR_L2}`]: membro(VENDEDOR_L2, null, { [L2]: 'vendedor' }),
    [`Empresas/${A}/Membros/${VENDEDOR_L3}`]: membro(VENDEDOR_L3, null, { [L3]: 'vendedor' }),
    [`Empresas/${A}/Membros/${INATIVO}`]: membro(INATIVO, null, { [L1]: 'vendedor' }, false),
    [`Empresas/${A}/Uso/atual`]: usoAtual({ lojas: 2, produtos: 1, depositos: 2, membros: 6, fotos: 0 }),
    [`Empresas/${A}/Depositos/${DEP1}`]: deposito([L1]),
    [`Empresas/${A}/Depositos/${DEP2}`]: deposito([L2]),
    [`Empresas/${A}/Estoques/${DEP1}`]: estoque([L1], SALDO_INICIAL),
    [`Empresas/${A}/Estoques/${DEP2}`]: estoque([L2], SALDO_INICIAL),
    [`Empresas/${A}/Produtos/prod-1`]: produto('prod-1'),
    [`Empresas/${A}/Categorias/cat-1`]: documentoValido('empresa/Categorias', { ...metadadosAntigos(), nome: 'C' }),
    [`Empresas/${A}/Lojas/${L1}/Origens/orig-1`]: documentoValido('loja/Origens', {
      ...metadadosAntigos(),
      nome: 'Origem',
    }),
    [`Empresas/${B}`]: empresa({ titularUid: TITULAR_B, situacaoLojas: { [L1]: 'ativa' } }),
    [`Empresas/${B}/Lojas/${L1}`]: loja('Loja 1 da B'),
    [`Empresas/${B}/Membros/${TITULAR_B}`]: membro(TITULAR_B, 'titular', {}),
    [`Empresas/${B}/Membros/${VENDEDOR_B}`]: membro(VENDEDOR_B, null, { [L1]: 'vendedor' }),
    [`Empresas/${B}/Uso/atual`]: usoAtual({ lojas: 1, membros: 2, depositos: 1 }),
    [`Empresas/${B}/Depositos/${DEP1}`]: deposito([L1]),
    [`Empresas/${B}/Estoques/${DEP1}`]: estoque([L1], SALDO_INICIAL),
  };
  return docs;
}

/** Limpa o emulador e grava a semente (com ajustes por caminho; `null` apaga o documento da semente). */
export async function semear(ajustes: Record<string, Record<string, unknown> | null> = {}): Promise<void> {
  await ambiente.clearFirestore();
  const docs = { ...semente(), ...ajustes };
  await semRegras(async (db) => {
    const lote = writeBatch(db);
    for (const [caminho, dados] of Object.entries(docs)) if (dados) lote.set(doc(db, caminho), dados);
    await lote.commit();
  });
}

// ——— Gravação de uma entidade, como o app grava (D-74, D-75) ———

export interface EscritaDeEntidade {
  readonly uid: string;
  readonly empresa?: string;
  /** Caminho do documento da entidade. */
  readonly caminho: string;
  readonly entidade: string;
  /** Id da entidade na auditoria (o do documento, ou o da loja nas configurações de id fixo). */
  readonly id: string;
  /** A loja da auditoria (`null` nos dados da empresa). */
  readonly lojaId: string | null;
  /** Criação: os campos próprios. Edição: só os que mudam. */
  readonly dados: Record<string, unknown>;
  /** Edição: o documento antes (da semente). Ausente = criação. */
  readonly anterior?: Record<string, unknown>;
  readonly versionada?: boolean;
  /** O contador do plano que muda junto (`Uso/atual`). */
  readonly uso?: { readonly campo: string; readonly delta: number };
  readonly acao?: string;
  readonly evento?: string | null;
  readonly estoqueDelta?: readonly Record<string, unknown>[] | null;
  readonly dia?: string | null;
  /** Escritas a mais no mesmo lote. */
  readonly extras?: (lote: WriteBatch, db: Firestore, versao: number) => void;
}

export const auditoria = (o: {
  uid: string;
  entidade: string;
  id: string;
  versao: number;
  lojaId: string | null;
  acao?: string;
  evento?: string | null;
  estoqueDelta?: readonly Record<string, unknown>[] | null;
  dia?: string | null;
}) => ({
  uid: o.uid,
  em: serverTimestamp(),
  schemaVersao: 2,
  entidade: o.entidade,
  entidadeId: o.id,
  lojaId: o.lojaId,
  acao: o.acao ?? (o.versao === 1 ? 'criar' : 'editar'),
  evento: o.evento ?? null,
  versao: o.versao,
  appVersao: '0.0.0+teste',
  origem: 'app',
  resumo: '',
  alteracoes: null,
  estoqueDelta: o.estoqueDelta ?? null,
  dia: o.dia ?? null,
});

export function escreverEntidade(lote: WriteBatch, db: Firestore, o: EscritaDeEntidade): number {
  const e = o.empresa ?? A;
  const ref = doc(db, o.caminho);
  const versao = o.anterior ? (o.anterior['versao'] as number) + 1 : 1;
  let completo: Record<string, unknown>;
  if (o.anterior) {
    const meta = { atualizadoEm: serverTimestamp(), atualizadoPorUid: o.uid, versao };
    lote.update(ref, { ...o.dados, ...meta });
    completo = { ...o.anterior, ...o.dados, ...meta };
  } else {
    completo = {
      ...o.dados,
      criadoEm: serverTimestamp(),
      criadoPorUid: o.uid,
      atualizadoEm: serverTimestamp(),
      atualizadoPorUid: o.uid,
      versao: 1,
      schemaVersao: 2,
      excluido: false,
      excluidoEm: null,
      excluidoPorUid: null,
    };
    lote.set(ref, completo);
  }
  if (o.versionada)
    lote.set(doc(db, `${o.caminho}/Versoes/${versao}`), { ...completo, vigenteDesde: serverTimestamp() });
  const auditoriaId = `${o.entidade}-${o.id}-${versao}`;
  lote.set(doc(db, `Empresas/${e}/Auditoria/${auditoriaId}`), auditoria({ ...o, versao }));
  if (o.uso) {
    lote.update(doc(db, `Empresas/${e}/Uso/atual`), {
      [o.uso.campo]: increment(o.uso.delta),
      atualizadoEm: serverTimestamp(),
      ultimaOperacao: auditoriaId,
    });
  }
  o.extras?.(lote, db, versao);
  return versao;
}

export function gravarEntidade(o: EscritaDeEntidade): Promise<void> {
  const db = banco(o.uid);
  const lote = writeBatch(db);
  escreverEntidade(lote, db, o);
  return lote.commit();
}

export const ref = (db: Firestore, caminho: string): DocumentReference => doc(db, caminho);

/** Confere o resultado e diz qual papel falhou. */
export async function conferir(quem: string, permitido: boolean, tentativa: Promise<unknown>): Promise<void> {
  try {
    if (permitido) await assertSucceeds(tentativa);
    else await assertFails(tentativa);
  } catch (erro) {
    throw new Error(`${quem}: ${permitido ? 'devia passar' : 'devia ser negado'}: ${String(erro).slice(0, 600)}`);
  }
}
