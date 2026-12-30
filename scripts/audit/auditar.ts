// `npm run audit:schema`, `audit:invariantes` e `audit:recalcular` (F6-T04; plano §5.3; D-78; DoD-02 e DoD-03).
//
// Uso (na raiz do repositório):
//   npm run audit:schema      -- [--backup <pasta>] [--empresa <id>]
//   npm run audit:invariantes -- [--backup <pasta>] [--empresa <id>]
//   npm run audit:recalcular  -- [--backup <pasta>] [--empresa <id>] [--apply]
//   npm run audit:recalcular  -- --env hml|prod [--empresa <id>] [--backup-antes <pasta>] [--apply --confirmar <código>]
//
// - Origem: um backup local (`backup:prod`, sem ler a produção, D-78) ou, sem `--backup`, o emulador das variáveis
//   CRODILOJA_EMU_*. Nunca lê a homologação nem a produção diretamente.
// - Sem `--empresa`, audita todas as empresas da origem.
// - `recalcular` compara `Estoques`, `Uso` e `Resumos` com o recálculo e mostra as diferenças; com `--apply`, no
//   emulador, grava os valores recalculados (lotes com pré-condição, pela trava da restauração).
// - `recalcular --env hml|prod` (F11-T06.b, `lib/recalculoNaNuvem.ts`): simula e mostra o código de confirmação; grava
//   só com `--apply --confirmar <código>`. Na produção, o plano sai do `--backup-antes` (backup completo de no máximo
//   60 minutos), sem ler a produção, e a escrita segue o protocolo do AGENTS.md §6.
// - Na tela aparecem só caminhos e contagens.
import { parseArgs } from 'node:util';
import { REGISTRO_DE_COLECOES, caminhosDaEmpresa } from '../modelo/caminhosV2';
import { abrirDestinoNaHomologacao, abrirDestinoNaProducao, abrirDestinoNoEmulador } from '../ops/lib/destinos.mjs';
import { RAIZ_DO_REPOSITORIO } from '../ops/lib/pastas.mjs';
import { auditarEsquemas } from './lib/esquemas';
import { filhos, instantaneoDoBackup, lerArvore, type Instantaneo } from './lib/instantaneo';
import { auditarInvariantes } from './lib/invariantes';
import { aplicarRecalculo, diferencasDoRecalculo } from './lib/recalculo';
import { recalcularNaNuvem, type DestinoDoRecalculo } from './lib/recalculoNaNuvem';

const COMANDOS = ['schema', 'invariantes', 'recalcular'] as const;
type Comando = (typeof COMANDOS)[number];

/** As coleções globais declaradas (Empresas, Usuarios, Planos, Sistema, Migracoes…), de onde a leitura parte. */
const colecoesGlobais = (): string[] =>
  [...REGISTRO_DE_COLECOES.entradas()]
    .filter(([, d]) => d.escopo === 'global' && !d.reservada)
    .map(([, d]) => d.nome)
    .filter((nome, i, todos) => todos.indexOf(nome) === i);

export async function principal(argumentos: string[]): Promise<number> {
  try {
    return await auditar(argumentos);
  } catch (erro) {
    console.error(`Erro: ${(erro as Error).message}`);
    return 1;
  }
}

