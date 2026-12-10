// Regras de dependência do plano §4.3 (.dependency-cruiser.cjs; DoD-11), conferidas num projeto de exemplo:
// cada violação esperada aparece, e nenhuma dependência permitida é acusada (F0-T09).
// O código real ainda não tem módulos, então sem este teste uma regra errada passaria em silêncio.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { RAIZ } from '../../scripts/qualidade/linhaDeBase.mjs';
import { apagarPastaTemporaria, gravarArquivos, pastaTemporaria } from '../suporte/pastaTemporaria';

const PERMITIDAS = {
  'src/modulos/catalogo/dominio/produto.ts': 'export const produto = 1;',
  'src/modulos/catalogo/publico/dominio/index.ts': "export * from '../../dominio/produto';",
  'src/modulos/estoque/publico/dominio/index.ts': "export * from '../../dominio/saldo';",
  'src/modulos/estoque/dominio/saldo.ts':
    "import { produto } from '../../catalogo/publico/dominio/index';\nexport const saldo = produto;",
  'src/modulos/estoque/aplicacao/repor.ts': "import { saldo } from '../dominio/saldo';\nexport const repor = saldo;",
  'src/modulos/estoque/infra/repositorio.ts':
    "import { repor } from '../aplicacao/repor';\nimport 'firebase/firestore';\nimport '../../../plataforma/tenancy/caminhos';\nexport const repositorio = repor;",
  'src/modulos/estoque/ui/Saldo.tsx':
    "import { repor } from '../aplicacao/repor';\nimport 'react';\nexport const Saldo = repor;",
  'src/modulos/estoque/modulo.dados.ts': "export { repositorio } from './infra/repositorio';",
  'src/modulos/estoque/dominio/saldo.test.ts': "import '../infra/repositorio';",
  'src/app/modulos.ts': "export * from '../modulos/estoque/modulo.dados';",
  'src/plataforma/dominio/dinheiro.ts': 'export const centavos = 1;',
  'src/plataforma/tenancy/caminhos.ts':
    "import { centavos } from '../dominio/dinheiro';\nexport const caminho = centavos;",
  'src/plataforma/infra/firestore.ts':
    "import { caminho } from '../tenancy/caminhos';\nimport 'firebase/firestore';\nexport const f = caminho;",
  'src/plataforma/infra/firebase/cliente.ts': "import 'firebase/firestore';\nexport const db = 1;",
  'src/app/composicao.firebase.ts':
    "import { db } from '../plataforma/infra/firebase/cliente';\nexport const app = db;",
};

const PROIBIDAS = {
  'src/plataforma/dominio/errado.ts': "import '../../modulos/catalogo/publico/dominio/index';",
  'src/plataforma/aplicacao/porta.ts': "import '../infra/firestore';",
  'src/modulos/estoque/dominio/interno.ts': "import '../../catalogo/dominio/produto';",
  'src/modulos/catalogo/dominio/volta.ts': "import '../../estoque/publico/dominio/index';",
  'src/modulos/estoque/dominio/comReact.ts': "import 'react';",
  'src/modulos/estoque/aplicacao/usaInfra.ts': "import '../infra/repositorio';",
  'src/modulos/estoque/infra/outroModulo.ts': "import '../../catalogo/publico/dominio/index';",
  'src/modulos/estoque/ui/Errado.tsx':
    "import 'firebase/firestore';\nimport '../infra/repositorio';\nimport '../../../plataforma/tenancy/caminhos';",
  'src/modulos/vendas/ui/Venda.tsx': "import '../../estoque/modulo.dados';",
  'src/modulos/estoque/dominio/a.ts': "import './b';\nexport const a = 1;",
  'src/modulos/estoque/dominio/b.ts': "import './a';\nexport const b = 1;",
  'src/modulos/vendas/usaApp.ts': "import '../../app/modulos';",
  'src/usaScript.ts': "import '../scripts/x';",
  'src/components/Tela.tsx': "import 'firebase/firestore';\nimport '../plataforma/infra/firebase/cliente';",
  'scripts/x.ts': 'export const x = 1;',
};

const BASE = {
  'tsconfig.json': '{ "compilerOptions": { "jsx": "react-jsx", "module": "ESNext", "moduleResolution": "bundler" } }',
  'node_modules/react/package.json': '{ "name": "react", "main": "index.js" }',
  'node_modules/react/index.js': 'module.exports = {};',
  'node_modules/firebase/package.json': '{ "name": "firebase" }',
  'node_modules/firebase/firestore/index.js': 'module.exports = {};',
};

