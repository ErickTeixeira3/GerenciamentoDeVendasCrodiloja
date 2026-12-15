// Reversão da virada no emulador, com a semente anonimizada (F6-T08; plano §6.1): `npm run test:migracoes`.
//
// Carrega a semente, aplica as migrações, simula o uso do modelo novo depois da virada (uma venda nova, uma venda
// antiga cancelada e um ajuste de estoque, gravados direto no emulador) e reverte: a venda nova e o cancelamento
// voltam para a raiz no formato v1, o estoque dos produtos da raiz muda pelas diferenças, uma segunda reversão é
// recusada e o desfazer devolve a raiz ao estado de antes. Sem a semente, é pulado; fora do `verify` e do CI.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { abrirDestinoNoEmulador } from '../../scripts/ops/lib/destinos.mjs';
import { caminhoNaUrl } from '../../scripts/ops/lib/documentos.mjs';
import { codificarCampos, decodificarCampos, instante, type Documento } from '../../scripts/migrations/lib/valores';

const SEMENTE =
  process.env.CRODILOJA_SEMENTE_MIGRACOES ?? path.join(os.homedir(), 'crodiloja-dados', 'seed', 'r4-20261214');
const RAIZ = path.resolve(import.meta.dirname, '..', '..');
const temSemente = fs.existsSync(path.join(SEMENTE, 'manifesto.json'));
const E = 'Empresas/crodiloja';
const L = `${E}/Lojas/principal`;
const TITULAR = 'Lul5uQB8UNNxoDjoSF8DfjFKvUE3';

function rodar(...argumentos: string[]) {
  const r = spawnSync(process.execPath, argumentos, {
    cwd: RAIZ,
    encoding: 'utf8',
    env: process.env,
    timeout: 600_000,
  });
  return { status: r.status, saida: `${r.stdout}${r.stderr}` };
}
const exigirSucesso = (r: { status: number | null; saida: string }) => {
  if (r.status !== 0) throw new Error(`Saiu com ${r.status}:\n${r.saida}`);
  return r.saida;
};
const reverter = (...a: string[]) =>
  rodar('scripts/modelo/executar.mjs', 'scripts/migrations/reverter-corte.ts', '--empresa', 'crodiloja', ...a);
const codigoDe = (saida: string) => /Código de confirmação: ([0-9A-F]{8})/.exec(saida)?.[1] ?? '';

type Destino = Awaited<ReturnType<typeof abrirDestinoNoEmulador>>;
async function ler(d: Destino, caminho: string): Promise<{ dados: Documento; updateTime: string } | null> {
  const r = await d.ler('GET', `${d.raiz}/documents/${caminhoNaUrl(caminho)}`);
  if (r.status === 404) return null;
  if (r.status !== 200) throw new Error(`GET ${caminho}: HTTP ${r.status}`);
  return { dados: decodificarCampos(r.json.fields), updateTime: r.json.updateTime };
}
async function listar(d: Destino, colecao: string): Promise<{ id: string; dados: Documento }[]> {
  const r = await d.ler('GET', `${d.raiz}/documents/${caminhoNaUrl(colecao)}?pageSize=1000`);
  return ((r.json?.documents ?? []) as { name: string; fields: never }[]).map((x) => ({
    id: x.name.slice(x.name.lastIndexOf('/') + 1),
    dados: decodificarCampos(x.fields),
  }));
}
async function gravar(d: Destino, caminho: string, dados: Documento, updateTime?: string) {
  const name = `projects/${d.projeto}/databases/(default)/documents/${caminho}`;
  const r = await d.gravar(
    [
      {
        update: { name, fields: codificarCampos(dados) },
        currentDocument: updateTime ? { updateTime } : { exists: false },
      },
    ],
    new Set([name]),
  );
  if (r.status !== 200) throw new Error(`gravar ${caminho}: HTTP ${r.status} ${JSON.stringify(r.json)}`);
}

