// E-28 · importar planilhas (F14-T06, AF-32; DoD-26; plano §2.6; AGENTS.md, regra 14). Um importador de produtos,
// registrado só no teste, entra pela porta `ImportadorDePlanilha` do módulo empresa e valida cada linha com o mesmo
// esquema que confere o produto gravado (`ESQUEMA_DO_PRODUTO`), devolvendo o erro de cada linha. Nada aqui é ligado
// no app: a importação de verdade é construída quando for pedida.
import { describe, expect, it } from 'vitest';
import * as z from 'zod/mini';

import { ESQUEMA_DO_PRODUTO } from '@modulos/catalogo/infra/esquemas';
import type { ImportadorDePlanilha } from '@modulos/empresa/publico/aplicacao';
import { interpretarValorPtBr } from '@plataforma/dominio/dinheiro';
import { criarRegistro } from '@plataforma/registros/registro';

/** Os campos que a planilha traz, conferidos pelo esquema do produto gravado. */
const CAMPOS_DA_PLANILHA = z.pick(ESQUEMA_DO_PRODUTO, { nome: true, precoCentavos: true });

const IMPORTADOR_DE_PRODUTOS: ImportadorDePlanilha = {
  tipo: 'produtos',
  validar: (linhas) =>
    linhas.flatMap((linha, i) => {
      // A linha 1 da planilha é o cabeçalho.
      const numero = i + 2;
      const lida = z.safeParse(CAMPOS_DA_PLANILHA, {
        nome: (linha['nome'] ?? '').trim(),
        precoCentavos: interpretarValorPtBr(linha['preco'] ?? '') ?? Number.NaN,
      });
      return lida.success ? [] : lida.error.issues.map((problema) => `linha ${numero}: ${problema.path.join('.')}`);
    }),
};

describe('E-28 · importar planilhas', () => {
  it('um importador de teste entra por um registro e devolve o erro de cada linha', () => {
    const importadores = criarRegistro<ImportadorDePlanilha>('empresa.importadores')
      .registrar(IMPORTADOR_DE_PRODUTOS.tipo, IMPORTADOR_DE_PRODUTOS)
      .congelar();

    const importador = importadores.exigir('produtos');
    expect(importador.validar([{ nome: 'Brinco', preco: '12,50' }])).toEqual([]);
    expect(
      importador.validar([
        { nome: 'Brinco', preco: 'R$ 12,50' },
        { nome: '  ', preco: 'doze' },
        { nome: 'Colar', preco: '-3' },
        { nome: 'Anel', preco: '1.234,00' },
      ]),
    ).toEqual(['linha 3: nome', 'linha 3: precoCentavos', 'linha 4: precoCentavos']);
  });
});
