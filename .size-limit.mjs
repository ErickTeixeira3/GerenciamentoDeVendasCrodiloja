// Orçamento do JavaScript com gzip (F4-T04; D-79, DoD-16), lido pelo `check:bundle` (size-limit) depois do build.
// Os blocos de cada parte saem do manifesto do Vite (`dist/.vite/manifest.json`): um bloco conta na primeira parte que
// o carrega. A abertura (o login) tem a meta de 250 kB da DoD-16; os limites ficam no medido, com folga de até 1,5 kB,
// e só sobem com registro. Uma seção nova carregada sob demanda precisa de um limite aqui.
import { existsSync, readFileSync } from 'node:fs';

const MANIFESTO = 'dist/.vite/manifest.json';
const DEPOIS_DO_LOGIN = 'src/app/AppDaConta.tsx';

/**
 * Limites em kB com gzip (medidos no R-0099; a abertura, depois do login, o total e as abas de Produtos e de Regras de
 * Preço, no R-0114 e no R-0115; `depoisDoLogin` e `todos` atualizados na F6-T02.f, R-0137, pelos repositórios e esquemas v2,
 * na F8-T04, R-0175, pela ativação do App Check via reCAPTCHA Enterprise, e na F10-T07 pela atualização de segurança
 * do SDK Firebase 13.x via `npm audit fix`; `todos` na F11-T04.b, R-0189, pela edição de venda: prévia do estoque v2,
 * erros do contexto e `contextoPreco` da origem nova; `depoisDoLogin` na F11-T07.b, R-0197, pela criação retomável de
 * empresa e loja: `lerSeExiste`, `criarSoALoja` e os passos pulados, medido em 249,03 kB; `todos` na F11-T07.a, R-0199,
 * pela exclusão de depósito retomável: o planejamento em lotes, o padrão novo e o participante das origens, medido em
 * 465,32 kB; `todos` e `depoisDoLogin` na F12-T04, R-0206, pelo modo somente leitura nas telas e pela sessão que
 * acompanha o membro no gate, medidos em 466,57 kB e 250,03 kB; `todos` na F12-T06, R-0207, pela tela do motivo do
 * acesso da plataforma, pelos motivos da falha no gate e pelo repositório único de `Usuarios/{uid}`, medido em 467,5 kB;
 * `todos` e `depoisDoLogin` na F13-T01, R-0213, pelas coleções da sessão sobre as entidades com as listas da tela
 * calculadas delas, medidos em 468,2 kB e 251,44 kB; no fim da F13, R-0219, sem o formato v1, 463,27 kB e 246,7 kB);
 * `todos` e `depoisDoLogin` na F14-T01, R-0224 (D-100), pela leitura conferida: o `zod/mini`, os esquemas de todas as
 * coleções e as conversões entram no bloco de depois do login, medidos em 476,57 kB e 259,96 kB; `todos` na F14-T02.c,
 * R-0227, pelas fontes de alerta montadas na faixa de avisos do shell e pelo recurso do plano nas seções e nas abas,
 * medido em 477,54 kB; `todos` e `depoisDoLogin` na F14-T03.b, R-0232, pela conferência do limite do plano no servidor
 * e pelo uso do plano na sessão, medidos em 478,57 kB e 261,37 kB; `todos` e as abas de produtos e de estoque na
 * F14-T03.c, R-0233, pelo "N de M" do plano nos formulários com limite (`UsoDoPlano` e `useLimitesDoCadastro`), medidos
 * em 479,7 kB, 14,41 kB e 20,73 kB; `depoisDoLogin` na F14-T04.b, R-0236, pela coleção sob demanda (os saldos só com
 * uma tela que os mostra), medido em 261,64 kB; `todos` e `depoisDoLogin` na F14-T04.c, R-0237, pelo lucro sob pedido
 * (o período do histórico, a recusa acima de 92 dias no serviço de relatórios, o cartão do lucro e os textos), medidos
 * em 480,84 kB e 262,08 kB; `abertura`, `depoisDoLogin`, `todos` e as seções do histórico, da equipe e da empresa na
 * F14-T05.c, R-0242, pela leitura que falha mostrada com o motivo (os textos, o `AvisoDeFalha`, o `useLeituras`, a
 * exportação com a coleção e o registro da conferência das vendas pendentes), medidos em 140,15 kB, 263,04 kB,
 * 483,85 kB, 16,11 kB, 4,95 kB e 4,13 kB; `todos` e `depoisDoLogin` na F15-T02.b, R-0255, pela exportação completa (a
 * leitura só no servidor, as versões e o documento da empresa), medidos em 485,3 kB e 264,38 kB; a aba de
 * produtos e o slot do estoque na F15-T03.a, R-0257, pelo `Spinner` do kit, que virou um bloco compartilhado, medidos em
 * 14,59 kB e 9,01 kB; `depoisDoLogin` na F15-T03.b, R-0258, pela `Janela` do kit, medido em 265,03 kB; `todos`
 * na F15-T03.c, R-0259, pelas chamadas do `Field` e do `Tabs` nas telas, medido em 486,2 kB; a seção da
 * equipe na F15-T03.d, R-0260, pelo nome da pessoa nos botões da lista, medida em 5,52 kB; `abertura`, `depoisDoLogin`
 * e `todos` na F15-T05.d, R-0265, pela atualização do app instalado, pela tela sob demanda que se refaz, pela situação
 * da empresa na sessão, pela troca de loja e pelos textos, medidos em 141,49 kB, 266,44 kB e 489,1 kB; as seções e as
 * abas pelo arquivo da tela carregada sob demanda.
 */