describe.skipIf(!temSemente)('reversão da virada com a semente, no emulador', () => {
  let destino: Destino;
  const ids = { nova: 'ReversaoNova00000001', cancelada: '', produto: '', deposito: '' };
  const antes = { estoque: 0, vendida: 0, vendaCancelada: {} as Documento };
  let pasta = '';

  it('carrega a semente e aplica as migrações', async () => {
    exigirSucesso(rodar('scripts/seed/carregar.mjs', '--semente', SEMENTE));
    exigirSucesso(
      rodar('scripts/modelo/executar.mjs', 'scripts/migrations/migrar.ts', '--empresa', 'crodiloja', '--apply'),
    );
    destino = await abrirDestinoNoEmulador();
    expect(exigirSucesso(reverter())).toContain('Total: 0 documento(s) a gravar na raiz');
  });

  it('o modelo novo registra uma venda, cancela uma antiga e ajusta o estoque', async () => {
    const raiz = new Map((await listar(destino, 'Vendas')).map((v) => [v.id, v.dados]));
    const vendas = (await listar(destino, `${L}/Vendas`)).filter(
      (v) =>
        v.dados['status'] === 'ativa' && raiz.get(v.id)?.['depositoId'] && (v.dados['estoqueAplicado'] as []).length,
    );
    const [modelo, cancelar] = vendas as [{ id: string; dados: Documento }, { id: string; dados: Documento }];
    ids.cancelada = cancelar.id;
    antes.vendaCancelada = raiz.get(cancelar.id) as Documento;
    const agora = instante(new Date());
    await gravar(destino, `${L}/Vendas/${ids.nova}`, {
      ...modelo.dados,
      legado: false,
      versao: 1,
      appVersao: '2.0.0-teste',
      criadoPorUid: TITULAR,
      atualizadoPorUid: TITULAR,
      criadoEm: agora,
      atualizadoEm: agora,
      registradaEm: agora,
      codigo: 'NOVA01',
    });
    const atual = await ler(destino, `${L}/Vendas/${cancelar.id}`);
    await gravar(
      destino,
      `${L}/Vendas/${cancelar.id}`,
      {
        ...cancelar.dados,
        versao: 2,
        status: 'cancelada',
        estoqueAplicado: [],
        cancelamento: { em: agora, porUid: TITULAR, motivo: 'teste da reversão' },
        atualizadoEm: agora,
        atualizadoPorUid: TITULAR,
      },
      atual?.updateTime,
    );
    const aplicado = (modelo.dados['estoqueAplicado'] as Documento[])[0] as Documento;
    ids.produto = String(aplicado['varianteId']);
    ids.deposito = String(aplicado['depositoId']);
    await gravar(destino, `${E}/MovimentosEstoque/ReversaoMov0000000001`, {
      uid: TITULAR,
      em: agora,
      schemaVersao: 2,
      produtoId: ids.produto,
      varianteId: ids.produto,
      depositoId: ids.deposito,
      loteId: null,
      lojaId: 'principal',
      delta: 5,
      tipo: 'AJUSTE',
      motivo: 'teste da reversão',
      refId: null,
      registradoEm: agora,
    });
    const produto = (await ler(destino, `Produtos/${ids.produto}`))?.dados as Documento;
    antes.estoque = Number(produto['estoque']);
    antes.vendida = Number(aplicado['quantidade']);
    expect(antes.vendida).toBeGreaterThan(0);
    expect((await ler(destino, `${E}/MovimentosEstoque/ReversaoMov0000000001`))?.dados['delta']).toBe(5);
  });

  it('simula e aplica a reversão: as vendas voltam no formato v1 e o estoque muda pelas diferenças', async () => {
    const simulado = exigirSucesso(reverter());
    console.log(simulado);
    expect(simulado).toContain('- vendas novas (do modelo novo): 1');
    expect(simulado).toContain('- vendas antigas editadas ou canceladas no modelo novo: 1');
    expect(simulado).toContain('- movimentos de estoque do modelo novo: 1');
    expect(simulado).toContain('Simulação: nada foi gravado.');
    const r = exigirSucesso(reverter('--apply'));
    console.log(r);
    expect(r).toContain('Verificação: ok.');
    expect(r).toMatch(/Registro: Migracoes\/crodiloja-\d{8}T\d{6}Z-REVERSAO, situação "verificada"/);
    pasta = /Arquivo de desfazer: (.+)[\\/]desfazer\.json/.exec(r)?.[1] ?? '';

    const nova = (await ler(destino, `Vendas/${ids.nova}`))?.dados as Documento;
    expect(nova).toMatchObject({ excluido: false, criadoPorUid: TITULAR, appVersao: '2.0.0-teste' });
    expect(typeof nova['valorTotal']).toBe('number');
    const cancelada = (await ler(destino, `Vendas/${ids.cancelada}`))?.dados as Documento;
    expect(cancelada).toMatchObject({
      cancelada: true,
      excluido: true,
      excluidoPorUid: TITULAR,
      motivoCancelamento: 'teste da reversão',
    });
    expect(cancelada['valorTotal']).toEqual(antes.vendaCancelada['valorTotal']);
    const produto = (await ler(destino, `Produtos/${ids.produto}`))?.dados as Documento;
    // No total: +5 do ajuste, menos a venda nova, mais o que a venda cancelada tinha do mesmo produto.
    const devolvida = ((antes.vendaCancelada['itens'] as Documento[]) ?? [])
      .filter((i) => i['produtoId'] === ids.produto)
      .reduce((t, i) => t + (Number(i['quantidade']) || 0), 0);
    expect(Number(produto['estoque'])).toBe(antes.estoque + 5 - antes.vendida + devolvida);
    expect((produto['historicoLogs'] as Documento[]).at(-1)?.['acao']).toBe('REVERSAO_V2');
  });

  it('uma segunda reversão da mesma virada é recusada', () => {
    const r = reverter();
    expect(r.status).toBe(1);
    expect(r.saida).toContain('Esta virada já foi revertida');
  });

  it('o desfazer devolve a raiz ao estado de antes', async () => {
    const simulado = exigirSucesso(reverter('--desfazer', pasta));
    expect(simulado).toMatch(/apagar 1 \| restaurar \d+ \| mudaram depois da migração, ficam 0/);
    exigirSucesso(reverter('--desfazer', pasta, '--confirmar', codigoDe(simulado)));
    expect(await ler(destino, `Vendas/${ids.nova}`)).toBeNull();
    expect((await ler(destino, `Vendas/${ids.cancelada}`))?.dados).toEqual(antes.vendaCancelada);
    const produto = (await ler(destino, `Produtos/${ids.produto}`))?.dados as Documento;
    expect(Number(produto['estoque'])).toBe(antes.estoque);
    // Desfeita, a reversão pode rodar de novo.
    expect(exigirSucesso(reverter())).toContain('- vendas novas (do modelo novo): 1');
  });
});
