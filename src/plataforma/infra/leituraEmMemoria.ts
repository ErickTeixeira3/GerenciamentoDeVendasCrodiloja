// Leitor sobre o banco em memória (F3-T03; saiu do `leitura.ts` na F15-T02.b): o dos testes e o do
// `admin:empresa`, com a mesma suíte de contrato do leitor do Firestore (F15-T01).
import type { Dados } from '../aplicacao/unidadeDeTrabalho';
import type { CaminhosDeLeitura } from '../tenancy/caminhos';
import { caminhoDoAlvo, type Leitor } from './leitura';
import {
  casaFiltroDocumento,
  compararValores,
  ordenarComoConsulta,
  paginaDosDocumentos,
  type DocumentoLido,
  type FiltroDeLeitura,
  type OrdemDaLeitura,
} from './leituraConsultas';
import type { BancoEmMemoria } from './unidadeDeTrabalho/memoria';

/** Leitor dos testes: entrega de novo a cada gravação no banco em memória; o cache é o próprio banco. */
export function criarLeitorEmMemoria(banco: BancoEmMemoria, caminhos: CaminhosDeLeitura): Leitor {
  const ouvir = (entregar: () => void) => {
    queueMicrotask(entregar);
    return banco.observar(entregar);
  };
  const listarDePrefixo = (prefixo: string): DocumentoLido[] =>
    banco
      .caminhos()
      .filter((c) => c.startsWith(prefixo) && !c.slice(prefixo.length).includes('/'))
      .map((c) => ({ id: c.slice(prefixo.length), dados: banco.ler(c) as Dados }));
  const daColecao = (chave: string): DocumentoLido[] => listarDePrefixo(`${caminhos.colecao(chave)}/`);
  const filtrarEOrdenar = (
    chave: string,
    filtros: readonly FiltroDeLeitura[],
    ordem: OrdemDaLeitura | null | undefined,
  ) =>
    ordenarComoConsulta(
      daColecao(chave).filter((d) => filtros.every((f) => casaFiltroDocumento(d, f))),
      filtros,
      ordem,
    );

  const paginaEmMemoria = (docs: readonly DocumentoLido[], limite: number) =>
    paginaDosDocumentos(
      docs,
      Math.max(1, Math.floor(limite)),
      (d) => d.dados,
      (d) => d.id,
    );

  return {
    ouvirColecao: (chave, ordem, aoMudar) => ouvir(() => aoMudar(filtrarEOrdenar(chave, [], ordem))),
    ouvirColecaoComFiltros: (chave, filtros, ordem, aoMudar) =>
      ouvir(() => aoMudar(filtrarEOrdenar(chave, filtros, ordem))),
    ouvirColecaoNoCache: (chave, aoMudar) => ouvir(() => aoMudar(daColecao(chave))),
    ouvirFiltrosComSincronia: (chave, filtros, aoMudar) =>
      ouvir(() => aoMudar(filtrarEOrdenar(chave, filtros, null), true)),
    ouvirDocumento(alvo, aoMudar) {
      const caminho = caminhoDoAlvo(caminhos, alvo);
      return ouvir(() => aoMudar(banco.ler(caminho)));
    },
    lerDoCache: async (alvo) => Promise.resolve(banco.ler(caminhoDoAlvo(caminhos, alvo))),
    lerDocumento: async (alvo) => Promise.resolve(banco.ler(caminhoDoAlvo(caminhos, alvo))),
    lerDoServidor: async (alvo) => Promise.resolve(banco.ler(caminhoDoAlvo(caminhos, alvo))),
    async lerVersaoVigente(alvo, em) {
      const versoes = listarDePrefixo(`${caminhos.versoes(alvo.colecao, alvo.id)}/`)
        .filter((d) => casaFiltroDocumento(d, { campo: 'vigenteDesde', op: '<=', valor: em }))
        .sort((a, b) => -compararValores(a.dados['vigenteDesde'], b.dados['vigenteDesde']));
      if (versoes[0]) return versoes[0].dados;
      const v1 = banco.ler(caminhos.versao(alvo.colecao, alvo.id, 1));
      if (v1) return v1;
      return banco.ler(caminhos.documento(alvo.colecao, alvo.id));
    },
    async consultarColecao(chave, filtros, ordem = null, limite) {
      let lista = filtrarEOrdenar(chave, filtros, ordem);
      if (limite !== undefined) lista = lista.slice(0, limite);
      return Promise.resolve(lista);
    },
    consultarNoServidor: async (chave) => Promise.resolve(filtrarEOrdenar(chave, [], null)),
    async consultarColecaoPaginada(chave, { filtros, ordem = null, limite, cursor = null }) {
      const ordenada = filtrarEOrdenar(chave, filtros, ordem);
      const inicio = typeof cursor === 'string' ? ordenada.findIndex((d) => d.id === cursor) + 1 : 0;
      const restante = ordenada.slice(inicio > 0 ? inicio : 0);
      return Promise.resolve(paginaEmMemoria(restante, limite));
    },
    ouvirPagina: (chave, { filtros, ordem = null, limite }, aoMudar) =>
      ouvir(() => aoMudar(paginaEmMemoria(filtrarEOrdenar(chave, filtros, ordem), limite))),
    contarColecao: async (chave, filtros = []) =>
      Promise.resolve(daColecao(chave).filter((d) => filtros.every((f) => casaFiltroDocumento(d, f))).length),
    lerColecaoDoCache: async (chave) => Promise.resolve(daColecao(chave)),
  };
}
