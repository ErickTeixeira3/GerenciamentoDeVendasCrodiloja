// Documentos do Firestore no formato da API REST (F0-T03): caminhos e comparação. Funções puras.

const MARCA = '/databases/(default)/documents/';

/** `Colecao/id` (ou `Colecao/id/Sub/id2`) a partir do nome completo do documento. */
export function caminhoRelativo(nome) {
  const inicio = nome.indexOf(MARCA);
  if (inicio < 0) throw new Error(`Nome de documento inesperado: ${nome}`);
  return nome.slice(inicio + MARCA.length);
}

/** Nome completo de um documento num projeto. */
export function nomeNoProjeto(projeto, caminho) {
  return `projects/${projeto}/databases/(default)/documents/${caminho}`;
}

/** Caminho com cada segmento codificado, para usar na URL. */
export function caminhoNaUrl(caminho) {
  return caminho.split('/').map(encodeURIComponent).join('/');
}

/** Coleção de um caminho de documento: `Produtos/abc` → `Produtos`. */
export function colecaoDe(caminhoDoDocumento) {
  return caminhoDoDocumento.split('/').slice(0, -1).join('/');
}

/** JSON com as chaves em ordem, para comparar documentos sem depender da ordem dos campos. */
export function jsonCanonico(valor) {
  if (Array.isArray(valor)) return `[${valor.map(jsonCanonico).join(',')}]`;
  if (valor && typeof valor === 'object') {
    return `{${Object.keys(valor)
      .sort()
      .map((chave) => `${JSON.stringify(chave)}:${jsonCanonico(valor[chave])}`)
      .join(',')}}`;
  }
  return JSON.stringify(valor);
}

/** Os dois documentos têm exatamente os mesmos campos e valores. */
export function mesmosCampos(a, b) {
  return jsonCanonico(a ?? {}) === jsonCanonico(b ?? {});
}

/** Um id que pareça e-mail sai mascarado (`eri…`); os demais saem como estão. */
export function idParaExibir(caminho) {
  const id = caminho.split('/').pop();
  return id.includes('@') ? `${id.slice(0, 3)}…` : id;
}

/**
 * Troca o projeto das referências (`referenceValue`) pelo projeto de destino. A produção grava
 * referências a `projects/crodiloja-599eb/…`, que outro projeto do Firestore recusa (R-0019, R-0025).
 * @returns {any}
 */
export function referenciasNoProjeto(/** @type {any} */ v, /** @type {string} */ projeto) {
  if (Array.isArray(v)) return v.map((x) => referenciasNoProjeto(x, projeto));
  if (v && typeof v === 'object') {
    return Object.fromEntries(
      Object.entries(v).map(([k, x]) => [
        k,
        k === 'referenceValue' && typeof x === 'string'
          ? x.replace(/^projects\/[^/]+\//, `projects/${projeto}/`)
          : referenciasNoProjeto(x, projeto),
      ]),
    );
  }
  return v;
}
