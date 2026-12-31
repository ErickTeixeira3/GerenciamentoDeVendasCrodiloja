// Integração no emulador (F3-T06, atualizado para v2 na F6-T02.f; DoD-15): cada "aparelho" é um cliente do SDK
// modular com cache próprio, ligado ao emulador da instância (`npm run test:integracao`, que o sobe com
// `firestore.rules` v2). A conta entra pelo `mockUserToken`, como titular de `Empresas/crodiloja`. Dados sintéticos.
import { createServer } from 'node:net';
import { deleteApp, initializeApp } from 'firebase/app';
import {
  connectFirestoreEmulator,
  disableNetwork,
  doc,
  enableNetwork,
  getDocFromServer,
  initializeFirestore,
  memoryLocalCache,
  terminate,
} from 'firebase/firestore';
import { criarComposicaoDoApp, type ComposicaoDaSessao, type ComposicaoDoApp } from '@app/composicao';
import type { Relogio } from '@plataforma/aplicacao/portas';
import type { UnidadeDeTrabalho } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { resolverPermissoes, type Ator } from '@plataforma/acesso/acesso';
import { erroApp, falha } from '@plataforma/dominio/erros';
import { PLANO_INTERNO, type Assinatura } from '@plataforma/assinatura/assinatura';
import { criarArmazenamentoEmMemoria, criarGeradorAleatorio, RELOGIO_DO_SISTEMA } from '@plataforma/infra/adaptadores';
import { criarAutenticacaoEmMemoria } from '@plataforma/infra/auth/memoria';
import { criarFonteFirestore, type FonteDeDados } from '@plataforma/infra/fonteDeDados';
import { configuracaoDoEmulador } from '../../scripts/emu/portas.mjs';
import { emuladorDaInstancia } from '../../scripts/seed/lib/carga.mjs';
import { campos } from '../e2e/suporte/dados';
import { CONTEXTO_CRODILOJA } from '../suporte/contextoCrodiloja';

export const CONTA = Object.freeze({ uid: 'Lul5uQB8UNNxoDjoSF8DfjFKvUE3', email: 'equipe@teste.local' });
export const APP_VERSAO = '0.0.0+integracao';
export const EMPRESA = 'Empresas/crodiloja';
export const LOJA = `${EMPRESA}/Lojas/principal`;

const ATOR_TITULAR: Ator = { admin: false, permissoes: resolverPermissoes('titular', {}) };

const { projeto, emuladores } = configuracaoDoEmulador(process.env);
const { host, port } = emuladores.firestore;
const emulador = emuladorDaInstancia(process.env);

export interface Aparelho {
  readonly app: ComposicaoDoApp;
  readonly sessao: ComposicaoDaSessao;
  /** Lê do servidor, sem passar pelo cache do aparelho. */
  ler(caminho: string): Promise<Record<string, unknown> | null>;
  /** Grava direto com owner (ignora regras, para preparação dos testes). */
  semear(caminho: string, dados: Record<string, unknown>): Promise<void>;
  semRede(): Promise<void>;
  comRede(): Promise<void>;
  encerrar(): Promise<void>;
}

let aparelhos = 0;

/**
 * Os documentos fora do formato que os aparelhos leram (F14-T01, D-100): cada registro que a leitura conferida manda ao
 * `ErrosApp`. O `afterEach` de `formato.ts` exige que nenhum fluxo da suíte os produza.
 */
export const problemasDeFormato: string[] = [];

export interface OpcoesDoAparelho {
  /** A conta tem a claim `plataformaAdmin` (cria empresas; F11-T07.b). */
  readonly admin?: boolean;
  /** Troca a fonte de dados do app, por exemplo para simular uma falha no meio de uma gravação (F11-T07.b). */
  readonly envolverFonte?: (fonte: FonteDeDados) => FonteDeDados;
  /** A assinatura da sessão (padrão: a do plano interno), por exemplo um plano de limite baixo (F14-T03.b). */
  readonly assinatura?: Pick<Assinatura, 'limites' | 'recursos'>;
  /** Outra conta no lugar da do titular, por exemplo a de um convidado (F15-T01). */
  readonly conta?: { readonly uid: string; readonly email: string };
  /** O relógio do aparelho, por exemplo um atrasado (F15-T01). */
  readonly relogio?: Relogio;
}