const LIMITES = {
  abertura: 142.5,
  depoisDoLogin: 267.5,
  secoes: {
    'src/app/TelaDeConviteRota.tsx': 2.5,
    'src/modulos/vendas/ui/pdv/TelaDoPdv.tsx': 15,
    'src/modulos/vendas/ui/historico/TelaDoHistorico.tsx': 16.5,
    'src/modulos/relatorios/ui/SlotIndicadoresDoHistorico.tsx': 1,
    'src/modulos/catalogo/ui/TelaDeProdutos.tsx': 1,
    'src/modulos/catalogo/ui/produtos/AbaDeProdutos.tsx': 15,
    'src/modulos/catalogo/ui/taxonomia/AbaDeCategorias.tsx': 4.5,
    'src/modulos/catalogo/ui/taxonomia/AbaDeColecoes.tsx': 4.5,
    'src/modulos/estoque/ui/estoque/AbaDeEstoque.tsx': 21,
    'src/modulos/estoque/ui/slots/SlotEstoqueDoCard.tsx': 1.5,
    'src/modulos/estoque/ui/slots/SlotDefinirEstoque.tsx': 9.5,
    'src/modulos/precificacao/ui/precos/TelaDePrecos.tsx': 1.5,
    'src/modulos/precificacao/ui/precos/AbaDeOrigens.tsx': 10.5,
    'src/modulos/promocoes/ui/promocoes/AbaDePromocoes.tsx': 8,
    'src/modulos/pagamentos/ui/formas/AbaDeFormas.tsx': 4.5,
    'src/modulos/equipe/ui/TelaDeEquipe.tsx': 6,
    'src/modulos/empresa/ui/TelaDaEmpresa.tsx': 4.5,
    'src/modulos/admin/ui/TelaDeAdmin.tsx': 4.5,
  },
  todos: 490,
};

if (!existsSync(MANIFESTO)) throw new Error(`Falta ${MANIFESTO}: rode "npm run build" antes do check:bundle.`);
const manifesto = JSON.parse(readFileSync(MANIFESTO, 'utf8'));

/** O bloco e tudo o que ele importa sem ser sob demanda. */
function fecho(chave, blocos = new Set()) {
  if (blocos.has(chave)) return blocos;
  blocos.add(chave);
  for (const importado of manifesto[chave]?.imports ?? []) fecho(importado, blocos);
  return blocos;
}
const menos = (blocos, ...jaCarregados) => [...blocos].filter((b) => !jaCarregados.some((ja) => ja.has(b)));
const arquivos = (blocos) => blocos.map((b) => `dist/${manifesto[b].file}`);

const entrada = Object.keys(manifesto).find((chave) => manifesto[chave].isEntry);
const abertura = fecho(entrada);
const conta = fecho(DEPOIS_DO_LOGIN);
const secoes = Object.keys(manifesto).filter((chave) => manifesto[chave].isDynamicEntry && chave !== DEPOIS_DO_LOGIN);
for (const secao of secoes) {
  if (!(secao in LIMITES.secoes))
    throw new Error(`Parte carregada sob demanda sem limite em .size-limit.mjs: ${secao}`);
}

const kB = (n) => `${n} kB`;
export default [
  {
    name: 'Abertura (login): entrada, React, Firebase e Auth (DoD-16: até 250 kB)',
    path: arquivos([...abertura]),
    limit: kB(LIMITES.abertura),
  },
  {
    name: 'Depois do login: Firestore, gates, shell e os provedores dos módulos',
    path: arquivos(menos(conta, abertura)),
    limit: kB(LIMITES.depoisDoLogin),
  },
  ...secoes.map((secao) => ({
    name: `Seção: ${secao.split('/').pop()}`,
    path: arquivos(menos(fecho(secao), abertura, conta)),
    limit: kB(LIMITES.secoes[secao]),
  })),
  { name: 'Todos os blocos', path: 'dist/assets/*.js', limit: kB(LIMITES.todos) },
].map((parte) => ({ ...parte, gzip: true }));
