// Leitura de backups com conferência de integridade (F0-T03, R-0017). Só backups sintéticos, nunca reais.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { criarBackupSintetico, documento } from '../../../tests/suporte/backupSintetico';
import { apagarPastaTemporaria, pastaTemporaria } from '../../../tests/suporte/pastaTemporaria';
import { abrirBackup } from './backup-local.mjs';

const P = 'demo-sintetico';
let temporaria = '';
beforeEach(() => {
  temporaria = pastaTemporaria();
});
afterEach(() => apagarPastaTemporaria(temporaria));

function backupCompleto() {
  return criarBackupSintetico(path.join(temporaria, 'backup'), {
    projeto: P,
    colecoes: {
      Produtos: [
        ['p1', 1],
        ['p2', 2],
      ],
      Vendas: [['v1', 10]],
    },
    subcolecoes: {
      'Vendas/v1/Itens': [
        ['i1', 100],
        ['i2', 200],
      ],
    },
  });
}

describe('abrirBackup', () => {
  it('lista as coleções da raiz e as subcoleções e lê os documentos de cada uma', () => {
    const backup = abrirBackup(backupCompleto());
    expect(backup.colecoes).toEqual(['Produtos', 'Vendas', 'Vendas/v1/Itens']);
    expect(backup.consultouSubcolecoes).toBe(true);
    expect(backup.documentos('Produtos')).toEqual([documento(P, 'Produtos/p1', 1), documento(P, 'Produtos/p2', 2)]);
    expect(backup.documentos('Vendas/v1/Itens')).toHaveLength(2);
    expect(backup.resumo.projeto).toBe(P);
  });

  it('identifica o backup pelo SHA-256 do manifesto', () => {
    const pasta = backupCompleto();
    const esperado = crypto
      .createHash('sha256')
      .update(fs.readFileSync(path.join(pasta, 'manifesto.json')))
      .digest('hex');
    expect(abrirBackup(pasta).sha256).toBe(esperado);
  });

  it('recusa uma coleção que não está no backup', () => {
    expect(() => abrirBackup(backupCompleto()).documentos('Clientes')).toThrow(
      'A coleção Clientes não está no backup.',
    );
  });

  it('recusa um arquivo alterado depois do backup', () => {
    const pasta = backupCompleto();
    const backup = abrirBackup(pasta);
    fs.writeFileSync(
      path.join(pasta, 'firestore/collections/Vendas.json'),
      JSON.stringify([documento(P, 'Vendas/v1', 11)]),
    );
    expect(() => backup.documentos('Vendas')).toThrow(
      'Backup recusado: firestore/collections/Vendas.json não confere com o manifesto. O arquivo foi alterado.',
    );
  });

  it('recusa um backup sem manifesto, como os de 07/12', () => {
    const pasta = criarBackupSintetico(path.join(temporaria, 'antigo'), { projeto: P, comManifesto: false });
    expect(() => abrirBackup(pasta)).toThrow('Backup recusado: não tem manifesto.json');
  });

  it('recusa um arquivo que não está no manifesto', () => {
    const pasta = backupCompleto();
    const manifesto = JSON.parse(fs.readFileSync(path.join(pasta, 'manifesto.json'), 'utf8'));
    delete manifesto['summary.json'];
    fs.writeFileSync(path.join(pasta, 'manifesto.json'), JSON.stringify(manifesto));
    expect(() => abrirBackup(pasta)).toThrow('Backup recusado: summary.json não está no manifesto.');
  });

  it('num backup anterior ao R-0017, sem consulta de subcoleções, só há as coleções da raiz', () => {
    const pasta = criarBackupSintetico(path.join(temporaria, 'sem-sub'), { projeto: P, subcolecoes: null });
    const backup = abrirBackup(pasta);
    expect(backup.consultouSubcolecoes).toBe(false);
    expect(backup.colecoes).toEqual(['Produtos']);
  });
});
