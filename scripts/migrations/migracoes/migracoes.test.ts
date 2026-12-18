// Migrações M001–M014 e M016 sobre a raiz sintética (F6-T04; plano §6.3): cada documento passa no esquema v2, as
// contagens raiz × empresa batem, as vendas são iguais às da raiz e às do checkout@1, e as invariantes do §5.3 valem
// no resultado. Sem rede e sem dado real (R-0017).
import { describe, expect, it } from 'vitest';
import { auditarInvariantes } from '../../audit/lib/invariantes';
import { validarDocumentoV2 } from '../../modelo/validacao';
import { ADMIN, FOTO, GERENTE, raizSintetica, TITULAR } from '../../../tests/suporte/raizSintetica';
import { conferirVendasMigradas } from '../lib/checkoutLegado';
import { criarContexto } from '../lib/contexto';
import { configDaEmpresa } from '../lib/empresas';
import { prepararFotos } from '../lib/fotos';
import { juntarGerados } from '../lib/plano';
import type { Documento } from '../lib/valores';
import { MIGRACOES, migracaoPorId } from './index';

const E = 'Empresas/crodiloja';
const L = `${E}/Lojas/principal`;
const MINIATURA = 'data:image/webp;base64,AAAA';

async function contexto(extras: Parameters<typeof criarContexto>[2] = {}) {
  const raiz = raizSintetica();
  const fotos = await prepararFotos(raiz.colecoes.get('Produtos') ?? [], async () => ({
    miniatura: MINIATURA,
    largura: 1,
    altura: 1,
  }));
  return criarContexto(raiz, configDaEmpresa('crodiloja'), { fotos, ...extras });
}

async function migrarTudo(extras: Parameters<typeof criarContexto>[2] = {}) {
  const ctx = await contexto(extras);
  const resultados = MIGRACOES.map((m) => ({ id: m.id, resultado: m.gerar(ctx) }));
  const gerados = juntarGerados(resultados);
  const estado = new Map([...gerados].map(([c, g]) => [c, g.dados]));
  const doc = (caminho: string) => {
    const d = estado.get(caminho);
    if (!d) throw new Error(`ausente: ${caminho}`);
    return d;
  };
  return { ctx, resultados, gerados, estado, doc };
}

describe('todas as migrações sobre a raiz sintética', () => {
  it('cada documento passa no esquema v2 e as contagens batem', async () => {
    const { resultados, gerados } = await migrarTudo();
    const problemas = [...gerados].flatMap(([c, g]) => validarDocumentoV2(c, g.dados).map((p) => `${c}: ${p}`));
    expect(problemas).toEqual([]);
    const contagens = resultados.flatMap((r) => r.resultado.contagens ?? []);
    expect(contagens.length).toBeGreaterThan(10);
    expect(contagens.filter((c) => c.empresa !== c.raiz)).toEqual([]);
  });

  it('as invariantes do §5.3 valem no resultado, sem erro', async () => {
    const { estado } = await migrarTudo();
    const r = auditarInvariantes(estado, 'crodiloja');
    expect(r.erros).toEqual([]);
    expect(r.conferidos['3. vendas']).toBe(4);
  });

  it('as vendas são iguais, uma a uma, às da raiz e às do checkout@1 (M012)', async () => {
    const { ctx, estado } = await migrarTudo();
    const vendas = new Map(
      [...estado].filter(([c]) => c.startsWith(`${L}/Vendas/`)).map(([c, d]) => [c.split('/').pop()!, d]),
    );
    const r = conferirVendasMigradas(ctx, vendas);
    expect(r).toEqual({ conferidas: 4, diferencas: [] });
  });

  it('é determinística: gerar de novo dá os mesmos documentos', async () => {
    const a = await migrarTudo();
    const b = await migrarTudo();
    expect([...b.estado.keys()]).toEqual([...a.estado.keys()]);
    expect(JSON.stringify([...b.estado.values()])).toBe(JSON.stringify([...a.estado.values()]));
  });
});

