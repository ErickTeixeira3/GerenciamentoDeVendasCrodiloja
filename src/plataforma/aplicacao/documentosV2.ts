// Portas da gravação v2 (F6-T02.a; D-69, D-74, D-75; plano §5.1): o que os casos de uso precisam para gravar os três
// tipos de documento sem conhecer a infra. A base v2 (`plataforma/infra/repositorioBaseV2.ts`) as implementa, com a
// chave da coleção ligada pela raiz de composição, como a `DocumentosV1` (F3).
// - Entidade editável: metadados, `versao` + 1 a cada escrita, auditoria `{Entidade}-{id}-{versao}` no mesmo lote e,
//   na versionada, o documento `Versoes/{versao}`;
// - registro só de criação: `uid`, `em` e `schemaVersao`;
// - contador: só incremento, com `ultimaOperacao` (a auditoria da operação que o mudou).
// Desde a F14-T07.c, também o lote com a confirmação do servidor e a edição sobre o documento do cache, que os casos de
// uso dos cadastros usam sem a infra (AF-33).
import { ehErroApp, erroApp, falha, type Result } from '../dominio/erros';
import type { Alvo, Dados, Escritas, Lote, UnidadeDeTrabalho } from './unidadeDeTrabalho';

/** O efeito de uma operação no estoque, guardado na auditoria (D-43; plano §5.3, invariante 2). */
export interface EstoqueDelta {
  readonly varianteId: string;
  readonly depositoId: string;
  readonly loteId: string | null;
  readonly delta: number;
}

/** O que a auditoria guarda de uma operação, além do que a base calcula (autor, versão, alterações). */
export interface AutoriaV2 {
  /** A ação, como `criar`, `editar`, `excluir` ou `cancelar`. */
  readonly acao: string;
  /** O tipo do evento de domínio (outbox, D-69), ou `null`. */
  readonly evento?: string | null;
  /** Na criação, o resumo em vez de copiar o documento. */
  readonly resumo?: string;
  readonly estoqueDelta?: readonly EstoqueDelta[] | null;
  /** O dia da operação no fuso da loja (`AAAA-MM-DD`), nas que contam no resumo e no uso do mês; senão, `null`. */
  readonly dia?: string | null;
  /** Metadados opcionais da criação na auditoria (ex.: `conviteId` no aceite de convite, F8-T11). */
  readonly alteracoesIniciais?: Dados | null;
}

/** O que uma escrita de entidade gravou: a nova versão e o id da auditoria (a `ultimaOperacao` dos contadores). */
export interface GravacaoV2 {
  readonly id: string;
  readonly versao: number;
  readonly auditoriaId: string;
}

export interface EntidadesV2 {
  alvo(id: string): Alvo;
  /** O documento no cache do aparelho, sem rede; fora do cache, `null`. */
  lerDoCache(id: string): Promise<Dados | null>;
  /** Cria com os metadados, a versão 1, a auditoria e, na versionada, `Versoes/1`. Sem `id`, gera no aparelho. */
  criar(escritas: Escritas, dados: Dados, autoria: AutoriaV2, id?: string): GravacaoV2;
  /**
   * Grava só os `campos` (de topo) sobre o documento `anterior`, lido antes: `versao` + 1, autor, hora do servidor e a
   * auditoria com o que mudou. Na versionada, grava também `Versoes/{versao}` com o estado completo.
   */
  editar(escritas: Escritas, id: string, anterior: Dados, campos: Dados, autoria: AutoriaV2): GravacaoV2;
  /**
   * Exclusão lógica: uma edição com `excluido`, `excluidoEm` e `excluidoPorUid`. `campos` mudam junto (a regra e a
   * promoção também saem de `ativo`).
   */
  excluir(escritas: Escritas, id: string, anterior: Dados, autoria: AutoriaV2, campos?: Dados): GravacaoV2;
}

export interface RegistrosV2 {
  /** Cria o registro com `uid`, `em` (servidor) e `schemaVersao`; devolve o id (gerado no aparelho se faltar). */
  registrar(escritas: Escritas, dados: Dados, id?: string): string;
}

/** Incrementos por campo; um mapa entra como mapa (`{ porVariante: { p1: -2 } }`). */
export interface DeltasDoContador {
  readonly [campo: string]: number | DeltasDoContador;
}

export interface ContadoresV2 {
  /**
   * Soma os `deltas` ao contador (cria o documento se faltar, por `set` com `merge`), com `ultimaOperacao` e a hora do
   * servidor. `extras` vão como estão (por exemplo, `lojaIds` do estoque). Na declaração por documento, sem `id`.
   */
  incrementar(
    escritas: Pick<Escritas, 'mesclar'>,
    id: string | undefined,
    deltas: DeltasDoContador,
    ultimaOperacao: string,
    extras?: Dados,
  ): void;
}

/** O documento sumiu do cache (ou nunca chegou): a tela mostra "não encontrado". */
export const DOCUMENTO_INEXISTENTE = 'documento.inexistente';

/**
 * Monta o lote e espera a confirmação do servidor (as gravações de cadastro mostram o erro na tela, como hoje). O
 * `ErroApp` lançado ao montar (o documento de uma versão mais nova, por exemplo) volta como falha, e nada é enviado.
 */
export async function gravarNoLote(uow: UnidadeDeTrabalho, montar: (lote: Lote) => void): Promise<Result<void>> {
  const lote = uow.lote();
  try {
    montar(lote);
  } catch (causa) {
    if (ehErroApp(causa)) return falha(causa);
    throw causa;
  }
  const envio = lote.enviar();
  return envio.ok ? envio.valor.noServidor : envio;
}

/**
 * Lê o documento anterior do cache do aparelho e grava, num lote com confirmação, a edição montada sobre ele; sem ele,
 * `documento.inexistente` com o alvo. A versão + 1 calculada no aparelho é a trava de concorrência (D-74).
 */
export async function editarDoCache(
  uow: UnidadeDeTrabalho,
  entidades: Pick<EntidadesV2, 'alvo' | 'lerDoCache'>,
  id: string,
  montar: (lote: Lote, anterior: Dados) => void,
): Promise<Result<void>> {
  const anterior = await entidades.lerDoCache(id);
  if (!anterior) return falha(erroApp(DOCUMENTO_INEXISTENTE, { detalhes: { ...entidades.alvo(id) } }));
  return gravarNoLote(uow, (lote) => montar(lote, anterior));
}
