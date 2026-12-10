// Repositório base no formato de hoje (F3-T03; D-72; plano §4.4, Repository). Junta num lugar só o que a fachada
// repetia em cada função: metadados (`criadoEm`, `atualizadoPor`…), exclusão lógica, restauração e `historicoLogs`
// (relógio do aparelho, porque o `serverTimestamp` não funciona dentro de listas; a `Auditoria` com a hora do servidor
// chega na F6). Os repositórios de cada módulo (no `infra/` dele) usam esta base com os textos de log de hoje.
import { sucesso, type Result } from '../dominio/erros';
import type { AuditoriaV1 } from '../dominio/eventos';
import type { DocumentosV1 } from '../aplicacao/documentosV1';
import type { GeradorDeId, Relogio } from '../aplicacao/portas';
import {
  horaDoServidor,
  unirAoArray,
  type Alvo,
  type Dados,
  type Escritas,
  type Lote,
  type UnidadeDeTrabalho,
} from '../aplicacao/unidadeDeTrabalho';
import type { DocumentoLido, Leitor, OrdemDaLeitura, AoFalhar } from './leitura';
import { entradaDeLogV1, type AutorV1 } from './v1';

export interface ContextoDoRepositorio {
  readonly leitor: Leitor;
  readonly unidadeDeTrabalho: UnidadeDeTrabalho;
  readonly geradorDeId: GeradorDeId;
  readonly relogio: Relogio;
  /** Quem está gravando (a conta da sessão). */
  readonly autor: () => AutorV1;
  /** A versão do app que grava, em cada entrada do histórico (F3-T07). */
  readonly appVersao: string;
}

/** A entrada do histórico: a mesma `auditoriaV1` dos eventos de domínio (F3-T10). */
export type RegistroDoLog = AuditoriaV1;

/** Grava um lote e espera a confirmação do servidor (as gravações de cadastro mostram o erro na tela, como hoje). */
export async function gravarEConfirmar(uow: UnidadeDeTrabalho, montar: (lote: Lote) => void): Promise<Result<void>> {
  const lote = uow.lote();
  montar(lote);
  const envio = lote.enviar();
  return envio.ok ? envio.valor.noServidor : envio;
}

export function criarRepositorioBaseV1(colecao: string, ctx: ContextoDoRepositorio) {
  const alvo = (id: string): Alvo => ({ colecao, id });
  const entrada = (registro: RegistroDoLog) =>
    entradaDeLogV1(
      registro.acao,
      ctx.autor(),
      ctx.relogio.agora(),
      registro.detalhes ?? '',
      registro.alteracoes ?? null,
      ctx.appVersao,
    );

  /** Campos de uma edição: os dados, `atualizadoEm`, `atualizadoPor` e a entrada no histórico. */
  const camposDeEdicao = (campos: Dados, registro: RegistroDoLog): Dados => ({
    ...campos,
    atualizadoEm: horaDoServidor(),
    atualizadoPor: ctx.autor().email,
    historicoLogs: unirAoArray(entrada(registro)),
  });

  const metadadosDeEdicao = (): Dados => ({ atualizadoEm: horaDoServidor(), atualizadoPor: ctx.autor().email });

  const camposDeExclusao = (registro: RegistroDoLog, extras: Dados = {}): Dados => {
    const autor = ctx.autor();
    return camposDeEdicao(
      { excluido: true, ...extras, excluidoEm: horaDoServidor(), excluidoPor: autor.email, excluidoPorUid: autor.uid },
      registro,
    );
  };

  /** Acrescenta a criação a um lote; devolve o id gerado no aparelho. */
  const criarNoLote = (escritas: Escritas, dados: Dados, registro: RegistroDoLog): string => {
    const id = ctx.geradorDeId.novoId();
    const autor = ctx.autor();
    escritas.criar(alvo(id), {
      ...dados,
      excluido: false,
      criadoEm: horaDoServidor(),
      atualizadoEm: horaDoServidor(),
      criadoPor: autor.email,
      criadoPorUid: autor.uid,
      atualizadoPor: autor.email,
      historicoLogs: [entrada(registro)],
    });
    return id;
  };

  const documentos: DocumentosV1 = {
    alvo,
    lerDoCache: (id: string) => ctx.leitor.lerDoCache(alvo(id)),
    criarNoLote,
    camposDeEdicao,
    camposDeExclusao,
    metadadosDeEdicao,
  };

  return {
    ...documentos,
    colecao,

    ouvirDocumentos(
      aoMudar: (documentos: readonly DocumentoLido[]) => void,
      aoFalhar: AoFalhar,
      ordem: OrdemDaLeitura | null = null,
    ): () => void {
      return ctx.leitor.ouvirColecao(colecao, ordem, aoMudar, aoFalhar);
    },

    async criar(dados: Dados, registro: RegistroDoLog): Promise<Result<{ readonly id: string }>> {
      let id = '';
      const r = await gravarEConfirmar(ctx.unidadeDeTrabalho, (lote) => {
        id = criarNoLote(lote, dados, registro);
      });
      return r.ok ? sucesso({ id }) : r;
    },

    atualizar(id: string, campos: Dados, registro: RegistroDoLog): Promise<Result<void>> {
      return gravarEConfirmar(ctx.unidadeDeTrabalho, (lote) =>
        lote.atualizarParcial(alvo(id), camposDeEdicao(campos, registro)),
      );
    },

    /** Exclusão lógica: o documento fica no banco com `excluido: true` (AGENTS.md §2.10). */
    excluir(id: string, registro: RegistroDoLog, extras: Dados = {}): Promise<Result<void>> {
      return gravarEConfirmar(ctx.unidadeDeTrabalho, (lote) =>
        lote.atualizarParcial(alvo(id), camposDeExclusao(registro, extras)),
      );
    },

    restaurar(id: string, registro: RegistroDoLog): Promise<Result<void>> {
      return gravarEConfirmar(ctx.unidadeDeTrabalho, (lote) =>
        lote.atualizarParcial(
          alvo(id),
          camposDeEdicao(
            { excluido: false, restauradoEm: horaDoServidor(), restauradoPor: ctx.autor().email },
            registro,
          ),
        ),
      );
    },
  };
}

export type RepositorioBaseV1 = ReturnType<typeof criarRepositorioBaseV1>;
