// O que cada migração recebe (F6-T04; plano §6.2 e §6.3): os dados da raiz já lidos (de um backup, de uma semente ou
// do próprio ambiente), a empresa de destino e os caminhos v1 e v2 dela. As migrações são funções puras deste contexto.
import { ehIdDeDocumento } from '@plataforma/dominio/ids';
import type { Caminhos } from '@plataforma/tenancy/caminhos';
import { caminhosDaEmpresa } from '../../modelo/caminhosV2';
import type { ConfigDaEmpresa } from './empresas';
import type { FotosPreparadas } from './fotos';
import type { Documento, Instante } from './valores';

export interface DocDaRaiz {
  readonly id: string;
  readonly dados: Documento;
}

export interface ContaDaRaiz {
  readonly uid: string;
  /** Só para achar o UID de quem gravou (`criadoPor` das vendas antigas, S-12); nunca é impresso. */
  readonly email: string | null;
  readonly nome: string | null;
  readonly desabilitada: boolean;
  /** As claims de hoje (`customAttributes`), para a M002 acrescentar a `plataformaAdmin` sem perder as outras. */
  readonly claims: Readonly<Record<string, unknown>>;
}

/** Contagem física (F6-T03): o saldo de cada produto em cada depósito numa data e hora. */
export interface ContagemFisica {
  readonly contadaEm: Instante;
  readonly itens: readonly { readonly produtoId: string; readonly depositoId: string; readonly quantidade: number }[];
}

export interface DadosDaRaiz {
  /** Documentos de cada coleção da raiz, pelo caminho da coleção (`Produtos`, `Eventos`…). */
  readonly colecoes: ReadonlyMap<string, readonly DocDaRaiz[]>;
  readonly contas: readonly ContaDaRaiz[];
  /** Quando a raiz foi lida: o instante de referência das migrações (documentos sem data, exclusões da M014). */
  readonly lidaEm: Instante;
  /** De onde veio (pasta e manifesto, ou o ambiente), para o relatório e o código de confirmação. */
  readonly descricao: string;
}

export interface ContextoDaMigracao {
  readonly raiz: DadosDaRaiz;
  readonly empresa: ConfigDaEmpresa;
  readonly v2: Caminhos;
  readonly naRaiz: Caminhos;
  readonly contagem: ContagemFisica | null;
  /** Fotos preparadas (miniaturas), para a M006 e a M007; vazio se nenhuma migração as pediu. */
  readonly fotos: FotosPreparadas;
  /** Documentos da raiz da coleção com esta chave v2 (`empresa/Produtos` → `Produtos`; `loja/Origens` → `Eventos`). */
  docs(chave: string): readonly DocDaRaiz[];
  /** O documento da raiz de uma chave declarada por documento (`loja/Configuracoes/formasPagamento`). */
  documento(chave: string): DocDaRaiz | null;
  /** UID de quem gravou: um UID, ou o e-mail de uma conta. `null` se não for possível saber. */
  uidDe(valor: unknown): string | null;
  /** Nome de uma conta para exibir (sem e-mail), ou `null`. */
  nomeDaConta(uid: string): string | null;
}

export function criarContexto(
  raiz: DadosDaRaiz,
  empresa: ConfigDaEmpresa,
  extras: { readonly contagem?: ContagemFisica | null; readonly fotos?: FotosPreparadas } = {},
): ContextoDaMigracao {
  const { v2, raiz: naRaiz } = caminhosDaEmpresa(empresa.empresaId, empresa.lojaId);
  const porEmail = new Map(raiz.contas.filter((c) => c.email).map((c) => [String(c.email).toLowerCase(), c.uid]));
  const contas = new Map(raiz.contas.map((c) => [c.uid, c]));
  return {
    raiz,
    empresa,
    v2,
    naRaiz,
    contagem: extras.contagem ?? null,
    fotos: extras.fotos ?? { porProduto: new Map(), avisos: [] },
    docs: (chave) => raiz.colecoes.get(naRaiz.colecao(chave)) ?? [],
    documento(chave) {
      const caminho = naRaiz.documento(chave);
      const corte = caminho.lastIndexOf('/');
      const id = caminho.slice(corte + 1);
      return (raiz.colecoes.get(caminho.slice(0, corte)) ?? []).find((d) => d.id === id) ?? null;
    },
    uidDe(valor) {
      if (typeof valor !== 'string' || !valor) return null;
      if (valor.includes('@')) return porEmail.get(valor.toLowerCase()) ?? null;
      return ehIdDeDocumento(valor) ? valor : null;
    },
    nomeDaConta: (uid) => contas.get(uid)?.nome ?? null,
  };
}
