// `audit:recalcular -- --env hml|prod` (F11-T06.b; plano §5.3; RSK-18; D-78; AGENTS.md §6): grava o recálculo dos
// contadores (`Estoques`, `Uso` e `Resumos`) na homologação ou na produção, pelas travas das outras escritas dos
// scripts:
// - simula por padrão: mostra os caminhos que mudam e o código de confirmação (`codigoDeConfirmacao`, o mesmo do
//   `ops:restaurar` e do `migrate`), calculado do destino, da origem, do backup e do que será gravado;
// - grava só com `--apply --confirmar <código>`, com o código de uma simulação sobre o mesmo estado;
// - na produção, o plano sai do `--backup-antes` (backup completo, sem falhas, de no máximo 60 minutos: a trava do
//   `ops:restaurar` e do `migrate`), sem ler a produção (D-78). A pré-condição de cada escrita é o `updateTime` do
//   documento no backup: um contador que mudou depois do backup faz o Firestore recusar o lote, e nada dele é gravado;
// - na homologação, o plano sai da leitura da própria homologação, com o `updateTime` lido;
// - a escrita passa pela trava da restauração (`exigirEscritaDeRestauracao`, no destino): só `update` com
//   pré-condição, só nos caminhos do plano.
// Na tela aparecem só caminhos e contagens.
import { codigoDeConfirmacao } from '../../ops/lib/restauracao.mjs';
import { conferirBackupAntes } from '../../ops/lib/travaDaProducao.mjs';
import { codificarCampos } from '../../migrations/lib/valores';
import { filhos, instantaneoDoBackup, type Instantaneo } from './instantaneo';
import { aplicarRecalculo, diferencasDoRecalculo, type DiferencaDoContador } from './recalculo';
import { caminhosDaEmpresa } from '../../modelo/caminhosV2';

export type AmbienteNaNuvem = 'hml' | 'prod';

/** O destino aberto (`destinos.mjs`): quem grava, e quem lê na homologação. */
export interface DestinoDoRecalculo {
  readonly tipo: string;
  readonly projeto: string;
  readonly raiz: string;
  readonly descricao: string;
  gravar(writes: unknown[], permitidos: Set<string>): Promise<{ status: number; json: any }>;
}

export interface OpcoesDoRecalculoNaNuvem {
  readonly ambiente: AmbienteNaNuvem;
  readonly empresa?: string;
  readonly aplicar: boolean;
  readonly confirmar?: string;
  readonly backupAntes?: string;
  readonly abrirDestino: (ambiente: AmbienteNaNuvem) => Promise<DestinoDoRecalculo>;
  /** Na homologação: o instantâneo do destino, com o `updateTime` de cada documento. */
  readonly lerDestino: (
    destino: DestinoDoRecalculo,
  ) => Promise<{ docs: Instantaneo; atualizacoes: ReadonlyMap<string, string> }>;
  readonly log?: (linha: string) => void;
  readonly agora?: Date;
}

const recusar = (mensagem: string): never => {
  throw new Error(mensagem);
};

/** O código de confirmação do recálculo: muda se mudar o destino, a origem, o backup ou o que será gravado. */
export function codigoDoRecalculo(
  destino: string,
  origem: string,
  backupAntes: string | null,
  diferencas: readonly DiferencaDoContador[],
  atualizacoes: ReadonlyMap<string, string>,
): string {
  return codigoDeConfirmacao({
    destino,
    origem,
    backupAntes,
    plano: {
      soNoDestino: [],
      operacoes: diferencas.map((d) => ({
        caminho: d.caminho,
        acao: atualizacoes.has(d.caminho) ? 'sobrescrever' : 'criar',
        updateTime: atualizacoes.get(d.caminho),
        fields: codificarCampos({ schemaVersao: d.schemaVersao, ...d.esperado }),
      })),
    },
  });
}

/** Simula e, com `--apply --confirmar`, grava o recálculo. Devolve o código de saída. */
export async function recalcularNaNuvem(o: OpcoesDoRecalculoNaNuvem): Promise<number> {
  const log = o.log ?? ((linha: string) => console.log(linha));
  let instantaneo: Instantaneo;
  let atualizacoes: ReadonlyMap<string, string>;
  let origem: string;
  let backupAntes: string | null = null;
  let destino: DestinoDoRecalculo | null = null;
  const rotulo = o.ambiente === 'prod' ? 'producao:crodiloja-599eb' : '';
  if (o.ambiente === 'prod') {
    backupAntes = conferirBackupAntes(o.backupAntes, recusar);
    const backup = instantaneoDoBackup(o.backupAntes!);
    ({ instantaneo, atualizacoes } = backup);
    origem = backup.descricao;
  } else {
    if (o.backupAntes) recusar('O --backup-antes é da produção; na homologação, o plano sai da própria homologação.');
    destino = await o.abrirDestino('hml');
    ({ docs: instantaneo, atualizacoes } = await o.lerDestino(destino));
    origem = destino.descricao;
  }
  const empresas = o.empresa
    ? [o.empresa]
    : filhos(instantaneo, caminhosDaEmpresa('x', 'x').v2.colecao('global/Empresas')).map((e) => e.id);
  const diferencas = empresas.flatMap((empresaId) => diferencasDoRecalculo(instantaneo, empresaId));
  const codigo = codigoDoRecalculo(
    destino ? `${destino.tipo}:${destino.raiz}` : rotulo,
    origem,
    backupAntes,
    diferencas,
    atualizacoes,
  );

  log(`Origem: ${origem}; ${instantaneo.size} documento(s); empresa(s): ${empresas.join(', ') || 'nenhuma'}`);
  log(`Destino: ${o.ambiente === 'prod' ? 'PRODUÇÃO crodiloja-599eb' : (destino?.descricao ?? '')}`);
  if (backupAntes) log(`Backup de segurança: ${backupAntes}`);
  log(`${diferencas.length} contador(es) diferente(s) do recálculo:`);
  for (const d of diferencas.slice(0, 100))
    log(`    ${d.caminho} (${d.atual ? 'sobrescrever' : 'criar'}, schemaVersao ${d.schemaVersao})`);
  log(`Código de confirmação: ${codigo}`);
  if (!o.aplicar) {
    log('Simulação: nada foi gravado.');
    if (diferencas.length) log(`Para gravar, repita com --apply --confirmar ${codigo}.`);
    return 0;
  }
  if ((o.confirmar ?? '').toUpperCase() !== codigo)
    recusar(`O código ${o.confirmar ?? '(nenhum)'} não confere com o desta simulação (${codigo}). Nada foi gravado.`);
  if (!diferencas.length) {
    log('Nada a gravar.');
    return 0;
  }
  destino ??= await o.abrirDestino(o.ambiente);
  const gravados = await aplicarRecalculo(destino, atualizacoes, diferencas, o.agora);
  log(`Gravados: ${gravados} documento(s).`);
  return 0;
}
