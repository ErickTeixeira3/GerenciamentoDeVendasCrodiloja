// Plano de restauração (F0-T03, plano §3.4). Funções puras, sem rede nem disco.
//
// A restauração só cria ou sobrescreve documentos inteiros com o conteúdo do backup. Nunca apaga:
// documentos que existem só no destino aparecem no relatório e ficam como estão.
import crypto from 'node:crypto';
import { colecaoDe, jsonCanonico, mesmosCampos, nomeNoProjeto } from './documentos.mjs';

/**
 * Compara os documentos escolhidos do backup com o estado atual do destino.
 * @param {Array<{ caminho: string, fields?: object }>} doBackup
 * @param {Map<string, { fields?: object, updateTime: string }>} noDestino estado atual do destino. Numa
 *   restauração por coleção, traz a coleção inteira; numa por ids, só os ids pedidos.
 */
export function planejar(doBackup, noDestino) {
  const operacoes = doBackup.map(({ caminho, fields = {} }) => {
    const atual = noDestino.get(caminho);
    if (!atual) return { caminho, acao: 'criar', fields };
    const acao = mesmosCampos(atual.fields, fields) ? 'igual' : 'sobrescrever';
    return { caminho, acao, fields, updateTime: atual.updateTime };
  });
  const escolhidos = new Set(doBackup.map((d) => d.caminho));
  const soNoDestino = [...noDestino.keys()].filter((c) => !escolhidos.has(c)).sort();
  return { operacoes, soNoDestino };
}

/** Contagens por coleção, para o relatório. */
export function resumirPorColecao(plano) {
  const porColecao = new Map();
  const linha = (colecao) => {
    if (!porColecao.has(colecao)) porColecao.set(colecao, { criar: [], sobrescrever: [], igual: [], soNoDestino: [] });
    return porColecao.get(colecao);
  };
  for (const o of plano.operacoes) linha(colecaoDe(o.caminho))[o.acao].push(o.caminho);
  for (const c of plano.soNoDestino) linha(colecaoDe(c)).soNoDestino.push(c);
  return porColecao;
}

/**
 * Código de confirmação: muda se mudar o destino, a origem (pasta e manifesto), o backup de
 * segurança, o estado do destino ou qualquer operação. Quem confirma, confirma exatamente o plano simulado.
 */
export function codigoDeConfirmacao({ destino, origem, backupAntes = null, plano }) {
  const resumo = {
    destino,
    origem,
    backupAntes,
    soNoDestino: plano.soNoDestino,
    operacoes: plano.operacoes.map((o) => [
      o.caminho,
      o.acao,
      o.updateTime ?? null,
      crypto.createHash('sha256').update(jsonCanonico(o.fields)).digest('hex'),
    ]),
  };
  return crypto.createHash('sha256').update(jsonCanonico(resumo)).digest('hex').slice(0, 8).toUpperCase();
}

/**
 * Escritas do plano, com pré-condição: `exists: false` para criar e o `updateTime` lido na
 * simulação para sobrescrever. Se o documento mudar depois da simulação, o Firestore recusa o lote.
 */
export function escritasDoPlano(plano, projeto) {
  return plano.operacoes
    .filter((o) => o.acao !== 'igual')
    .map((o) => ({
      update: { name: nomeNoProjeto(projeto, o.caminho), fields: o.fields },
      currentDocument: o.acao === 'criar' ? { exists: false } : { updateTime: o.updateTime },
    }));
}

/** Divide a lista em lotes de até `tamanho` itens. */
export function emLotes(lista, tamanho) {
  const lotes = [];
  for (let i = 0; i < lista.length; i += tamanho) lotes.push(lista.slice(i, i + tamanho));
  return lotes;
}