describe('cada migração', () => {
  it('M001: sistema, plano, empresa, loja e as configurações', async () => {
    const { doc } = await migrarTudo();
    expect(doc(E)).toMatchObject({ situacao: 'ativa', titularUid: TITULAR, situacaoLojas: { principal: 'ativa' } });
    expect(doc(`${E}/Lojas/principal`)['localizacao']).toEqual({
      pais: 'BR',
      moeda: 'BRL',
      idioma: 'pt-BR',
      fusoHorario: 'America/Sao_Paulo',
    });
    expect(doc(`${L}/Configuracoes/estoque`)['depositoPadraoId']).toBe('dep1');
    expect(doc(`${E}/Configuracoes/alertas`)['validade']).toEqual({ ativo: false, diasAntecedencia: 30 });
    expect(doc('Planos/interno/Versoes/1')['vigenteDesde']).toBeDefined();
  });

  it('M002: titular e gerente como membros, Usuarios das 3 contas e a claim do admin', async () => {
    const ctx = await contexto();
    const r = migracaoPorId('M002').gerar(ctx);
    const caminhos = r.documentos.map((d) => d.caminho);
    expect(caminhos).toEqual(expect.arrayContaining([`${E}/Membros/${TITULAR}`, `${E}/Membros/${GERENTE}`]));
    expect(caminhos).not.toContain(`${E}/Membros/${ADMIN}`);
    expect(caminhos.filter((c) => c.startsWith('Usuarios/'))).toHaveLength(3);
    expect(r.claims).toEqual([{ uid: ADMIN, claims: { outra: 1, plataformaAdmin: true } }]);
  });

  it('M004 e M009: origens com os mesmos ids e a regra com o id da origem', async () => {
    const { doc } = await migrarTudo();
    expect(doc(`${L}/Origens/ev2`)).toMatchObject({ nome: 'Feira de domingo', depositoId: 'dep2' });
    expect(doc(`${L}/RegrasPreco/ev2`)).toMatchObject({ versao: 1 });
    expect(doc(`${L}/RegrasPreco/ev2/Versoes/1`)).toBeDefined();
  });

  it('M006 e M007: variante única, custo à parte, miniatura no produto e a foto inteira à parte', async () => {
    const { doc, estado } = await migrarTudo();
    const p1 = doc(`${E}/Produtos/p1`);
    expect(p1).toMatchObject({
      precoCentavos: 5000,
      colecaoId: 'col1',
      categoriaId: 'cat1',
      temFoto: true,
      miniatura: MINIATURA,
    });
    expect((p1['variantes'] as Documento[]).map((v) => v['id'])).toEqual(['p1']);
    expect(doc(`${E}/Produtos/p2`)).toMatchObject({ ativo: true, precoCentavos: 3050, temFoto: false });
    expect(doc(`${E}/FotosProdutos/p1`)['dataUrl']).toBe(FOTO);
    expect(estado.has(`${E}/FotosProdutos/p2`)).toBe(false);
    const custo = doc(`${E}/ProdutosCustos/p3`)['porVariante'] as Record<string, Documento>;
    expect(custo['p3']?.['custoCentavos']).toBe(833);
  });

  it('M008: inventário pelo saldo de hoje, com o depósito de teste zerado (D-35)', async () => {
    const { doc, estado } = await migrarTudo();
    expect(doc(`${E}/Estoques/dep1`)['porVariante']).toEqual({ p1: 7, p2: 4, p3: 1 });
    expect(doc(`${E}/Estoques/dep2`)['porVariante']).toEqual({ p1: 3 });
    expect(estado.get(`${E}/Estoques/dep3`)?.['porVariante'] ?? {}).toEqual({});
    expect(doc(`${E}/MovimentosEstoque/M008-dep1-p1`)).toMatchObject({ tipo: 'INVENTARIO', delta: 7 });
  });

  it('M008 com contagem física: aplica as vendas e os logs posteriores à contagem', async () => {
    const { instante } = await import('../lib/valores');
    const contagem = {
      contadaEm: instante('2026-11-06T00:00:00Z'),
      itens: [
        { produtoId: 'p1', depositoId: 'dep1', quantidade: 9 },
        { produtoId: 'p2', depositoId: 'dep1', quantidade: 6 },
      ],
    };
    const { doc } = await migrarTudo({ contagem });
    // Depois da contagem: v2 (2 bonés, sem depósito → padrão) e v3 (2 camisetas).
    expect(doc(`${E}/Estoques/dep1`)['porVariante']).toEqual({ p1: 7, p2: 4 });
  });

  it('M010 e M011: promoção com escopo de todas as origens e as formas de pagamento', async () => {
    const { doc } = await migrarTudo();
    expect(doc(`${E}/Promocoes/pr1`)).toMatchObject({
      tipo: 'quantidade',
      ordem: 0,
      escopo: { lojaIds: null, origemIds: null },
    });
    const metodos = doc(`${L}/Configuracoes/formasPagamento`)['metodos'] as Record<string, Documento>;
    expect(metodos['credito']).toMatchObject({
      habilitado: true,
      taxa: { ativo: true, modo: 'percentual', bp: 300 },
    });
  });

  it('M012: venda sem depósito, desconto manual, promoção, cancelada e o custo à parte', async () => {
    const { doc } = await migrarTudo();
    const v2 = doc(`${L}/Vendas/v2`);
    expect(v2).toMatchObject({
      depositoId: 'dep1',
      origemId: 'ev1',
      vendedorUid: GERENTE,
      legado: true,
      totalCentavos: 5600,
    });
    expect((v2['ajustes'] as Documento[]).map((a) => a['tipo'])).toEqual(['MANUAL']);
    expect((doc(`${L}/Vendas/v3`)['ajustes'] as Documento[]).map((a) => a['chave'])).toEqual(['promocao:pr1']);
    const v4 = doc(`${L}/Vendas/v4`);
    expect(v4).toMatchObject({ status: 'cancelada', estoqueAplicado: [] });
    expect(doc(`${L}/VendasCustos/v1`)['custoCentavos']).toBe(400);
  });

  it('M013: os logs viram auditoria legado, sem versão', async () => {
    const { doc } = await migrarTudo();
    expect(doc(`${E}/Auditoria/Produto-p1-legado-1`)).toMatchObject({ versao: null, entidade: 'Produto' });
  });

  it('M014: origem, depósito, regra e vendas de teste ficam excluídos, na versão 2', async () => {
    const { doc } = await migrarTudo();
    for (const c of [`${L}/Origens/ev3`, `${E}/Depositos/dep3`, `${L}/RegrasPreco/ev3`, `${L}/Vendas/v4`])
      expect({ c, ...doc(c) }).toMatchObject({ c, excluido: true, versao: 2 });
    expect(doc(`${L}/RegrasPreco/ev3/Versoes/2`)).toBeDefined();
    expect(doc(`${L}/Origens/ev1`)).toMatchObject({ excluido: false, versao: 1 });
  });

  it('M016: Uso e Resumos dos dados migrados, sem as vendas de teste', async () => {
    const { doc } = await migrarTudo();
    expect(doc(`${E}/Uso/atual`)).toMatchObject({ lojas: 1, produtos: 3, depositos: 2, membros: 2, fotos: 1 });
    expect(doc(`${E}/Uso/2026-11`)['vendas']).toBe(3);
    expect(doc(`${L}/Resumos/2026-11-05`)).toMatchObject({ vendas: 1, totalCentavos: 5000 });
  });

  it('M015: registra arquivamento somente leitura da raiz sem excluir nenhum documento', async () => {
    const ctx = await contexto();
    const r = migracaoPorId('M015').gerar(ctx);
    expect(r.documentos).toHaveLength(1);
    const auditoria = r.documentos[0]!;
    expect(auditoria.caminho).toBe(`${E}/Auditoria/Migracao-M015-1`);
    expect(validarDocumentoV2(auditoria.caminho, auditoria.dados)).toEqual([]);
    expect(auditoria.dados).toMatchObject({
      entidade: 'Migracao',
      entidadeId: 'M015',
      acao: 'ARQUIVO_RAIZ',
      origem: 'migracao',
    });
    expect(r.avisos[0]).toContain('arquivo somente leitura');
  });
});
