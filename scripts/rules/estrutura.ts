// Estrutura das regras v2 a partir dos esquemas (F6-T06.b; D-72; plano §5.5): cada esquema do manifesto vira uma
// função `esquema<Chave>(d)` com os campos permitidos e obrigatórios (`keys().hasOnly` e `hasAll`), os tipos, as
// faixas, os tamanhos, os valores conhecidos dos enums abertos e as `schemaVersao` aceitas. Lê os esquemas pela
// descrição neutra (`descreverEsquema`), sem o Zod nas regras.
//
// O que as regras não conferem (sem laço na linguagem das regras): o conteúdo de listas e de mapas (cada item, cada
// valor) e as verificações próprias do app (`refine`). Isso fica com o mapper e o `audit:schema` (F6-T04).
//
// Custo: o Firestore avalia no máximo 1.000 expressões por documento (medido na F6-T06.b). Por isso a estrutura é
// enxuta: os metadados, que as funções comuns já amarram (`criacao`, `edicao`, `operacaoNova`, autor e horário dos
// registros), só entram na lista de campos; um id é só texto (o Firestore recusa caminho inválido); um texto confere o
// tamanho máximo, não o mínimo; a lista de campos é conferida com `hasOnly` e o tamanho, sem repetir a lista; e um
// objeto dentro de outro (o `cancelamento` da venda, por exemplo) só tem os campos conferidos, não os tipos.
import { descreverEsquema, type Descricao } from '@plataforma/infra/esquemas/descrever';

/** Metadados que as funções comuns das regras amarram (autor, horário, versão, exclusão e operação do contador). */
export const METADADOS_DAS_REGRAS: ReadonlySet<string> = new Set([
  'criadoEm',
  'criadoPorUid',
  'atualizadoEm',
  'atualizadoPorUid',
  'versao',
  'excluido',
  'excluidoEm',
  'excluidoPorUid',
  'uid',
  'em',
  'ultimaOperacao',
  'vigenteDesde',
]);

/** `empresa/Produtos` → `EmpresaProdutos`; `loja/Configuracoes/formasPagamento` → `LojaConfiguracoesFormasPagamento`. */
export const nomeDaChave = (chave: string): string =>
  chave
    .split('/')
    .map((parte) => parte.charAt(0).toUpperCase() + parte.slice(1))
    .join('');

export const funcaoDoEsquema = (chave: string, versao = false): string =>
  `esquema${versao ? 'Versao' : ''}${nomeDaChave(chave)}`;

