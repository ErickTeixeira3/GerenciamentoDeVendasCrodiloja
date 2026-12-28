// Regras de dependência do plano §4.3 (DoD-11 e DoD-27), verificadas pelo `check:dependencias` no `verify` (F0-T09).
//
// - Nenhum ciclo.
// - A plataforma não conhece os módulos, o app nem o código antigo; só o app importa o app.
// - Entre módulos, só pelo `publico/` e seguindo o grafo de dependências (os antigos nunca dependem dos novos).
// - Dentro de um módulo, as camadas da tabela do §4.3; a plataforma segue as mesmas camadas (D-72).
// - `plataforma/tenancy` (caminhos do Firestore) só é importada pela infra.
// - O SDK do Firebase só entra pela infra, e o cliente do Firebase só pela raiz de composição (F3-T05).
// Os testes (*.test.*) ficam fora das regras de camada: testam a camada e podem montar adaptadores.
// As regras são conferidas com um projeto de exemplo em tests/unidade/dependencias.test.ts.

const { GRAFO } = require('./scripts/qualidade/grafo.cjs');

const TESTE = '\\.test\\.[jt]sx?$';
const REACT = '(^|/)node_modules/(react|react-dom)/';
const FIREBASE = '(^|/)node_modules/(firebase|@firebase)/';
const camada = (nome) => ({ path: `^src/modulos/([^/]+)/${nome}/`, pathNot: TESTE });

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'sem-ciclos',
      comment: 'As dependências formam um grafo sem ciclos (plano §4.3).',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'src-nao-importa-scripts-nem-testes',
      severity: 'error',
      from: { path: '^src/', pathNot: TESTE },
      to: { path: '^(scripts|tests)/' },
    },
    {
      name: 'teste-de-src-so-importa-o-apoio-dos-testes',
      comment:
        'Um teste em src/ usa o apoio comum dos testes (tests/suporte/, como o axe da F5-T02), e nada mais de fora.',
      severity: 'error',
      from: { path: ['^src/.*' + TESTE] },
      to: { path: '^(scripts|tests)/', pathNot: '^tests/suporte/' },
    },
    {
      name: 'plataforma-so-importa-plataforma',
      comment:
        'A plataforma não importa modulos/, app/ nem o código antigo: conhece os módulos só pelos registros (plano §4.3).',
      severity: 'error',
      from: { path: '^src/plataforma/' },
      to: { path: '^src/', pathNot: '^src/plataforma/' },
    },
    {
      name: 'modulo-nao-importa-app',
      comment: 'app/ é a raiz de composição: importa tudo e não é importado pelos módulos (plano §4.3).',
      severity: 'error',
      from: { path: '^src/modulos/' },
      to: { path: '^src/app/' },
    },

    // Entre módulos
    {
      name: 'modulo-so-pelo-publico',
      comment: 'Um módulo só importa outro pelo publico/ dele (plano §4.3).',
      severity: 'error',
      from: { path: '^src/modulos/([^/]+)/' },
      to: { path: '^src/modulos/', pathNot: ['^src/modulos/$1/', '^src/modulos/[^/]+/publico/'] },
    },
    ...Object.entries(GRAFO).map(([modulo, dependencias]) => ({
      name: `grafo-${modulo}`,
      comment: `${modulo} só depende de: ${dependencias.join(', ') || 'nenhum outro módulo'} (plano §4.3).`,
      severity: 'error',
      from: { path: `^src/modulos/${modulo}/` },
      to: { path: '^src/modulos/', pathNot: `^src/modulos/(${[modulo, ...dependencias].join('|')})/` },
    })),
    {
      name: 'definicao-do-modulo-so-no-app',
      comment:
        'modulo.dados.ts, modulo.ui.ts e modulo.esquemas.ts só são importados por app/, scripts/ e testes (§4.3).',
      severity: 'error',
      from: { pathNot: ['^src/app/', '^scripts/', '^tests/', TESTE] },
      to: { path: '^src/modulos/[^/]+/modulo\\.(dados|ui|esquemas)\\.[jt]sx?$' },
    },
    {
      name: 'manifesto-de-esquemas-fora-do-app',
      comment:
        'modulo.esquemas.ts (manifesto de esquemas, F6-T01) é só de scripts, testes e dos formatos de leitura do app (src/app/formatosDasColecoes.ts, F14-T01, D-100): o resto do app importa só o esquema que usa (D-79).',
      severity: 'error',
      from: { path: '^src/', pathNot: [TESTE, '^src/app/formatosDasColecoes\\.ts$'] },
      to: { path: '^src/(plataforma|modulos/[^/]+)/modulo\\.esquemas\\.[jt]sx?$' },
    },
    {
      name: 'dominio-so-usa-dominio-publico',
      severity: 'error',
      from: camada('dominio'),
      to: { path: '^src/modulos/[^/]+/publico/(aplicacao|infra|ui)/', pathNot: '^src/modulos/$1/' },
    },
    {
      name: 'aplicacao-so-usa-dominio-e-aplicacao-publicos',
      severity: 'error',
      from: camada('aplicacao'),
      to: { path: '^src/modulos/[^/]+/publico/(infra|ui)/', pathNot: '^src/modulos/$1/' },
    },
    {
      name: 'infra-nao-usa-outros-modulos',
      severity: 'error',
      from: camada('infra'),
      to: { path: '^src/modulos/', pathNot: '^src/modulos/$1/' },
    },
    {
      name: 'ui-nao-usa-infra-publica',
      severity: 'error',
      from: camada('ui'),
      to: { path: '^src/modulos/[^/]+/publico/infra/', pathNot: '^src/modulos/$1/' },
    },

    // Camadas dentro do módulo (tabela do §4.3)
    {
      name: 'dominio-camadas',
      comment: 'dominio: o próprio dominio, plataforma/{dominio,registros} (plano §4.3).',
      severity: 'error',
      from: camada('dominio'),
      to: {
        path: ['^src/modulos/$1/(aplicacao|infra|ui)/', '^src/plataforma/'],
        pathNot: '^src/plataforma/(dominio|registros)/',
      },
    },
    {
      name: 'aplicacao-camadas',
      comment:
        'aplicacao: o próprio dominio, plataforma/{dominio,aplicacao,acesso,assinatura,eventos,alertas,registros}.',
      severity: 'error',
      from: camada('aplicacao'),
      to: {
        path: ['^src/modulos/$1/(infra|ui)/', '^src/plataforma/'],
        pathNot: '^src/plataforma/(dominio|aplicacao|acesso|assinatura|eventos|alertas|registros)/',
      },
    },
    {
      name: 'infra-camadas',
      comment: 'infra: a própria aplicacao e o próprio dominio, plataforma/{dominio,aplicacao,infra,tenancy}.',
      severity: 'error',
      from: camada('infra'),
      to: {
        path: ['^src/modulos/$1/ui/', '^src/plataforma/'],
        pathNot: '^src/plataforma/(dominio|aplicacao|infra|tenancy)/',
      },
    },
    {
      name: 'ui-camadas',
      comment: 'ui: a própria aplicacao e o próprio dominio, plataforma/{dominio,aplicacao,ui,i18n,acesso,assinatura}.',
      severity: 'error',
      from: camada('ui'),
      to: {
        path: ['^src/modulos/$1/infra/', '^src/plataforma/'],
        pathNot: '^src/plataforma/(dominio|aplicacao|ui|i18n|acesso|assinatura)/',
      },
    },
    {
      name: 'dominio-e-aplicacao-sem-react-nem-firebase',
      severity: 'error',
      from: { path: '^src/modulos/[^/]+/(dominio|aplicacao)/', pathNot: TESTE },
      to: { path: [REACT, FIREBASE] },
    },
    {
      name: 'ui-sem-firebase',
      comment: 'Um componente nunca importa o Firebase (AGENTS.md §4).',
      severity: 'error',
      from: { path: '^src/modulos/[^/]+/ui/', pathNot: TESTE },
      to: { path: FIREBASE },
    },
    {
      name: 'firebase-so-na-infra',
      comment:
        'Desde a F3-T05, só a infra (da plataforma e dos módulos) importa o SDK do Firebase; as telas antigas também não.',
      severity: 'error',
      from: { path: '^src/', pathNot: ['^src/plataforma/infra/', '^src/modulos/[^/]+/infra/', TESTE] },
      to: { path: FIREBASE },
    },
    {
      name: 'cliente-do-firebase-so-no-app',
      comment:
        'O cliente do Firebase (app, Firestore e Auth inicializados) só é montado pela raiz de composição (F3-T05).',
      severity: 'error',
      from: { path: '^src/', pathNot: ['^src/app/', '^src/plataforma/infra/', TESTE] },
      to: { path: '^src/plataforma/infra/firebase/cliente' },
    },

    // Camadas da plataforma (D-72)
    {
      name: 'plataforma-dominio-e-regras-puras',
      comment:
        'dominio, acesso, assinatura, alertas, registros e eventos não usam aplicacao, infra, tenancy, interface nem configuração.',
      severity: 'error',
      from: { path: '^src/plataforma/(dominio|acesso|assinatura|alertas|registros|eventos)/', pathNot: TESTE },
      to: { path: '^src/plataforma/(aplicacao|infra|tenancy|ui|i18n|config)/' },
    },
    {
      name: 'plataforma-aplicacao-camadas',
      severity: 'error',
      from: { path: '^src/plataforma/aplicacao/', pathNot: TESTE },
      to: { path: '^src/plataforma/(infra|tenancy|ui|i18n|config)/' },
    },
    {
      name: 'plataforma-infra-sem-interface',
      severity: 'error',
      from: { path: '^src/plataforma/(infra|tenancy)/', pathNot: TESTE },
      to: { path: '^src/plataforma/(ui|i18n)/' },
    },
    {
      name: 'plataforma-interface-sem-infra',
      severity: 'error',
      from: { path: '^src/plataforma/(ui|i18n)/', pathNot: TESTE },
      to: { path: ['^src/plataforma/(infra|tenancy)/', FIREBASE] },
    },
    {
      name: 'plataforma-nucleo-sem-react-nem-firebase',
      severity: 'error',
      from: {
        path: '^src/plataforma/(dominio|acesso|assinatura|alertas|registros|eventos|aplicacao|tenancy)/',
        pathNot: TESTE,
      },
      to: { path: [REACT, FIREBASE] },
    },
    {
      name: 'tenancy-so-na-infra',
      comment: 'Só a infra importa plataforma/tenancy, o único construtor de caminhos do Firestore (D-25, D-56).',
      severity: 'error',
      from: {
        pathNot: ['^src/plataforma/(infra|tenancy)/', '^src/modulos/[^/]+/infra/', '^scripts/', '^tests/', TESTE],
      },
      to: { path: '^src/plataforma/tenancy/' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '(^|/)(dist|coverage|test-results|playwright-report)/' },
    moduleSystems: ['es6', 'cjs'],
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      mainFields: ['module', 'main', 'types', 'typings'],
      extensions: ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.d.ts'],
    },
  },
};
