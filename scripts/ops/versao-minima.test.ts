// `ops:versao-minima` (F15-T05.f; AF-73; D-86): as travas, com a rede bloqueada (R-0017) e só backups sintéticos. O
// destino é falso e passa cada lote pela trava da restauração, como o de verdade.
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { criarBackupSintetico } from '../../tests/suporte/backupSintetico';
import { apagarPastaTemporaria, pastaTemporaria } from '../../tests/suporte/pastaTemporaria';
import { exigirEscritaDeRestauracao, raizDaApi } from './lib/escrita.mjs';
import { versaoMinima, type DestinoDaVersaoMinima } from './versao-minima';

const PROJETOS = { emulator: 'demo-teste', hml: 'crodiloja-hml', prod: 'crodiloja-599eb' };
const LIDO_EM = '2026-12-22T17:40:02.492802Z';
const AGORA = new Date('2026-12-31T12:00:00.000Z');
const campos = () => ({
  versaoMinimaApp: { stringValue: '2.0.2' },
  versao: { integerValue: '3' },
  schemaVersao: { integerValue: '2' },
  manutencao: { mapValue: { fields: { ativa: { booleanValue: false }, mensagem: { stringValue: '' } } } },
  atualizadoEm: { timestampValue: LIDO_EM },
});

let temporaria = '';
const backups: Record<'recente' | 'velho', string> = { recente: '', velho: '' };
beforeAll(() => {
  temporaria = pastaTemporaria();
  const minutosAtras = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
  const criar = (nome: string, fim: string) =>
    criarBackupSintetico(path.join(temporaria, nome), { projeto: PROJETOS.prod, fim, colecoes: {} });
  backups.recente = criar('recente', minutosAtras(1));
  backups.velho = criar('velho', minutosAtras(61));
});
afterAll(() => apagarPastaTemporaria(temporaria));
beforeEach(() => {
  vi.stubGlobal('fetch', async () => {
    throw new Error('REDE BLOQUEADA NO TESTE');
  });
});

function preparar(statusDaGravacao = 200) {
  const linhas: string[] = [];
  const lotes: unknown[][] = [];
  const abrirDestino = vi.fn<(ambiente: keyof typeof PROJETOS) => Promise<DestinoDaVersaoMinima>>(async (ambiente) => {
    const projeto = PROJETOS[ambiente];
    const raiz = raizDaApi(projeto);
    return {
      tipo: ambiente,
      projeto,
      raiz,
      descricao: `destino falso ${projeto}`,
      ler: async (metodo, url) => {
        expect([metodo, url]).toEqual(['GET', `${raiz}/documents/Sistema/app`]);
        return { status: 200, json: { fields: campos(), updateTime: LIDO_EM } };
      },
      gravar: async (writes, permitidos) => {
        const url = `${raiz}/documents:commit`;
        exigirEscritaDeRestauracao({ metodo: 'POST', url, corpo: { writes }, projeto, raiz, permitidos });
        lotes.push(writes);
        return { status: statusDaGravacao, json: {} };
      },
    };
  });
  const rodar = (...argumentos: string[]) =>
    versaoMinima(argumentos, {
      abrirDestino,
      versaoDoRepositorio: '2.1.0',
      log: (l) => linhas.push(l),
      agora: () => AGORA,
    });
  const codigo = () => /Código de confirmação: (\w{8})/.exec(linhas.join('\n'))?.[1] ?? '';
  return { rodar, linhas, lotes, codigo, abrirDestino };
}

describe('ops:versao-minima', () => {
  it('sem --para, só mostra a de agora; com a mesma, não há o que gravar', async () => {
    const t = preparar();
    expect(await t.rodar('--env', 'hml')).toBe(0);
    expect(t.linhas).toContain('Versão mínima de agora: 2.0.2');
    expect(await t.rodar('--env', 'hml', '--para', '2.0.2')).toBe(0);
    expect(t.linhas.at(-1)).toContain('nada a gravar');
    expect(t.lotes).toEqual([]);
  });

  it('simula por padrão e grava só com o código da simulação, com a pré-condição e os outros campos como estavam', async () => {
    const t = preparar();
    await t.rodar('--env', 'hml', '--para', '2.1.0');
    expect(t.lotes).toEqual([]);
    await expect(t.rodar('--env', 'hml', '--para', '2.1.0', '--confirmar', '00000000')).rejects.toThrow('não confere');
    await expect(t.rodar('--env', 'hml', '--para', '2.0.3', '--confirmar', t.codigo())).rejects.toThrow('não confere');
    expect(t.lotes).toEqual([]);

    expect(await t.rodar('--env', 'hml', '--para', '2.1.0', '--confirmar', t.codigo().toLowerCase())).toBe(0);
    expect(t.lotes).toEqual([
      [
        {
          update: {
            name: 'projects/crodiloja-hml/databases/(default)/documents/Sistema/app',
            fields: {
              ...campos(),
              versaoMinimaApp: { stringValue: '2.1.0' },
              versao: { integerValue: '4' },
              atualizadoEm: { timestampValue: AGORA.toISOString() },
            },
          },
          currentDocument: { updateTime: LIDO_EM },
        },
      ],
    ]);
  });

  it('baixa a versão no rollback e aceita "nenhuma"', async () => {
    for (const [para, campo] of [
      ['2.0.1', { stringValue: '2.0.1' }],
      ['nenhuma', { nullValue: null }],
    ] as const) {
      const t = preparar();
      await t.rodar('--env', 'emulator', '--para', para);
      await t.rodar('--env', 'emulator', '--para', para, '--confirmar', t.codigo());
      expect(t.lotes[0]).toMatchObject([{ update: { fields: { versaoMinimaApp: campo } } }]);
    }
  });

  it('recusa antes de abrir o destino: ambiente, formato e versão que nenhum aparelho teria', async () => {
    const t = preparar();
    await expect(t.rodar('--para', '2.1.0')).rejects.toThrow('--env');
    await expect(t.rodar('--env', 'prod', '--para', '2.1')).rejects.toThrow('x.y.z');
    await expect(t.rodar('--env', 'prod', '--para', '2.1.1')).rejects.toThrow('maior que a do package.json');
    expect(t.abrirDestino).not.toHaveBeenCalled();
  });

  it('na produção, exige um backup completo recente, que entra no código', async () => {
    const t = preparar();
    const mudar = ['--env', 'prod', '--para', '2.1.0'];
    await expect(t.rodar(...mudar)).rejects.toThrow('--backup-antes');
    await expect(t.rodar(...mudar, '--backup-antes', backups.velho)).rejects.toThrow('minutos');
    await t.rodar(...mudar, '--backup-antes', backups.recente);
    expect(t.lotes).toEqual([]);
    await t.rodar(...mudar, '--backup-antes', backups.recente, '--confirmar', t.codigo());
    expect(t.lotes).toHaveLength(1);
  });

  it('a gravação recusada pelo Firestore é erro', async () => {
    const t = preparar(409);
    await t.rodar('--env', 'hml', '--para', '2.1.0');
    await expect(t.rodar('--env', 'hml', '--para', '2.1.0', '--confirmar', t.codigo())).rejects.toThrow('HTTP 409');
  });
});
