// Backups sintéticos, sem nenhum dado real, no formato do `backup:prod` (F0-T03): servem para testar a
// leitura dos backups e as travas da restauração. Nunca use um backup real num teste (R-0017).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/** Documento no formato da API REST, com um único campo inteiro `n`. */
export function documento(projeto: string, caminho: string, n: number) {
  return {
    name: `projects/${projeto}/databases/(default)/documents/${caminho}`,
    fields: { n: { integerValue: String(n) } },
    createTime: '2026-01-01T00:00:00Z',
    updateTime: '2026-01-01T00:00:00Z',
  };
}

export interface OpcoesDoBackup {
  projeto: string;
  /** Fim do backup, em ISO. Padrão: agora. */
  fim?: string;
  falhas?: string[];
  /** Coleções da raiz: nome → [id, n] de cada documento. */
  colecoes?: Record<string, Array<[string, number]>>;
  /** Subcoleções: caminho → [id, n]. `null` imita um backup anterior ao R-0017, sem o arquivo. */
  subcolecoes?: Record<string, Array<[string, number]>> | null;
  /** Grava também o manifesto (padrão: sim). Sem ele, o backup imita os de 07/12. */
  comManifesto?: boolean;
  /** Documentos inteiros no formato REST, por coleção (F11-T06.b: os dados v2 sintéticos), junto das subcoleções. */
  rest?: Record<string, readonly object[]>;
  /** O tipo do backup no `summary.json` (F15-T02). Padrão: nenhum, como nos completos de antes da F15. */
  tipo?: 'completo' | 'incremental';
  /** A empresa de um backup parcial (F15-T02). */
  empresa?: string;
  /** As contas do `auth/users.json` (F15-T02.c). Padrão: sem o arquivo. */
  contas?: readonly object[];
}

/** Grava um backup sintético em `pasta` (que não pode existir) e devolve a pasta. */
export function criarBackupSintetico(pasta: string, opcoes: OpcoesDoBackup): string {
  const {
    projeto,
    fim = new Date().toISOString(),
    falhas = [],
    colecoes = { Produtos: [['p1', 1]] },
    subcolecoes = {},
    comManifesto = true,
    rest = {},
    tipo,
    empresa,
    contas,
  } = opcoes;
  fs.mkdirSync(pasta);
  const manifesto: Record<string, { bytes: number; sha256: string }> = {};
  const gravar = (relativo: string, dados: unknown) => {
    const conteudo = JSON.stringify(dados, null, 2);
    fs.mkdirSync(path.dirname(path.join(pasta, relativo)), { recursive: true });
    fs.writeFileSync(path.join(pasta, relativo), conteudo);
    manifesto[relativo] = {
      bytes: Buffer.byteLength(conteudo),
      sha256: crypto.createHash('sha256').update(conteudo).digest('hex'),
    };
  };
  for (const [colecao, docs] of Object.entries(colecoes)) {
    gravar(
      `firestore/collections/${colecao}.json`,
      docs.map(([id, n]) => documento(projeto, `${colecao}/${id}`, n)),
    );
  }
  if (subcolecoes) {
    const porCaminho = Object.fromEntries(
      Object.entries(subcolecoes).map(([caminho, docs]) => [
        caminho,
        docs.map(([id, n]) => documento(projeto, `${caminho}/${id}`, n)),
      ]),
    );
    gravar('firestore/subcolecoes.json', { ...porCaminho, ...rest });
  }
  if (contas) gravar('auth/users.json', contas);
  gravar('summary.json', { projeto, inicio: fim, fim, falhas, ...(tipo && { tipo }), ...(empresa && { empresa }) });
  if (comManifesto) fs.writeFileSync(path.join(pasta, 'manifesto.json'), JSON.stringify(manifesto, null, 2));
  return pasta;
}
