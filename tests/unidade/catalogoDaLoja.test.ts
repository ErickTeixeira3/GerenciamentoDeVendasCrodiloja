// O catálogo da loja respeita o `disponivelEm` (F14-T06; AF-32, D-101; Q-29): a sessão recebe só os produtos à venda na
// loja dela (`null` = todas as lojas), e a tela de produtos, o PDV e o estoque os leem dela. A edição de um produto
// mantém as lojas gravadas (F13-T04).
import { describe, expect, it } from 'vitest';

import {
  COLECAO_DE_CATEGORIAS,
  COLECAO_DE_COLECOES,
  COLECAO_DE_CUSTOS,
  COLECAO_DE_FOTOS,
  COLECAO_DE_PRODUTOS,
} from '@modulos/catalogo/colecoes';
import { criarRepositoriosDoCatalogoV2 } from '@modulos/catalogo/infra/repositoriosV2';
import {
  COLECAO_DE_DEPOSITOS,
  COLECAO_DE_ESTOQUES,
  COLECAO_DE_MOVIMENTOS,
  DOCUMENTO_DO_ESTOQUE,
} from '@modulos/estoque/colecoes';
import { criarRepositoriosDoEstoqueV2 } from '@modulos/estoque/infra/repositoriosV2';
import { centavos } from '@plataforma/dominio/dinheiro';
import { criarContextoV2EmMemoria, DA_EMPRESA, LOJA_V2, primeiraLista, valoresDe } from '../suporte/contextoV2';

const formulario = (nome: string) => ({
  nome,
  precoCentavos: centavos(1000),
  custoCentavos: centavos(400),
  categoriaId: '',
  colecaoId: '',
  ativo: true,
  fotoUrl: '',
  estoqueInicial: 0,
});

describe('catálogo da loja: disponivelEm (F14-T06)', () => {
  it('a sessão recebe só os produtos disponíveis na loja dela; null = todas as lojas', async () => {
    const { ctx, banco } = criarContextoV2EmMemoria([
      COLECAO_DE_CATEGORIAS,
      COLECAO_DE_COLECOES,
      COLECAO_DE_PRODUTOS,
      COLECAO_DE_CUSTOS,
      COLECAO_DE_FOTOS,
      COLECAO_DE_DEPOSITOS,
      COLECAO_DE_ESTOQUES,
      COLECAO_DE_MOVIMENTOS,
      DOCUMENTO_DO_ESTOQUE,
    ]);
    const estoque = criarRepositoriosDoEstoqueV2(ctx);
    const catalogo = criarRepositoriosDoCatalogoV2(ctx, { estoque: estoque.paraOCatalogo });
    const ids: Record<string, string> = {};
    for (const nome of ['Todas', 'Esta e outra', 'Só outra', 'Nenhuma']) {
      const r = await catalogo.produtos.criar(formulario(nome));
      if (!r.ok) throw new Error(r.erro.codigo);
      ids[nome] = r.valor.id;
    }
    const lojas = (nome: string, disponivelEm: readonly string[] | null) => {
      const doc = `${DA_EMPRESA}/Produtos/${ids[nome]}`;
      banco.semear(doc, { ...banco.ler(doc), disponivelEm });
    };
    lojas('Esta e outra', [LOJA_V2, 'loja2']);
    lojas('Só outra', ['loja2']);
    lojas('Nenhuma', []);

    const naLoja = await primeiraLista(valoresDe(catalogo.produtos.ouvir));
    expect(naLoja.map((p) => p.nome).sort()).toEqual(['Esta e outra', 'Todas']);

    // O produto de outra loja continua gravado na empresa (o catálogo é da empresa, D-58): só a loja não o mostra.
    expect(banco.ler(`${DA_EMPRESA}/Produtos/${ids['Só outra']}`)).toMatchObject({ disponivelEm: ['loja2'] });
  });
});
