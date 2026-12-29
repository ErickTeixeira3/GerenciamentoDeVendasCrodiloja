// Exclusão lógica e restauração atômica de produto + foto em FotosProdutos e Uso/atual (decisão 2b, R-0140).
import { describe, expect, it } from 'vitest';

import {
  COLECAO_DE_CATEGORIAS,
  COLECAO_DE_COLECOES,
  COLECAO_DE_CUSTOS,
  COLECAO_DE_FOTOS,
  COLECAO_DE_PRODUTOS,
  FOTOS_DOS_PRODUTOS,
  PRODUTOS,
} from '@modulos/catalogo/colecoes';
import { ESQUEMAS_DO_CATALOGO } from '@modulos/catalogo/modulo.esquemas';
import { criarRepositoriosDoCatalogoV2 } from '@modulos/catalogo/infra/repositoriosV2';
import {
  COLECAO_DE_DEPOSITOS,
  COLECAO_DE_ESTOQUES,
  COLECAO_DE_MOVIMENTOS,
  DOCUMENTO_DO_ESTOQUE,
} from '@modulos/estoque/colecoes';
import { criarRepositoriosDoEstoqueV2 } from '@modulos/estoque/infra/repositoriosV2';
import { centavos } from '@plataforma/dominio/dinheiro';
import { erroApp } from '@plataforma/dominio/erros';
import { ESQUEMAS_DA_PLATAFORMA } from '@plataforma/modulo.esquemas';
import { criarContextoV2EmMemoria, DA_EMPRESA, errosDosEsquemas } from '../suporte/contextoV2';

const WEBP_1X1 = 'data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=';

const ok = <T>(r: { ok: true; valor: T } | { ok: false; erro: { codigo: string } }): T => {
  if (!r.ok) throw new Error(r.erro.codigo);
  return r.valor;
};

async function preparar(plano: Readonly<Record<string, number | null>>) {
  const tudo = criarContextoV2EmMemoria(
    [
      COLECAO_DE_CATEGORIAS,
      COLECAO_DE_COLECOES,
      COLECAO_DE_PRODUTOS,
      COLECAO_DE_CUSTOS,
      COLECAO_DE_FOTOS,
      COLECAO_DE_DEPOSITOS,
      COLECAO_DE_ESTOQUES,
      COLECAO_DE_MOVIMENTOS,
      DOCUMENTO_DO_ESTOQUE,
    ],
    { plano },
  );
  const estoque = criarRepositoriosDoEstoqueV2(tudo.ctx);
  ok(await estoque.depositos.criar({ nome: 'Loja', descricao: '', padrao: true }));
  return { ...tudo, estoque, catalogo: criarRepositoriosDoCatalogoV2(tudo.ctx, { estoque: estoque.paraOCatalogo }) };
}

const formulario = {
  nome: 'Camiseta Ação',
  precoCentavos: centavos(1250),
  custoCentavos: centavos(400),
  categoriaId: 'c1',
  colecaoId: 'col1',
  ativo: true,
  fotoUrl: WEBP_1X1,
};

