// Declarações de módulos Node ESM/CJS dos scripts e das referências literais v1 usadas em testes diferenciais.
// Não declara `*.js` genericamente, garantindo que `src/` permaneça 100% TypeScript strict com `allowJs: false` (DoD-12).
declare module '*.mjs';
declare module '*.cjs';
declare module '*/referencia/v1/checkout.js';
declare module '*/referencia/v1/estoque.js';
declare module '*/referencia/v1/precos.js';
declare module '*/referencia/v1/promocoes.js';
