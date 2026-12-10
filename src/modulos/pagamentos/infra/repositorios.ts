// Repositório da configuração das formas de pagamento (`Configuracoes/formasPagamento`) no formato de hoje (F3-T03).
// A gravação é um `set` com `merge`, como hoje: o documento pode ainda não existir.
import type { AoFalhar } from '@plataforma/infra/leitura';
import {
  criarRepositorioBaseV1,
  gravarEConfirmar,
  type ContextoDoRepositorio,
} from '@plataforma/infra/repositorioBaseV1';
import type { DocumentoV1 } from '@plataforma/infra/v1';
import { FORMAS_DE_PAGAMENTO } from '../colecoes';
import { formasPadraoParaTelaV1 } from './mapperV1';

const DOCUMENTO = FORMAS_DE_PAGAMENTO;

export function criarRepositoriosDePagamentos(ctx: ContextoDoRepositorio) {
  const base = criarRepositorioBaseV1(DOCUMENTO, ctx);
  const formas = {
    /** O documento, ou o padrão de hoje quando ainda não existe. */
    ouvirParaTelaV1: (aoMudar: (config: DocumentoV1) => void, aoFalhar: AoFalhar) =>
      ctx.leitor.ouvirDocumento(
        { colecao: DOCUMENTO },
        (dados) => aoMudar(dados ?? formasPadraoParaTelaV1()),
        aoFalhar,
      ),
    salvar(config: DocumentoV1 | null | undefined) {
      const { historicoLogs: _ignorado, ...limpo } = config || {};
      return gravarEConfirmar(ctx.unidadeDeTrabalho, (lote) =>
        lote.mesclar(
          { colecao: DOCUMENTO },
          base.camposDeEdicao(limpo, {
            acao: 'EDICAO',
            detalhes: 'Configurações de taxas e descontos por forma de pagamento atualizadas',
            alteracoes: limpo,
          }),
        ),
      );
    },
  };
  return { formas };
}

export type RepositoriosDePagamentos = ReturnType<typeof criarRepositoriosDePagamentos>;