const versoes = { v: { esquema: ESQUEMAS_DO_CATALOGO[PRODUTOS]!.esquemaDaVersao! } };
const conferirEsquemas = (banco: { caminhos(): string[]; ler(c: string): unknown }) =>
  expect(
    errosDosEsquemas(banco, [
      [/\/Produtos\/[^/]+\/Versoes\//, versoes, 'v'],
      [`${DA_EMPRESA}/Produtos/`, ESQUEMAS_DO_CATALOGO, PRODUTOS],
      [`${DA_EMPRESA}/FotosProdutos/`, ESQUEMAS_DO_CATALOGO, FOTOS_DOS_PRODUTOS],
      [`${DA_EMPRESA}/Auditoria/`, ESQUEMAS_DA_PLATAFORMA, 'empresa/Auditoria'],
      [`${DA_EMPRESA}/Uso/atual`, ESQUEMAS_DA_PLATAFORMA, 'empresa/Uso/atual'],
    ]),
  ).toEqual([]);

describe('catalogo v2: fotos na exclusão lógica e restauração (decisão 2b)', () => {
  it('excluir produto com foto faz exclusão lógica da foto e devolve fotos e produtos atomicamente', async () => {
    const { banco, catalogo } = await preparar({ produtos: 1, fotos: 1 });
    const p = ok(await catalogo.produtos.criar(formulario));
    expect(banco.ler(`${DA_EMPRESA}/FotosProdutos/${p.id}`)).toMatchObject({ excluido: false, versao: 1 });
    expect(banco.ler(`${DA_EMPRESA}/Uso/atual`)).toMatchObject({
      produtos: 1,
      fotos: 1,
      ultimaOperacao: `FotoProduto-${p.id}-1`,
    });

    ok(await catalogo.produtos.excluir(p.id));
    ok(await catalogo.produtos.excluir(p.id));
    expect(banco.ler(`${DA_EMPRESA}/Produtos/${p.id}`)).toMatchObject({ excluido: true, versao: 2 });
    expect(banco.ler(`${DA_EMPRESA}/FotosProdutos/${p.id}`)).toMatchObject({ excluido: true, versao: 2 });
    expect(banco.ler(`${DA_EMPRESA}/Uso/atual`)).toMatchObject({
      produtos: 0,
      fotos: 0,
      ultimaOperacao: `FotoProduto-${p.id}-2`,
    });

    const outro = ok(await catalogo.produtos.criar(formulario));
    expect(banco.ler(`${DA_EMPRESA}/Uso/atual`)).toMatchObject({ produtos: 1, fotos: 1 });
    expect(await catalogo.produtos.restaurar(p.id)).toMatchObject({ ok: false, erro: { codigo: 'limite.excedido' } });

    ok(await catalogo.produtos.excluir(outro.id));
    expect(banco.ler(`${DA_EMPRESA}/Uso/atual`)).toMatchObject({ produtos: 0, fotos: 0 });
    ok(await catalogo.produtos.restaurar(p.id));
    ok(await catalogo.produtos.restaurar(p.id));
    expect(banco.ler(`${DA_EMPRESA}/Produtos/${p.id}`)).toMatchObject({ excluido: false, versao: 3 });
    expect(banco.ler(`${DA_EMPRESA}/FotosProdutos/${p.id}`)).toMatchObject({ excluido: false, versao: 3 });
    expect(banco.ler(`${DA_EMPRESA}/Uso/atual`)).toMatchObject({
      produtos: 1,
      fotos: 1,
      ultimaOperacao: `FotoProduto-${p.id}-3`,
    });
    conferirEsquemas(banco);
  });

  it('excluir produto marcado com temFoto cuja foto já sumiu abate só produtos', async () => {
    const { banco, catalogo } = await preparar({ produtos: 2, fotos: 2 });
    const p = ok(await catalogo.produtos.criar(formulario));
    ok(await catalogo.produtos.atualizar(p.id, { ...formulario, fotoUrl: '' }));
    const semFoto = ok(await catalogo.produtos.criar({ ...formulario, fotoUrl: '' }));
    ok(await catalogo.produtos.excluir(p.id));
    ok(await catalogo.produtos.excluir(semFoto.id));
    expect(banco.ler(`${DA_EMPRESA}/Uso/atual`)).toMatchObject({ produtos: 0, fotos: 0 });
    ok(await catalogo.produtos.restaurar(p.id));
    expect(banco.ler(`${DA_EMPRESA}/Uso/atual`)).toMatchObject({ produtos: 1, fotos: 0 });
    conferirEsquemas(banco);
  });

  it('a foto que não pôde ser lida rejeita com o motivo, e não vira "sem foto" (F14-T05, AF-51)', async () => {
    const { ctx, estoque } = await preparar({});
    const semRede = erroApp('rede.indisponivel');
    const semLer = criarRepositoriosDoCatalogoV2(
      {
        ...ctx,
        leitor: {
          ...ctx.leitor,
          ouvirDocumento: (_alvo, _aoMudar, aoFalhar) => {
            aoFalhar(semRede);
            return () => undefined;
          },
        },
      },
      { estoque: estoque.paraOCatalogo },
    );
    await expect(semLer.produtos.lerFoto('p1')).rejects.toBe(semRede);
  });
});