/**
 * Um aparelho novo. Com `porta`, o cliente aponta para uma porta sem servidor: é a falta de rede para as transações,
 * que o `disableNetwork` do SDK não bloqueia.
 */
export function criarAparelho(porta: number = port, opcoes: OpcoesDoAparelho = {}): Aparelho {
  aparelhos += 1;
  const conta = opcoes.conta ?? CONTA;
  const app = initializeApp({ projectId: projeto, apiKey: 'chave-do-emulador' }, `aparelho-${aparelhos}`);
  const db = initializeFirestore(app, { localCache: memoryLocalCache() });
  connectFirestoreEmulator(db, host, porta, {
    mockUserToken: { sub: conta.uid, email: conta.email, ...(opcoes.admin ? { plataformaAdmin: true } : {}) },
  });
  const envolver = opcoes.envolverFonte ?? ((fonte: FonteDeDados) => fonte);
  const composicao = criarComposicaoDoApp({
    criarFonteDeDados: (colecoes) => envolver(criarFonteFirestore(db, colecoes)),
    relogio: opcoes.relogio ?? RELOGIO_DO_SISTEMA,
    geradorDeId: criarGeradorAleatorio(),
    armazenamento: criarArmazenamentoEmMemoria(),
    autenticacao: criarAutenticacaoEmMemoria([], conta),
    appVersao: APP_VERSAO,
  });
  const registrar = composicao.errosApp.registrar.bind(composicao.errosApp);
  composicao.errosApp.registrar = (erro, contexto) => {
    if (typeof erro === 'string' && erro.startsWith('Documento fora do formato')) {
      problemasDeFormato.push(`${erro} (${JSON.stringify(contexto?.contexto ?? {})})`);
    }
    return registrar(erro, contexto);
  };
  return {
    app: composicao,
    sessao: composicao.abrirSessao(conta, CONTEXTO_CRODILOJA, ATOR_TITULAR, {
      assinatura: opcoes.assinatura ?? { limites: PLANO_INTERNO.limites, recursos: PLANO_INTERNO.recursos },
    }),
    async ler(caminho) {
      const snap = await getDocFromServer(doc(db, caminho));
      return snap.exists() ? snap.data() : null;
    },
    semear: (caminho, dados) => emulador.gravar([{ caminho, fields: campos(dados as never) }]),
    semRede: () => disableNetwork(db),
    comRede: () => enableNetwork(db),
    async encerrar() {
      await terminate(db);
      await deleteApp(app);
    },
  };
}

/** Metadados válidos v2 para semente em testes de integração. */
export function metaV2(versao = 1) {
  const agora = new Date();
  return {
    criadoEm: agora,
    criadoPorUid: 'semente',
    atualizadoEm: agora,
    atualizadoPorUid: 'semente',
    versao,
    schemaVersao: 2,
    excluido: false,
    excluidoEm: null,
    excluidoPorUid: null,
  };
}

/** Apaga todos os documentos do emulador (somente Firestore). */
export async function apagarDocumentos(): Promise<void> {
  const resposta = await fetch(`http://${host}:${port}/emulator/v1/projects/${projeto}/databases/(default)/documents`, {
    method: 'DELETE',
  });
  if (!resposta.ok) throw new Error(`Falha ao limpar o emulador: ${resposta.status}`);
}

/** O documento da empresa base, com o que o teste muda (F15-T01): a situação, as lojas ou os limites do plano. */
export function documentoDaEmpresa(
  mudar: {
    readonly situacao?: string;
    readonly situacaoLojas?: Readonly<Record<string, string>>;
    readonly limites?: Assinatura['limites'];
  } = {},
) {
  const { limites = { ...PLANO_INTERNO.limites }, ...resto } = mudar;
  return {
    ...metaV2(),
    nome: 'Crodiloja',
    documento: null,
    situacao: 'ativa',
    assinatura: {
      planoId: 'interno',
      planoVersao: 1,
      limites,
      recursos: { ...PLANO_INTERNO.recursos },
      testeAte: null,
      desde: new Date(),
    },
    titularUid: CONTA.uid,
    situacaoLojas: { principal: 'ativa' },
    formatoDosDados: 2,
    ...resto,
  };
}

