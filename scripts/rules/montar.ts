// Montagem das regras v2 do Firestore (F6-T06.b; D-47, D-71, D-72; plano §5.5, "Montagem"). Junta, num arquivo só:
// - as funções comuns (`scripts/rules/comuns.rules`);
// - as permissões geradas das ações declaradas (`pode` vira a conferência do grupo da ação, no escopo dele) e dos
//   papéis (`permissoesCoerentes`);
// - a estrutura gerada dos esquemas (`esquema<Chave>`, em `estrutura.ts`);
// - a conferência do estoque desenrolada até o teto e o registro das conferências de auditoria dos módulos;
// - o trecho escrito à mão da plataforma e de cada módulo (`regras.rules`), que só cobre as próprias coleções;
// - as coleções reservadas, que negam tudo.
// Confere que toda coleção declarada tem regra, que cada trecho só cobre as coleções do dono, que toda ação citada
// existe e é do dono, da plataforma ou de um módulo de que ele depende (AF-23), e que nenhuma regra passa de 10 acessos
// (`get`, `getAfter`, `exists`, `existsAfter`) na conta estática.
import { GRUPOS, PAPEIS_DA_EMPRESA, PAPEIS_DA_LOJA, resolverPermissoes } from '@plataforma/acesso/acesso';
import type { AcaoDef } from '@plataforma/acesso/acesso';
import { chaveDaColecao, type DeclaracaoDeColecao, type ManifestoDeEsquemas } from '@plataforma/registros/colecoes';

import { contarAcessos, pioresCasosDosLotes, type AcessosDaRegra, type LoteDeReferencia } from './acessos';
import { funcoesDaAuditoria } from './auditoria';
import { funcaoDeEstrutura, funcaoDoEsquema, textoDasRegras } from './estrutura';

export interface Fragmento {
  /** `plataforma` ou o id do módulo. */
  readonly dono: string;
  /** Caminho do arquivo, para as mensagens. */
  readonly arquivo: string;
  readonly texto: string;
  /** As ações que o trecho pode citar: as da plataforma, as do dono e as dos módulos de que ele depende (D-72). */
  readonly acoesVisiveis?: ReadonlySet<string>;
}

export interface EntradaDaMontagem {
  readonly declaracoes: readonly DeclaracaoDeColecao[];
  readonly esquemas: ManifestoDeEsquemas;
  /** As ações declaradas (plataforma e módulos): id → definição. */
  readonly acoes: readonly (readonly [string, AcaoDef])[];
  readonly comuns: string;
  readonly fragmentos: readonly Fragmento[];
  /** Quantas entradas do `estoqueDelta` a conferência do estoque desenrola (sem laço nas regras). */
  readonly tetoDoEstoque: number;
  /** Quantas lojas com papel próprio um membro pode ter (a conferência das permissões é desenrolada). */
  readonly tetoDeLojasDoMembro: number;
  /** Coleções da raiz v1 arquivadas como somente leitura para o admin da plataforma (M015, F10-T01). */
  readonly arquivoRaiz?: readonly string[];
  /** As entidades que a conferência da auditoria testa primeiro (as dos lotes de estoque; F12-T02). */
  readonly primeiroNaAuditoria?: readonly string[];
  /** Os lotes de referência (RSK-24): a soma da conta estática das regras de cada documento vai no cabeçalho. */
  readonly lotes?: readonly LoteDeReferencia[];
}

export interface Montagem {
  readonly texto: string;
  readonly problemas: readonly string[];
  readonly acessos: readonly AcessosDaRegra[];
}

/** Os limites do Firestore por documento e por lote (get, getAfter, exists e existsAfter). */
export const LIMITE_DE_ACESSOS_POR_DOCUMENTO = 10;
export const LIMITE_DE_ACESSOS_POR_LOTE = 20;

const lista = (valores: readonly string[]) => `[${valores.map(textoDasRegras).join(', ')}]`;

// ——— Chaves dos caminhos dos trechos ———

interface Cobertura {
  readonly chave: string;
  readonly versao: boolean;
}

