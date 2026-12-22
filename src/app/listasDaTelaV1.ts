// As listas no formato das telas de hoje, calculadas das coleções da sessão (F13-T01; D-84, D-97). Cada módulo dono
// converte as próprias entidades (`listasDaTelaV1.ts` de cada `ui/`); o `app/` junta o que vem de dois módulos (o
// estoque nos produtos, o nome da origem nas regras). Da F13-T02 à F13-T06, cada tela passa a ler a coleção tipada e a
// sua lista daqui sai; a F13-T07 confere que não sobrou nenhuma.
import { classificacoesParaTelaV1, produtosParaTelaV1 } from '@modulos/catalogo/publico/ui';
import { depositosParaTelaV1 } from '@modulos/estoque/publico/ui';
import { origensParaTelaV1 } from '@modulos/origens/publico/ui';
import { formasParaTelaV1, type ConfigDeTelaV1 } from '@modulos/pagamentos/publico/ui';
import { regrasParaTelaV1 } from '@modulos/precificacao/publico/ui';
import { promocoesParaTelaV1 } from '@modulos/promocoes/publico/ui';
import { criarVistaDeColecoes, type ListaDeTelaV1, type StoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { ColecoesDaSessao } from './colecoesDaSessao';

// Um `type` (não `interface`), para servir de `Record` às contagens das abas.
export type ListasDaTelaV1 = {
  readonly categorias: StoreDeColecao<ListaDeTelaV1>;
  readonly colecoes: StoreDeColecao<ListaDeTelaV1>;
  readonly produtos: StoreDeColecao<ListaDeTelaV1>;
  readonly origens: StoreDeColecao<ListaDeTelaV1>;
  readonly depositos: StoreDeColecao<ListaDeTelaV1>;
  readonly regras: StoreDeColecao<ListaDeTelaV1>;
  readonly promocoes: StoreDeColecao<ListaDeTelaV1>;
  /** A configuração das formas: `{}` até chegar, como o `useState({})` de antes. */
  readonly formas: StoreDeColecao<ConfigDeTelaV1>;
};

const vazia: ListaDeTelaV1 = [];

export function criarListasDaTelaV1(c: ColecoesDaSessao): ListasDaTelaV1 {
  return {
    categorias: criarVistaDeColecoes({ categorias: c.categorias }, vazia, (v) =>
      classificacoesParaTelaV1(v.categorias),
    ),
    colecoes: criarVistaDeColecoes({ colecoes: c.colecoes }, vazia, (v) => classificacoesParaTelaV1(v.colecoes)),
    produtos: criarVistaDeColecoes({ produtos: c.produtos, saldos: c.saldos }, vazia, (v) =>
      produtosParaTelaV1(v.produtos, v.saldos),
    ),
    origens: criarVistaDeColecoes({ origens: c.origens }, vazia, (v) => origensParaTelaV1(v.origens)),
    depositos: criarVistaDeColecoes({ depositos: c.depositos }, vazia, (v) => depositosParaTelaV1(v.depositos)),
    regras: criarVistaDeColecoes({ regras: c.regras, origens: c.origens }, vazia, (v) =>
      regrasParaTelaV1(v.regras, v.origens),
    ),
    promocoes: criarVistaDeColecoes({ promocoes: c.promocoes }, vazia, (v) => promocoesParaTelaV1(v.promocoes)),
    formas: criarVistaDeColecoes({ formas: c.formas }, {} as ConfigDeTelaV1, (v) => formasParaTelaV1(v.formas)),
  };
}