const REACT = 'node_modules/react/index.js';
const FIREBASE = 'node_modules/firebase/firestore/index.js';
const ESPERADAS = [
  'plataforma-so-importa-plataforma: src/plataforma/dominio/errado.ts → src/modulos/catalogo/publico/dominio/index.ts',
  'plataforma-aplicacao-camadas: src/plataforma/aplicacao/porta.ts → src/plataforma/infra/firestore.ts',
  'modulo-so-pelo-publico: src/modulos/estoque/dominio/interno.ts → src/modulos/catalogo/dominio/produto.ts',
  'grafo-catalogo: src/modulos/catalogo/dominio/volta.ts → src/modulos/estoque/publico/dominio/index.ts',
  `dominio-e-aplicacao-sem-react-nem-firebase: src/modulos/estoque/dominio/comReact.ts → ${REACT}`,
  'aplicacao-camadas: src/modulos/estoque/aplicacao/usaInfra.ts → src/modulos/estoque/infra/repositorio.ts',
  'infra-nao-usa-outros-modulos: src/modulos/estoque/infra/outroModulo.ts → src/modulos/catalogo/publico/dominio/index.ts',
  `ui-sem-firebase: src/modulos/estoque/ui/Errado.tsx → ${FIREBASE}`,
  `firebase-so-na-infra: src/modulos/estoque/ui/Errado.tsx → ${FIREBASE}`,
  `firebase-so-na-infra: src/components/Tela.tsx → ${FIREBASE}`,
  'cliente-do-firebase-so-no-app: src/components/Tela.tsx → src/plataforma/infra/firebase/cliente.ts',
  'ui-camadas: src/modulos/estoque/ui/Errado.tsx → src/modulos/estoque/infra/repositorio.ts',
  'ui-camadas: src/modulos/estoque/ui/Errado.tsx → src/plataforma/tenancy/caminhos.ts',
  'tenancy-so-na-infra: src/modulos/estoque/ui/Errado.tsx → src/plataforma/tenancy/caminhos.ts',
  'modulo-so-pelo-publico: src/modulos/vendas/ui/Venda.tsx → src/modulos/estoque/modulo.dados.ts',
  'definicao-do-modulo-so-no-app: src/modulos/vendas/ui/Venda.tsx → src/modulos/estoque/modulo.dados.ts',
  'sem-ciclos: src/modulos/estoque/dominio/a.ts ↔ src/modulos/estoque/dominio/b.ts',
  'modulo-nao-importa-app: src/modulos/vendas/usaApp.ts → src/app/modulos.ts',
  'src-nao-importa-scripts-nem-testes: src/usaScript.ts → scripts/x.ts',
];

interface Violacao {
  rule: { name: string };
  from: string;
  to: string;
}

let projeto = '';
let relatorio: { summary: { violations: Violacao[] } };

beforeAll(() => {
  projeto = pastaTemporaria();
  gravarArquivos(projeto, { ...BASE, ...PERMITIDAS, ...PROIBIDAS });
  const r = spawnSync(
    process.execPath,
    [
      path.join(RAIZ, 'node_modules', 'dependency-cruiser', 'bin', 'dependency-cruiser.mjs'),
      'src',
      '--config',
      path.join(RAIZ, '.dependency-cruiser.cjs'),
      '--output-type',
      'json',
    ],
    { cwd: projeto, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 60_000 },
  );
  relatorio = JSON.parse(r.stdout);
}, 90_000);
afterAll(() => apagarPastaTemporaria(projeto));

describe('regras de dependência (plano §4.3)', () => {
  it('acusam exatamente as violações esperadas, e nenhuma dependência permitida', () => {
    // Um ciclo aparece uma vez, a partir de qualquer ponta: compara pelo par de arquivos.
    const achadas = relatorio.summary.violations.map((v) =>
      v.rule.name === 'sem-ciclos'
        ? `sem-ciclos: ${[v.from, v.to].sort().join(' ↔ ')}`
        : `${v.rule.name}: ${v.from} → ${v.to}`,
    );
    expect(achadas.sort()).toEqual([...ESPERADAS].sort());
  });

  it('nenhuma violação sai de um arquivo permitido', () => {
    const permitidos = new Set(Object.keys(PERMITIDAS));
    expect(relatorio.summary.violations.filter((v) => permitidos.has(v.from))).toEqual([]);
  });
});