/** A chave da coleção que um `match` cobre; `null` no grupo de coleções (`/{caminho=**}/Membros/{uid}`). */
export function chaveDoMatch(caminho: string): Cobertura | null | 'invalido' {
  const partes = caminho.split('/').filter(Boolean);
  if (partes[0]?.startsWith('{') && partes[0].endsWith('=**}')) return partes.length === 3 ? null : 'invalido';
  const variavel = (p: string | undefined) => p !== undefined && /^\{\w+\}$/.test(p);
  let versao = false;
  if (partes.length >= 2 && partes.at(-2) === 'Versoes' && variavel(partes.at(-1))) {
    versao = true;
    partes.splice(-2, 2);
  }
  const doc = (p: string | undefined) => (variavel(p) ? '' : `/${p}`);
  if (partes.length === 2) return { chave: `global/${partes[0]}`, versao };
  if (partes[0] !== 'Empresas' || !variavel(partes[1])) return 'invalido';
  if (partes.length === 4 && partes[2] === 'Lojas' && variavel(partes[3])) return { chave: 'empresa/Lojas', versao };
  if (partes.length === 4) return { chave: `empresa/${partes[2]}${doc(partes[3])}`, versao };
  if (partes.length === 6 && partes[2] === 'Lojas' && variavel(partes[3])) {
    return { chave: `loja/${partes[4]}${doc(partes[5])}`, versao };
  }
  return 'invalido';
}

const MATCH = /^\s*match\s+(\S+)\s*\{/gm;

function conferirCobertura(entrada: EntradaDaMontagem): string[] {
  const problemas: string[] = [];
  const declaradas = new Map(entrada.declaracoes.map((d) => [chaveDaColecao(d), d]));
  const cobertas = new Map<string, string>();
  for (const f of entrada.fragmentos) {
    for (const [, caminho] of f.texto.matchAll(MATCH)) {
      const cobertura = chaveDoMatch(caminho as string);
      if (cobertura === 'invalido') {
        problemas.push(`${f.arquivo}: caminho fora do modelo (${caminho})`);
        continue;
      }
      const chave = cobertura === null ? 'empresa/Membros' : cobertura.chave;
      const nome = cobertura === null ? `${chave} (grupo)` : `${chave}${cobertura.versao ? ' (Versoes)' : ''}`;
      const d = declaradas.get(chave);
      if (!d) problemas.push(`${f.arquivo}: ${nome} não é uma coleção declarada`);
      else if (d.dono !== f.dono) problemas.push(`${f.arquivo}: ${nome} é do dono ${d.dono}`);
      else if (d.reservada) problemas.push(`${f.arquivo}: ${nome} é reservada (as regras são geradas)`);
      else if (cobertura?.versao && !entrada.esquemas[chave]?.esquemaDaVersao) {
        problemas.push(`${f.arquivo}: ${nome} não é versionada`);
      }
      if (cobertas.has(nome)) problemas.push(`${f.arquivo}: ${nome} já tem regra em ${cobertas.get(nome)}`);
      cobertas.set(nome, f.arquivo);
    }
  }
  for (const [chave, d] of declaradas) {
    if (d.reservada) continue;
    if (!cobertas.has(chave)) problemas.push(`${chave}: coleção declarada sem regra (dono ${d.dono})`);
    if (entrada.esquemas[chave]?.esquemaDaVersao && !cobertas.has(`${chave} (Versoes)`)) {
      problemas.push(`${chave}: versionada sem regra para Versoes`);
    }
  }
  return problemas;
}

// ——— Permissões (D-47, D-71) ———

const GRUPOS_DE_LOJA = GRUPOS.entradas()
  .filter(([, g]) => g.escopo === 'loja')
  .map(([id]) => id);

/**
 * Troca `pode(m, 'acao', l)`, `podeNaEmpresa(m, 'acao')`, `podeEmAlgumaLoja(m, 'acao')` e
 * `podeNumaDasLojas(m, 'acao', lojas)` pela conferência do grupo.
 */
export function trocarPermissoes(
  texto: string,
  acoes: ReadonlyMap<string, AcaoDef>,
  arquivo: string,
  visiveis?: ReadonlySet<string>,
): { texto: string; problemas: string[]; usadas: Set<string> } {
  const problemas: string[] = [];
  const usadas = new Set<string>();
  const grupoDe = (acao: string) => {
    const def = acoes.get(acao);
    if (!def) problemas.push(`${arquivo}: ação não declarada (${acao})`);
    else usadas.add(acao);
    if (def && visiveis && !visiveis.has(acao)) problemas.push(`${arquivo}: ação de um módulo fora do dono (${acao})`);
    return def?.grupo ?? acao;
  };
  const trocado = texto
    .replace(/\bpode\((\w+),\s*'([^']+)',\s*([^)]+)\)/g, (_, m: string, acao: string, l: string) => {
      const grupo = grupoDe(acao);
      return GRUPOS.obter(grupo)?.escopo === 'loja'
        ? `temGrupoLoja(${m}, ${textoDasRegras(grupo)}, ${l})`
        : `temGrupoEmpresa(${m}, ${textoDasRegras(grupo)})`;
    })
    .replace(/\bpodeNaEmpresa\((\w+),\s*'([^']+)'\)/g, (_, m: string, acao: string) => {
      return `temGrupoEmpresa(${m}, ${textoDasRegras(grupoDe(acao))})`;
    })
    .replace(/\bpodeEmAlgumaLoja\((\w+),\s*'([^']+)'\)/g, (_, m: string, acao: string) => {
      return `temGrupoEmAlgumaLoja(${m}, ${textoDasRegras(grupoDe(acao))})`;
    })
    .replace(/\bpodeNumaDasLojas\((\w+),\s*'([^']+)',\s*([\w.]+)\)/g, (_, m: string, acao: string, lojas: string) => {
      return `temGrupoNumaDasLojas(${m}, ${textoDasRegras(grupoDe(acao))}, ${lojas})`;
    });
  if (/\bpode(NaEmpresa|EmAlgumaLoja|NumaDasLojas)?\(/.test(trocado)) {
    problemas.push(`${arquivo}: \`pode\` fora do formato`);
  }
  return { texto: trocado, problemas, usadas };
}