async function auditar(argumentos: string[]): Promise<number> {
  const [comando, ...resto] = argumentos;
  if (!COMANDOS.includes(comando as Comando)) throw new Error(`Use um destes comandos: ${COMANDOS.join(', ')}.`);
  const { values: op } = parseArgs({
    args: resto,
    options: {
      backup: { type: 'string' },
      empresa: { type: 'string' },
      apply: { type: 'boolean', default: false },
      env: { type: 'string' },
      confirmar: { type: 'string' },
      'backup-antes': { type: 'string' },
    },
  });
  if (op.apply && (comando !== 'recalcular' || op.backup))
    throw new Error('--apply só vale no recalcular, no emulador ou com --env (sem --backup).');
  if (op.env !== undefined) {
    if (comando !== 'recalcular' || op.backup)
      throw new Error('--env só vale no recalcular, sem --backup: as auditorias leem o backup local (D-78).');
    if (op.env !== 'hml' && op.env !== 'prod') throw new Error('--env: use hml ou prod (sem --env, o emulador).');
    return recalcularNaNuvem({
      ambiente: op.env,
      ...(op.empresa ? { empresa: op.empresa } : {}),
      aplicar: op.apply,
      ...(op.confirmar ? { confirmar: op.confirmar } : {}),
      ...(op['backup-antes'] ? { backupAntes: op['backup-antes'] } : {}),
      abrirDestino: async (ambiente) =>
        (ambiente === 'prod'
          ? await abrirDestinoNaProducao(RAIZ_DO_REPOSITORIO)
          : await abrirDestinoNaHomologacao(RAIZ_DO_REPOSITORIO)) as DestinoDoRecalculo,
      lerDestino: async (destino) => {
        const { ler } = destino as DestinoDoRecalculo & { ler: Parameters<typeof lerArvore>[0] };
        return lerArvore(ler, destino.raiz, { colecoes: colecoesGlobais() });
      },
    });
  }
  if (op.confirmar || op['backup-antes'])
    throw new Error('--confirmar e --backup-antes só valem com --env hml ou prod.');

  let instantaneo: Instantaneo;
  let descricao: string;
  let atualizacoes: ReadonlyMap<string, string> = new Map();
  const emulador = op.backup ? null : await abrirDestinoNoEmulador();
  if (op.backup) ({ instantaneo, descricao } = instantaneoDoBackup(op.backup));
  else {
    const lido = await lerArvore(emulador!.ler, emulador!.raiz, { colecoes: colecoesGlobais() });
    instantaneo = lido.docs;
    atualizacoes = lido.atualizacoes;
    descricao = emulador!.descricao;
  }
  const empresas = op.empresa
    ? [op.empresa]
    : filhos(instantaneo, caminhosDaEmpresa('x', 'x').v2.colecao('global/Empresas')).map((e) => e.id);
  console.log(
    `Origem: ${descricao}; ${instantaneo.size} documento(s); empresa(s): ${empresas.join(', ') || 'nenhuma'}`,
  );

  if (comando === 'schema') {
    let erros = 0;
    let conferidos = 0;
    for (const empresaId of empresas.length ? empresas : [undefined]) {
      const r = auditarEsquemas(instantaneo, empresaId);
      erros += r.erros.length;
      conferidos += r.conferidos;
      console.log(
        `- ${empresaId ?? '(globais)'}: ${r.conferidos} documento(s) v2 conferidos, ${r.erros.length} erro(s)`,
      );
      for (const e of r.erros.slice(0, 50)) console.log(`    ${e}`);
      for (const [colecao, n] of r.foraDoModelo) console.log(`    fora do modelo v2 (raiz v1): ${colecao} ${n}`);
    }
    if (!conferidos) throw new Error('nenhum documento v2 na origem: nada foi conferido.');
    console.log(erros ? `audit:schema: ${erros} erro(s).` : 'audit:schema: ok.');
    return erros ? 1 : 0;
  }

  if (!empresas.length) throw new Error('nenhuma empresa na origem: nada foi conferido.');

  if (comando === 'invariantes') {
    let erros = 0;
    for (const empresaId of empresas) {
      const r = auditarInvariantes(instantaneo, empresaId);
      erros += r.erros.length;
      console.log(`- ${empresaId}: ${r.erros.length} erro(s), ${r.avisos.length} aviso(s) (referências órfãs)`);
      for (const [item, n] of Object.entries(r.conferidos).sort()) console.log(`    ${item}: ${n}`);
      for (const e of r.erros.slice(0, 50)) console.log(`    erro: ${e}`);
      for (const a of r.avisos.slice(0, 20)) console.log(`    aviso: ${a}`);
    }
    console.log(erros ? `audit:invariantes: ${erros} erro(s).` : 'audit:invariantes: ok.');
    return erros ? 1 : 0;
  }

  let diferentes = 0;
  for (const empresaId of empresas) {
    const difs = diferencasDoRecalculo(instantaneo, empresaId);
    diferentes += difs.length;
    console.log(`- ${empresaId}: ${difs.length} contador(es) diferente(s) do recálculo`);
    for (const d of difs.slice(0, 50)) console.log(`    ${d.caminho} (${d.atual ? 'diferente' : 'ausente'})`);
    if (op.apply && difs.length && emulador)
      console.log(`    gravados: ${await aplicarRecalculo(emulador as never, atualizacoes, difs)} documento(s).`);
  }
  if (!op.apply && diferentes) console.log('Simulação: nada foi gravado.');
  return 0;
}