/** Apaga todos os documentos do emulador (somente Firestore) e recarrega a empresa/loja/membro base v2. */
export async function limparEmulador(): Promise<void> {
  await apagarDocumentos();
  const agora = new Date();
  const meta = metaV2();
  const plano = {
    ...meta,
    nome: PLANO_INTERNO.nome,
    publico: PLANO_INTERNO.publico,
    limites: { ...PLANO_INTERNO.limites },
    recursos: { ...PLANO_INTERNO.recursos },
    testeDias: PLANO_INTERNO.testeDias,
    ordem: PLANO_INTERNO.ordem,
  };
  await emulador.gravar([
    { caminho: 'Planos/interno', fields: campos(plano as never) },
    { caminho: EMPRESA, fields: campos(documentoDaEmpresa() as never) },
    {
      caminho: LOJA,
      fields: campos({
        ...meta,
        nome: 'Loja Principal',
        situacao: 'ativa',
        localizacao: { pais: 'BR', moeda: 'BRL', idioma: 'pt-BR', fusoHorario: 'America/Sao_Paulo' },
        marca: { logo: null, tema: 'padrao' },
      } as never),
    },
    {
      caminho: `${EMPRESA}/Membros/${CONTA.uid}`,
      fields: campos({
        ...meta,
        uid: CONTA.uid,
        nome: CONTA.email,
        papelEmpresa: 'titular',
        lojas: {},
        permissoes: resolverPermissoes('titular', {}),
        ativo: true,
      } as never),
    },
    {
      caminho: `${EMPRESA}/Uso/atual`,
      fields: campos({
        atualizadoEm: agora,
        ultimaOperacao: 'semente',
        schemaVersao: 2,
        lojas: 1,
        produtos: 0,
        depositos: 0,
        membros: 1,
        fotos: 0,
      } as never),
    },
  ]);
}

/** Espera o primeiro aviso de um listener que satisfaça a condição. */
export function esperarAviso<T>(
  ouvir: (aoMudar: (valor: T) => void, aoFalhar: (erro: unknown) => void) => () => void,
  condicao: (valor: T) => boolean,
): Promise<T> {
  return new Promise((resolver, rejeitar) => {
    let parar: (() => void) | null = null;
    let pronto = false;
    parar = ouvir(
      (valor) => {
        if (pronto || !condicao(valor)) return;
        pronto = true;
        resolver(valor);
        queueMicrotask(() => parar?.());
      },
      (erro) => rejeitar(erro instanceof Error ? erro : new Error(String(erro))),
    );
  });
}

/** Uma porta local sem nada escutando. */
export function portaSemServidor(): Promise<number> {
  return new Promise((resolver, rejeitar) => {
    const servidor = createServer();
    servidor.once('error', rejeitar);
    servidor.listen(0, host, () => {
      const endereco = servidor.address();
      servidor.close(() =>
        typeof endereco === 'object' && endereco ? resolver(endereco.port) : rejeitar(new Error('porta')),
      );
    });
  });
}

/**
 * Conta os lotes que o aparelho envia (`envolver` vai em `envolverFonte`); o lote de número `falharNo` falha sem chegar
 * ao servidor, como quando a rede cai ou o app fecha entre dois lotes (F11-T07).
 */
export function controlarLotes(falharNo = 0) {
  const controle = {
    enviados: 0,
    falharNo,
    envolver: (fonte: FonteDeDados): FonteDeDados =>
      new Proxy(fonte, {
        get(alvo, prop, receptor) {
          if (prop !== 'abrirSessao') return Reflect.get(alvo, prop, receptor);
          return (contexto: Parameters<FonteDeDados['abrirSessao']>[0]) => {
            const sessao = alvo.abrirSessao(contexto);
            const uow = sessao.unidadeDeTrabalho;
            const unidadeDeTrabalho: UnidadeDeTrabalho = {
              lote: () =>
                new Proxy(uow.lote(), {
                  get(lote, p, r) {
                    if (p !== 'enviar') return Reflect.get(lote, p, r);
                    return () => {
                      controle.enviados += 1;
                      return controle.enviados === controle.falharNo
                        ? falha(erroApp('rede.indisponivel'))
                        : lote.enviar();
                    };
                  },
                }),
              emTransacao: (executar) => uow.emTransacao(executar),
            };
            return { ...sessao, unidadeDeTrabalho };
          };
        },
      }),
  };
  return controle;
}