function funcoesDePermissao(tetoDeLojas: number): string {
  const indices = Array.from({ length: tetoDeLojas }, (_, i) => i);
  const empresa = (papel: string | null) => lista(resolverPermissoes(papel as 'titular' | null, {}).empresa);
  const naLoja = (papelEmpresa: string | null, papelLoja: string) =>
    lista(resolverPermissoes(papelEmpresa as 'titular' | null, { x: papelLoja as 'gerente' }).lojas['x'] ?? []);
  const papeisDaEmpresa = Object.keys(PAPEIS_DA_EMPRESA);
  const papeisDaLoja = Object.keys(PAPEIS_DA_LOJA);
  const porLoja = (papelEmpresa: string | null) =>
    papeisDaLoja.map((p) => `p == ${textoDasRegras(p)} ? ${naLoja(papelEmpresa, p)}`).join(' : ') + " : ['?']";
  return [
    '    // ======================= Permissões (geradas das ações e dos papéis; plataforma/acesso) =======================',
    '    // Os grupos de escopo loja: valem em todas as lojas quando estão na empresa (D-57).',
    `    function gruposDeLoja() { return ${lista(GRUPOS_DE_LOJA)}; }`,
    `    // O grupo numa loja qualquer do membro (até ${tetoDeLojas} lojas com papel próprio; sem laço nas regras).`,
    '    function temGrupoEmAlgumaLoja(m, g) {',
    '      let ls = m.permissoes.lojas.values();',
    `      return g in m.permissoes.empresa`,
    ...indices.map((i) => `        || (ls.size() > ${i} && g in ls[${i}])`),
    '        ;',
    '    }',
    '    // O grupo numa das lojas do alvo (D-94): `lojas` é o mapa de papéis de um membro ou de um convite. Quem tem o',
    '    // grupo só numa loja consulta pela loja (`lojas.<id> in papéis`), e a regra prova o filtro.',
    '    function temGrupoNumaDasLojas(m, g, lojas) {',
    '      let ls = m.permissoes.lojas.keys();',
    `      return g in m.permissoes.empresa`,
    ...indices.map(
      (i) =>
        `        || (ls.size() > ${i} && g in m.permissoes.lojas[ls[${i}]] && lojas.get(ls[${i}], null) in ${lista(papeisDaLoja)})`,
    ),
    '        ;',
    '    }',
    '    // As permissões resolvidas dos papéis (`resolverPermissoes`, D-71): o membro gravado precisa trazer exatamente',
    `    // estas, para ninguém ganhar um grupo sem o papel. Até ${tetoDeLojas} lojas com papel próprio por membro.`,
    '    function gruposDaEmpresa(papel) {',
    `      return ${papeisDaEmpresa.map((p) => `papel == ${textoDasRegras(p)} ? ${empresa(p)}`).join(' : ')} : ${empresa(null)};`,
    '    }',
    '    function gruposNaLoja(papelEmpresa, p) {',
    `      return ${papeisDaEmpresa.map((pe) => `papelEmpresa == ${textoDasRegras(pe)} ? (${porLoja(pe)})`).join(' : ')} : (${porLoja(null)});`,
    '    }',
    '    function lojaDoMembroConfere(d, ls, i) {',
    '      return ls.size() <= i || d.permissoes.lojas.get(ls[i], null) == gruposNaLoja(d.papelEmpresa, d.lojas[ls[i]]);',
    '    }',
    '    function permissoesCoerentes(d) {',
    '      let ls = d.lojas.keys();',
    `      return ls.size() <= ${tetoDeLojas} && d.permissoes.empresa == gruposDaEmpresa(d.papelEmpresa)`,
    '        && d.permissoes.lojas.keys().toSet() == ls.toSet()',
    ...indices.map((i) => `        && lojaDoMembroConfere(d, ls, ${i})`),
    '        ;',
    '    }',
  ].join('\n');
}

