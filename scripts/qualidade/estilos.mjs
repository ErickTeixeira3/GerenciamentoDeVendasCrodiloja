// Estilos (F5-T01.b, DoD-13). Uso: npm run check:estilos [-- --atualizar | --criar]
//
// Conta, por arquivo de `src/`, o que a DoD-13 proíbe:
// - `style`: um `style={…}` com valor fixo. Só passa o objeto literal em que toda propriedade é uma propriedade
//   customizada do CSS (`'--largura': valor`), o jeito de levar um valor calculado para o módulo de CSS;
// - `cor`: uma cor escrita fora dos tokens (`#abc`, `rgb(0 …)`, `rgba(…)`, `hsl(…)` com número), em qualquer arquivo
//   de código ou de estilo fora de `src/plataforma/ui/estilos/`.
// Os testes ficam de fora. O código antigo fica na lista de exceções, que só diminui e fica vazia na F5-T08.
import fs from 'node:fs';
import path from 'node:path';
import { contarCores, contarEstilosFixos } from './estilosRegras.mjs';
import { arquivosDoRepositorio, conferirLinhaDeBase, RAIZ } from './linhaDeBase.mjs';

const CODIGO = /^src\/.*\.(jsx|tsx|ts|js|css)$/;
const TESTE = /\.test\.[jt]sx?$/;
const TOKENS = /^src\/plataforma\/ui\/estilos\//;
/** @type {Record<string, number>} */
const atuais = {};
for (const arquivo of arquivosDoRepositorio().filter((a) => CODIGO.test(a) && !TESTE.test(a) && !TOKENS.test(a))) {
  const texto = fs.readFileSync(path.join(RAIZ, arquivo), 'utf8');
  const estilos = /\.(jsx|tsx)$/.test(arquivo) ? contarEstilosFixos(texto) : 0;
  const cores = contarCores(texto);
  if (estilos) atuais[`${arquivo} :: style`] = estilos;
  if (cores) atuais[`${arquivo} :: cor`] = cores;
}

process.exitCode = conferirLinhaDeBase({
  titulo: 'Estilos (DoD-13)',
  arquivo: 'scripts/qualidade/excecoes-estilos.json',
  comando: 'npm run check:estilos',
  atuais,
  argumentos: process.argv.slice(2),
  detalhar: (chave) =>
    chave.endsWith(':: style')
      ? ["use um módulo de CSS; um valor calculado vai por propriedade customizada (style={{ '--x': v }})"]
      : ['use um token de plataforma/ui/estilos/tokens.css'],
});
