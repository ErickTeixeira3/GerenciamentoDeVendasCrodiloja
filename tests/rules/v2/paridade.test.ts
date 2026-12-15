// Paridade entre os esquemas e a estrutura das regras v2 (F6-T06.b; D-72; plano §5.5): para cada coleção (e cada
// `Versoes`), as funções `esquema<Chave>` geradas ficam sozinhas num conjunto de regras de teste, e o mesmo documento
// vai ao Zod e ao emulador. O documento gerado do esquema é aceito pelos dois; com um campo a mais, sem um campo, com
// um campo de outro tipo ou com outra `schemaVersao`, os dois recusam. Os metadados ficam de fora da troca de tipo:
// as regras os conferem nas funções comuns (`criacao`, `edicao`, `operacaoNova`), não na estrutura.
import { doc, setDoc } from 'firebase/firestore';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { TODOS_OS_ESQUEMAS } from '../../../scripts/modelo/manifestos';
import { funcaoDeEstrutura, funcaoDoEsquema, METADADOS_DAS_REGRAS } from '../../../scripts/rules/estrutura';
import { descricaoDe, documentoValido, ONTEM, valorDeOutroTipo } from './documentos';
import { banco, encerrarAmbiente, iniciarAmbiente } from './suporte';

interface Alvo {
  readonly chave: string;
  readonly versao: boolean;
  readonly colecao: string;
  readonly esquema: { safeParse(v: unknown): { success: boolean } };
}

const ALVOS: Alvo[] = Object.entries(TODOS_OS_ESQUEMAS).flatMap(([chave, e]) => [
  { chave, versao: false, colecao: `p_${chave.replace(/\//g, '_')}`, esquema: e.esquema as Alvo['esquema'] },
  ...(e.esquemaDaVersao
    ? [
        {
          chave,
          versao: true,
          colecao: `v_${chave.replace(/\//g, '_')}`,
          esquema: e.esquemaDaVersao as Alvo['esquema'],
        },
      ]
    : []),
]);

const REGRAS = [
  "rules_version = '2';",
  'service cloud.firestore {',
  '  match /databases/{database}/documents {',
  ...ALVOS.map((a) => funcaoDeEstrutura(a.chave, a.esquema, a.versao)),
  ...ALVOS.map(
    (a) =>
      `    match /${a.colecao}/{id} { allow create: if ${funcaoDoEsquema(a.chave, a.versao)}(request.resource.data); }`,
  ),
  '  }',
  '}',
].join('\n');

let n = 0;
async function aceito(colecao: string, dados: Record<string, unknown>): Promise<boolean> {
  n += 1;
  try {
    await setDoc(doc(banco('paridade'), `${colecao}/d${n}`), dados);
    return true;
  } catch {
    return false;
  }
}

beforeAll(async () => {
  const ambiente = await iniciarAmbiente('paridade', REGRAS);
  await ambiente.clearFirestore();
});
afterAll(() => encerrarAmbiente());

describe('paridade: esquema (Zod) × estrutura das regras', () => {
  for (const a of ALVOS) {
    it(`${a.chave}${a.versao ? ' (Versoes)' : ''}`, async () => {
      const descricao = descricaoDe(a.chave, a.versao);
      if (descricao.tipo !== 'objeto') throw new Error('esquema sem objeto');
      const base = documentoValido(a.chave, {});
      const valido = a.versao ? { ...base, vigenteDesde: ONTEM } : base;
      const variantes: [string, Record<string, unknown>][] = [
        ['válido', valido],
        ['campo a mais', { ...valido, campoEstranho: 1 }],
        ['outra schemaVersao', { ...valido, schemaVersao: 99 }],
      ];
      for (const [campo, desc] of Object.entries(descricao.campos)) {
        const { [campo]: _fora, ...sem } = valido;
        if (desc.tipo !== 'opcional') variantes.push([`sem ${campo}`, sem]);
        if (desc.tipo !== 'qualquer' && !METADADOS_DAS_REGRAS.has(campo)) {
          variantes.push([`${campo} de outro tipo`, { ...valido, [campo]: valorDeOutroTipo(desc) }]);
        }
      }
      const divergencias: string[] = [];
      for (const [nome, dados] of variantes) {
        const zod = a.esquema.safeParse(dados).success;
        const regras = await aceito(a.colecao, dados);
        if (zod !== regras) divergencias.push(`${nome}: zod ${zod}, regras ${regras}`);
        if (nome === 'válido' && !zod) divergencias.push('o documento válido não passa no Zod');
      }
      expect(divergencias).toEqual([]);
    });
  }
});