// ——— Estoque (D-43, D-74) ———

/** Entradas do `estoqueDelta` conferidas por bloco (a conferência desenrolada, sem laço). */
export const BLOCO_DO_ESTOQUE = 5;

function funcoesDoEstoque(teto: number): string {
  if (teto % BLOCO_DO_ESTOQUE !== 0)
    throw new Error(`o teto do estoque (${teto}) tem de ser múltiplo de ${BLOCO_DO_ESTOQUE}`);
  const blocos = Array.from({ length: teto / BLOCO_DO_ESTOQUE }, (_, k) => k * BLOCO_DO_ESTOQUE);
  const deslocamentos = Array.from({ length: BLOCO_DO_ESTOQUE }, (_, j) => (j === 0 ? 'i' : `i + ${j}`));
  const blocoInteiro = deslocamentos.map((i) => `entradaPresente(novo, antes, ed[${i}], dep)`);
  const blocoParcial = deslocamentos.map((i) => `entradaDoEstoque(novo, antes, ed, n, dep, ${i})`);
  return [
    '    // ======================= Estoque: conferência do `estoqueDelta` (gerada; sem laço nas regras) =======================',
    `    // Até ${teto} entradas no \`estoqueDelta\` da operação (o teto do esquema, \`TETO_DO_ESTOQUE_DELTA\`); acima disso, o lote é negado.`,
    '    // O limite de 1.000 expressões vale por documento, e cada entrada custa dezenas: a auditoria confere o lote nulo',
    '    // (os lotes ficam para quando o recurso existir, D-61) e o delta inteiro diferente de zero; cada depósito confere',
    '    // o saldo das suas (um id que não é texto erra no `get` e nega o lote). A forma completa fica com o `audit:schema`.',
    '    function entradaDoDeltaValida(x) { return x.loteId == null && x.delta is int && x.delta != 0; }',
    '    function entradaDoDeltaGuardada(ed, n, i) { return n <= i || entradaDoDeltaValida(ed[i]); }',
    '    function blocoDoDeltaValido(ed, n, i) {',
    `      return n <= i || (n >= i + ${BLOCO_DO_ESTOQUE}`,
    `        ? ${deslocamentos.map((i) => `entradaDoDeltaValida(ed[${i}])`).join(' && ')}`,
    `        : ${deslocamentos.map((i) => `entradaDoDeltaGuardada(ed, n, ${i})`).join(' && ')});`,
    '    }',
    '    function estoqueDeltaValido(ed) {',
    '      let n = ed.size();',
    `      return n >= 1 && n <= ${teto}`,
    ...blocos.map((i) => `        && blocoDoDeltaValido(ed, n, ${i})`),
    '        ;',
    '    }',
    '    // No depósito, numa passada só: cada entrada vale 1 (deste depósito, com o saldo novo igual ao antigo mais o',
    '    // delta), 0 (de outro depósito ou além do fim) ou -1000 (saldo errado); a soma tem de ser o número de variantes',
    '    // alteradas, e só as variantes das entradas mudam (uma variante repetida conta duas vezes e nega o lote).',
    '    function entradaPresente(novo, antes, x, dep) {',
    '      return x.depositoId != dep ? 0 : (novo.get(x.varianteId, 0) == antes.get(x.varianteId, 0) + x.delta ? 1 : -1000);',
    '    }',
    `    // Em blocos de ${BLOCO_DO_ESTOQUE}: um bloco além do fim custa uma comparação; num bloco cheio, nenhuma entrada confere o fim.`,
    '    function entradaDoEstoque(novo, antes, ed, n, dep, i) { return n <= i ? 0 : entradaPresente(novo, antes, ed[i], dep); }',
    '    function blocoDoEstoque(novo, antes, ed, n, dep, i) {',
    `      return n <= i ? 0 : n >= i + ${BLOCO_DO_ESTOQUE}`,
    `        ? ${blocoInteiro.join(' + ')}`,
    `        : ${blocoParcial.join(' + ')};`,
    '    }',
    '    function deltaDoEstoqueConfere(novo, antes, ed, dep) {',
    '      let n = ed.size();',
    `      return n <= ${teto} && novo.diff(antes).affectedKeys().size() == 0`,
    ...blocos.map((i) => `        + blocoDoEstoque(novo, antes, ed, n, dep, ${i})`),
    '        ;',
    '    }',
  ].join('\n');
}

