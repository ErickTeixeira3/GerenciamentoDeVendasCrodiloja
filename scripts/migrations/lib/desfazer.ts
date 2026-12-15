// Desfazer de uma execução de migrações (F6-T04; plano §3.4 e §6.2). O `--apply` grava, antes do primeiro lote e
// depois de cada um, o arquivo `desfazer.json`: cada documento que criou (para apagar) e cada um que sobrescreveu (com
// o conteúdo anterior, para restaurar), com o `updateTime` que a migração gravou. O desfazer só mexe num documento que
// continua como a migração o deixou (pré-condição `updateTime`): o que mudou depois fica e aparece no relatório.
//
// O arquivo fica fora do repositório e do OneDrive: no emulador, em `crodiloja-dados\migracoes\`; na homologação e
// na produção, em `crodiloja-backups\migracoes\`, porque guarda o conteúdo anterior dos documentos.
import fs from 'node:fs';
import path from 'node:path';
import { exigirPastaSegura, pastaDosBackups } from '../../ops/lib/pastas.mjs';
import { pastaDosDados } from '../../seed/lib/arquivos.mjs';
import type { CamposRest } from './valores';

export type Ambiente = 'emulator' | 'hml' | 'prod';

export interface ItemDoDesfazer {
  readonly caminho: string;
  readonly acao: 'apagar' | 'restaurar';
  /** `updateTime` gravado pela migração. */
  readonly updateTime: string;
  /** Na restauração: o documento como estava antes da migração. */
  readonly fields?: CamposRest;
}

export interface ArquivoDoDesfazer {
  readonly execucao: string;
  readonly ambiente: Ambiente;
  readonly destino: string;
  readonly empresaId: string;
  readonly migracoes: readonly string[];
  /** Os documentos `Migracoes/{id}` da execução, que o desfazer marca como `desfeita`. */
  readonly registros: readonly string[];
  readonly itens: readonly ItemDoDesfazer[];
}

export function pastaDoDesfazer(ambiente: Ambiente, execucao: string): string {
  const base = ambiente === 'emulator' ? pastaDosDados() : pastaDosBackups();
  return exigirPastaSegura(path.join(base, 'migracoes', execucao));
}

export function gravarArquivoDoDesfazer(pasta: string, arquivo: ArquivoDoDesfazer): string {
  fs.mkdirSync(pasta, { recursive: true });
  const destino = path.join(pasta, 'desfazer.json');
  fs.writeFileSync(`${destino}.tmp`, JSON.stringify(arquivo));
  fs.renameSync(`${destino}.tmp`, destino);
  return destino;
}

export function lerArquivoDoDesfazer(pasta: string): ArquivoDoDesfazer {
  const arquivo = JSON.parse(fs.readFileSync(path.join(exigirPastaSegura(pasta), 'desfazer.json'), 'utf8'));
  if (!arquivo || !Array.isArray(arquivo.itens) || typeof arquivo.execucao !== 'string')
    throw new Error(`O arquivo de desfazer de ${pasta} não é válido.`);
  return arquivo as ArquivoDoDesfazer;
}

export interface EscritaDoDesfazer {
  readonly caminho: string;
  readonly escrita:
    | { delete: string; currentDocument: { updateTime: string } }
    | { update: { name: string; fields: CamposRest }; currentDocument: { updateTime: string } };
}

/**
 * As escritas do desfazer, a partir do estado atual de cada documento (`updateTime`, ou ausente). O que mudou depois
 * da migração, ou já não existe, fica de fora (`mudaram`).
 */
export function planejarDesfazer(
  arquivo: ArquivoDoDesfazer,
  atuais: ReadonlyMap<string, string>,
  nome: (caminho: string) => string,
): { escritas: EscritaDoDesfazer[]; mudaram: string[] } {
  const escritas: EscritaDoDesfazer[] = [];
  const mudaram: string[] = [];
  for (const item of arquivo.itens) {
    const atual = atuais.get(item.caminho);
    if (atual !== item.updateTime) {
      mudaram.push(item.caminho);
      continue;
    }
    const currentDocument = { updateTime: atual };
    escritas.push({
      caminho: item.caminho,
      escrita:
        item.acao === 'apagar'
          ? { delete: nome(item.caminho), currentDocument }
          : { update: { name: nome(item.caminho), fields: item.fields ?? {} }, currentDocument },
    });
  }
  return { escritas, mudaram };
}
