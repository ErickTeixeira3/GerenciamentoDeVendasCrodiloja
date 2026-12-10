// Raízes de composição (F3-T09; D-62, D-72; plano §4.2 e §4.4).
// - A do app junta os adaptadores (Firestore no app, memória nos testes) e os registros, imutáveis.
// - A da sessão é aberta para uma conta, empresa e loja e descartada na troca: a Unidade de Trabalho, o
//   armazenamento no aparelho com chaves da sessão e, a partir da F3-T03, os repositórios.
// Os adaptadores do navegador ficam em `composicao.firebase.ts`, para os testes não carregarem o Firebase.
import { COLECOES_DECLARADAS } from './modulos';
import {
  criarArmazenamentoDaSessao,
  type ArmazenamentoDaSessao,
  type ArmazenamentoLocal,
} from '@plataforma/aplicacao/armazenamentoLocal';
import type { ContadorDeUso, ContextoDaSessao, GeradorDeId, Relogio } from '@plataforma/aplicacao/portas';
import type { UnidadeDeTrabalho } from '@plataforma/aplicacao/unidadeDeTrabalho';
import type { DadosDaSessao, FonteDeDados } from '@plataforma/infra/fonteDeDados';
import { criarRegistroDeColecoes, type DeclaracaoDeColecao } from '@plataforma/registros/colecoes';
import type { Registro } from '@plataforma/registros/registro';

export interface AdaptadoresDoApp {
  /** Recebe o registro das coleções, montado aqui. */
  readonly criarFonteDeDados: (colecoes: Registro<DeclaracaoDeColecao>) => FonteDeDados;
  readonly relogio: Relogio;
  readonly geradorDeId: GeradorDeId;
  readonly armazenamento: ArmazenamentoLocal;
  readonly contadorDeUso: ContadorDeUso;
}

export interface ComposicaoDaSessao {
  readonly contexto: ContextoDaSessao;
  readonly dados: DadosDaSessao;
  readonly unidadeDeTrabalho: UnidadeDeTrabalho;
  readonly armazenamento: ArmazenamentoDaSessao;
  readonly relogio: Relogio;
  readonly geradorDeId: GeradorDeId;
  readonly contadorDeUso: ContadorDeUso;
}

export interface ComposicaoDoApp {
  readonly colecoes: Registro<DeclaracaoDeColecao>;
  readonly adaptadores: AdaptadoresDoApp;
  abrirSessao(contexto: ContextoDaSessao): ComposicaoDaSessao;
}

/** O registro das coleções declaradas pelos módulos ativos, montado uma vez. */
export const criarColecoesDoApp = (): Registro<DeclaracaoDeColecao> => criarRegistroDeColecoes(COLECOES_DECLARADAS);

export function criarComposicaoDoApp(adaptadores: AdaptadoresDoApp): ComposicaoDoApp {
  const colecoes = criarColecoesDoApp();
  const fonteDeDados = adaptadores.criarFonteDeDados(colecoes);
  return {
    colecoes,
    adaptadores,
    abrirSessao(contexto) {
      const dados = fonteDeDados.abrirSessao(contexto);
      return {
        contexto,
        dados,
        unidadeDeTrabalho: dados.unidadeDeTrabalho,
        armazenamento: criarArmazenamentoDaSessao(adaptadores.armazenamento, contexto),
        relogio: adaptadores.relogio,
        geradorDeId: adaptadores.geradorDeId,
        contadorDeUso: adaptadores.contadorDeUso,
      };
    },
  };
}