// ——— Montagem ———

const FUNCAO = /^\s*function (\w+)\(/gm;
const ESQUEMA_CITADO = /\b(esquema\w+)\(/g;

export function montarRegras(entrada: EntradaDaMontagem): Montagem {
  const problemas = conferirCobertura(entrada);
  const acoes = new Map(entrada.acoes);
  const usadas = new Set<string>();
  const trocar = (texto: string, arquivo: string, visiveis?: ReadonlySet<string>) => {
    const r = trocarPermissoes(texto, acoes, arquivo, visiveis);
    problemas.push(...r.problemas);
    for (const a of r.usadas) usadas.add(a);
    return r.texto;
  };

  // Só a estrutura que algum trecho usa (a das coleções sem escrita pelo cliente fica fora, D-79 nas regras).
  const citadas = new Set(
    [entrada.comuns, ...entrada.fragmentos.map((f) => f.texto)].flatMap((t) =>
      [...t.matchAll(ESQUEMA_CITADO)].map(([, n]) => n),
    ),
  );
  const estrutura: string[] = [];
  for (const [chave, { esquema, esquemaDaVersao }] of Object.entries(entrada.esquemas).sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    if (citadas.has(funcaoDoEsquema(chave))) estrutura.push(funcaoDeEstrutura(chave, esquema));
    if (esquemaDaVersao && citadas.has(funcaoDoEsquema(chave, true))) {
      estrutura.push(funcaoDeEstrutura(chave, esquemaDaVersao, true));
    }
  }
  const reservadas = entrada.declaracoes
    .filter((d) => d.reservada)
    .map((d) => {
      const caminho = d.escopo === 'loja' ? `Empresas/{e}/Lojas/{l}/${d.nome}` : `Empresas/{e}/${d.nome}`;
      return `    match /${caminho}/{documento=**} {\n      allow read, write: if false;\n    }`;
    });
  const arquivadasNaRaiz = (entrada.arquivoRaiz ?? []).map(
    (colecao) => `    match /${colecao}/{documento=**} {\n      allow read: if ehAdmin();\n    }`,
  );

  const auditoria = funcoesDaAuditoria(entrada.fragmentos, entrada.primeiroNaAuditoria);
  problemas.push(...auditoria.problemas);
  const partes = [
    trocar(entrada.comuns, 'scripts/rules/comuns.rules'),
    funcoesDePermissao(entrada.tetoDeLojasDoMembro),
    funcoesDoEstoque(entrada.tetoDoEstoque),
    auditoria.texto,
    '    // ======================= Estrutura (gerada dos esquemas; scripts/rules/estrutura.ts) =======================',
    ...estrutura,
    ...entrada.fragmentos.map((f) => trocar(f.texto, f.arquivo, f.acoesVisiveis)),
    '    // ======================= Coleções reservadas (§2.6): negam tudo até o recurso existir =======================',
    ...reservadas,
    ...(arquivadasNaRaiz.length > 0
      ? [
          '    // ======================= Arquivo v1 na raiz (M015, F10-T01): somente leitura para o admin da plataforma =======================',
          ...arquivadasNaRaiz,
        ]
      : []),
  ];
  const corpo = partes.map((p) => p.trimEnd()).join('\n\n');

  const definidas = [...corpo.matchAll(FUNCAO)].map(([, nome]) => nome as string);
  const repetidas = definidas.filter((nome, i) => definidas.indexOf(nome) !== i);
  for (const nome of new Set(repetidas)) problemas.push(`função definida mais de uma vez: ${nome}`);
  const esquemas = new Set(
    Object.keys(entrada.esquemas).flatMap((c) => [funcaoDoEsquema(c), funcaoDoEsquema(c, true)]),
  );
  for (const [, nome] of corpo.matchAll(ESQUEMA_CITADO)) {
    if (!esquemas.has(nome as string)) problemas.push(`estrutura citada sem esquema: ${nome}`);
  }

  const acessos = contarAcessos(corpo);
  for (const regra of acessos) {
    if (regra.acessos > LIMITE_DE_ACESSOS_POR_DOCUMENTO) {
      problemas.push(
        `${regra.caminho} (${regra.operacoes}): ${regra.acessos} acessos, acima de ${LIMITE_DE_ACESSOS_POR_DOCUMENTO}`,
      );
    }
  }

  const relatorio = acessos.map((r) => `//   ${r.caminho} [${r.operacoes}]: ${r.acessos}`);
  const lotes = pioresCasosDosLotes(entrada.lotes ?? [], acessos, LIMITE_DE_ACESSOS_POR_LOTE);
  problemas.push(...lotes.problemas);
  const relatorioDosLotes = lotes.linhas;
  const naoUsadas = [...acoes.keys()].filter((a) => !usadas.has(a)).sort();
  const texto = [
    "rules_version = '2';",
    '',
    '// REGRAS V2 DO FIRESTORE: ARQUIVO GERADO por `npm run rules:gerar` (scripts/rules). Não edite à mão: mude os',
    '// esquemas, as ações, scripts/rules/comuns.rules ou o `regras.rules` do dono da coleção e gere de novo.',
    '// Plano §5.5 (F6-T06.b). Tudo é negado por padrão; não há `delete` em lugar nenhum.',
    '//',
    '// Acessos (get, getAfter, exists, existsAfter) por regra, na conta estática (sem cache; limite: 10 por documento',
    '// e 20 por lote):',
    ...relatorio,
    ...(relatorioDosLotes.length > 0
      ? [
          '//',
          '// Pior caso por lote (RSK-24): a soma da conta estática das regras de cada documento do lote de referência.',
          ...relatorioDosLotes,
        ]
      : []),
    '//',
    `// Ações sem regra própria (conferidas só no app ou sem coleção ainda): ${naoUsadas.join(', ') || 'nenhuma'}.`,
    'service cloud.firestore {',
    '  match /databases/{database}/documents {',
    '',
    corpo,
    '  }',
    '}',
    '',
  ].join('\n');
  return { texto, problemas, acessos };
}
