// Contrato dos esquemas v2 do catálogo (F6-T01.b): aceitam o documento neutro; recusam campo a mais, tipo errado e
// `schemaVersao` desconhecida.
import { describe, expect, it } from 'vitest';

import { conferirContratoDoEsquema, INSTANTE_NEUTRO, METADADOS_NEUTROS } from '../../../../tests/suporte/esquemas';
import {
  ESQUEMA_DA_CATEGORIA,
  ESQUEMA_DA_COLECAO,
  ESQUEMA_DA_FOTO,
  ESQUEMA_DA_VERSAO_DO_PRODUTO,
  ESQUEMA_DO_PRODUTO,
  ESQUEMA_DOS_CUSTOS,
} from './esquemas';

const VARIANTE_NEUTRA = {
  id: 'p1',
  atributos: {},
  sku: null,
  codigoBarras: null,
  precoCentavos: null,
  unidade: 'un',
  casasDecimais: 0,
  controlaLote: false,
  ativo: true,
};

const PRODUTO = {
  ...METADADOS_NEUTROS,
  nome: 'Camiseta',
  nomeBusca: 'camiseta',
  tipo: 'simples',
  controlaEstoque: true,
  precoCentavos: 4990,
  categoriaId: 'c1',
  colecaoId: null,
  disponivelEm: null,
  canais: ['pdv'],
  opcoes: [],
  variantes: [VARIANTE_NEUTRA],
  componentes: [],
  ativo: true,
  miniatura: null,
  temFoto: false,
};

describe('esquemas v2 do catálogo (contrato)', () => {
  it('Categorias e Colecoes', () => {
    for (const esquema of [ESQUEMA_DA_CATEGORIA, ESQUEMA_DA_COLECAO])
      conferirContratoDoEsquema(esquema, { ...METADADOS_NEUTROS, nome: 'Blusas', nomeBusca: 'blusas' }, { nome: '' });
  });

  it('Produtos e as versões deles; variante única obrigatória (D-51)', () => {
    conferirContratoDoEsquema(ESQUEMA_DO_PRODUTO, PRODUTO, {
      precoCentavos: 49.9,
      variantes: [],
      disponivelEm: 'todas',
      tipo: '',
      componentes: [{ produtoId: 'p2', varianteId: 'p2', quantidade: 0 }],
    });
    conferirContratoDoEsquema(
      ESQUEMA_DA_VERSAO_DO_PRODUTO,
      { ...PRODUTO, vigenteDesde: INSTANTE_NEUTRO },
      { vigenteDesde: null },
    );
    expect(
      ESQUEMA_DO_PRODUTO.safeParse({ ...PRODUTO, variantes: [{ ...VARIANTE_NEUTRA, casasDecimais: 4 }] }).success,
    ).toBe(false);
    expect(ESQUEMA_DO_PRODUTO.safeParse({ ...PRODUTO, variantes: [{ ...VARIANTE_NEUTRA, custo: 1 }] }).success).toBe(
      false,
    );
  });

  it('ProdutosCustos e FotosProdutos', () => {
    conferirContratoDoEsquema(
      ESQUEMA_DOS_CUSTOS,
      {
        ...METADADOS_NEUTROS,
        porVariante: { p1: { custoCentavos: 2000, historico: [{ desde: INSTANTE_NEUTRO, custoCentavos: 2000 }] } },
      },
      { porVariante: { p1: { custoCentavos: -1, historico: [] } } },
    );
    conferirContratoDoEsquema(
      ESQUEMA_DA_FOTO,
      { ...METADADOS_NEUTROS, dataUrl: 'data:image/webp;base64,AAAA', bytes: 3, largura: 600, altura: 600 },
      { bytes: 400 * 1024, largura: 0 },
    );
  });
});