/** Texto entre aspas simples na linguagem das regras. */
export const textoDasRegras = (valor: string): string => `'${valor.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

const literal = (valor: string | number | boolean | null): string =>
  typeof valor === 'string' ? textoDasRegras(valor) : String(valor);

/** A expressão regular do esquema na sintaxe do RE2 das regras (`\d` vira `[0-9]`). */
export const regexDasRegras = (fonte: string): string => fonte.replace(/\\d/g, '[0-9]');

const lista = (valores: readonly (string | number | boolean | null)[]) => `[${valores.map(literal).join(', ')}]`;

function tamanho(v: string, min: number | undefined, max: number | undefined, partes: string[]) {
  if (min !== undefined && min > 0) partes.push(`${v}.size() >= ${min}`);
  if (max !== undefined) partes.push(`${v}.size() <= ${max}`);
}

/** A condição (expressão booleana das regras) de que `v` segue a descrição. */
export function condicao(descricao: Descricao, v: string): string {
  const partes: string[] = [];
  switch (descricao.tipo) {
    case 'texto':
      if (descricao.valores) return `${v} in ${lista(descricao.valores)}`;
      partes.push(`${v} is string`);
      if (descricao.id) return partes[0] as string;
      tamanho(v, undefined, descricao.max, partes);
      if (descricao.regex) partes.push(`${v}.matches(${textoDasRegras(regexDasRegras(descricao.regex))})`);
      return partes.join(' && ');
    case 'inteiro':
      partes.push(`${v} is int`);
      if (descricao.min !== undefined) partes.push(`${v} >= ${descricao.min}`);
      if (descricao.max !== undefined) partes.push(`${v} <= ${descricao.max}`);
      return partes.join(' && ');
    case 'numero':
      return `${v} is number`;
    case 'booleano':
      return `${v} is bool`;
    case 'nulo':
      return `${v} == null`;
    case 'instante':
      return `${v} is timestamp`;
    case 'literal':
      return descricao.valores.length === 1
        ? `${v} == ${literal(descricao.valores[0] ?? null)}`
        : `${v} in ${lista(descricao.valores)}`;
    case 'anulavel':
      return `(${v} == null || ${condicao(descricao.de, v)})`;
    case 'opcional':
      throw new Error('campo opcional fora de um objeto');
    case 'lista':
      partes.push(`${v} is list`);
      tamanho(v, descricao.min, descricao.max, partes);
      return partes.join(' && ');
    case 'mapa':
      return `${v} is map`;
    case 'objeto': {
      const campos = Object.keys(descricao.campos);
      if (v !== 'd') partes.push(`${v} is map`);
      const obrigatorios = campos.filter((campo) => descricao.campos[campo]?.tipo !== 'opcional');
      partes.push(`${v}.keys().hasOnly(${lista(campos)})`);
      partes.push(
        obrigatorios.length === campos.length
          ? `${v}.keys().size() == ${campos.length}`
          : `${v}.keys().hasAll(${lista(obrigatorios)})`,
      );
      // Um objeto dentro de outro só confere os campos: os tipos de dentro custam expressões que a venda não tem.
      if (v !== 'd') return partes.join(' && ');
      for (const [campo, desc] of Object.entries(descricao.campos)) {
        if (desc.tipo === 'qualquer' || (v === 'd' && METADADOS_DAS_REGRAS.has(campo))) continue;
        partes.push(
          desc.tipo === 'opcional'
            ? `(!(${textoDasRegras(campo)} in ${v}) || ${condicao(desc.de, `${v}.${campo}`)})`
            : condicao(desc, `${v}.${campo}`),
        );
      }
      return partes.join(' && ');
    }
    case 'uniao':
      return `(${descricao.opcoes.map((opcao) => `(${condicao(opcao, v)})`).join(' || ')})`;
    case 'qualquer':
      return 'true';
  }
}

/** O que a regra de estrutura deixa de conferir, para o relatório (campo → motivo). */
export function semConferencia(descricao: Descricao, caminho = ''): string[] {
  switch (descricao.tipo) {
    case 'lista':
      return [`${caminho}[]`];
    case 'mapa':
      return [`${caminho}{}`];
    case 'inteiro':
      return descricao.opaco ? [`${caminho} (refine)`] : [];
    case 'anulavel':
    case 'opcional':
      return semConferencia(descricao.de, caminho);
    case 'objeto':
      if (caminho) return [`${caminho}.*`];
      return Object.entries(descricao.campos).flatMap(([campo, desc]) => semConferencia(desc, campo));
    case 'uniao':
      return descricao.opcoes.flatMap((opcao) => semConferencia(opcao, caminho));
    default:
      return [];
  }
}

/** Divide a condição nos `&&` de fora dos parênteses e dos colchetes (uma conferência por linha). */
function partesDoTopo(expressao: string): string[] {
  const partes: string[] = [];
  let profundidade = 0;
  let inicio = 0;
  for (let i = 0; i < expressao.length; i += 1) {
    const c = expressao[i];
    if (c === '(' || c === '[') profundidade += 1;
    else if (c === ')' || c === ']') profundidade -= 1;
    else if (profundidade === 0 && expressao.startsWith(' && ', i)) {
      partes.push(expressao.slice(inicio, i));
      inicio = i + 4;
    }
  }
  partes.push(expressao.slice(inicio));
  return partes;
}

/** A função das regras de um esquema: `function esquemaX(d) { return …; }`. */
export function funcaoDeEstrutura(chave: string, esquema: unknown, versao = false): string {
  const descricao = descreverEsquema(esquema);
  if (descricao.tipo !== 'objeto') throw new Error(`${chave}: o esquema do documento precisa ser um objeto`);
  const corpo = partesDoTopo(condicao(descricao, 'd')).join('\n        && ');
  return `    function ${funcaoDoEsquema(chave, versao)}(d) {\n      return ${corpo};\n    }`;
}
