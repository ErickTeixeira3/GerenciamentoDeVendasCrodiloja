// `npm run ops:versao-minima` (F15-T05.f; AF-73; D-76, D-86; plano §9 e §12): mostra e muda o
// `Sistema/app.versaoMinimaApp`, que o VersionGate compara com a versão do aparelho. Antes, cada release usava um script
// de rascunho.
//
// Uso (na raiz do repositório):
//   npm run ops:versao-minima -- --env emulator|hml|prod [--para <x.y.z>|nenhuma] [--backup-antes <pasta>]
//                                [--confirmar <código>]
//
// - Sem `--para`, só mostra a versão mínima de agora.
// - Com `--para`, simula e mostra o código de confirmação; grava só com `--confirmar <código>`. Na produção, a gravação
//   segue o protocolo do AGENTS.md §6 e exige `--backup-antes` (backup completo de no máximo 60 minutos).
// - Recusa uma versão maior que a do `package.json`: nenhum aparelho a teria, e todos ficariam presos na tela de
//   atualização.
// - A escrita é o documento inteiro, com o `updateTime` lido como pré-condição, pela trava da restauração.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { compararVersoes } from '@plataforma/aplicacao/sistema';
import { abrirDestinoNaHomologacao, abrirDestinoNaProducao, abrirDestinoNoEmulador } from './lib/destinos.mjs';
import { nomeNoProjeto } from './lib/documentos.mjs';
import { RAIZ_DO_REPOSITORIO } from './lib/pastas.mjs';
import { codigoDeConfirmacao, escritasDoPlano } from './lib/restauracao.mjs';
import { conferirBackupAntes } from './lib/travaDaProducao.mjs';

const DOCUMENTO = 'Sistema/app';
const FORMATO = /^\d+\.\d+\.\d+$/;
const AMBIENTES = ['emulator', 'hml', 'prod'] as const;
type Ambiente = (typeof AMBIENTES)[number];

type Campo = Readonly<Record<string, unknown>>;
type Resposta = {
  readonly status: number;
  readonly json: { readonly fields?: Record<string, Campo>; readonly updateTime?: string } | null;
};

export interface DestinoDaVersaoMinima {
  readonly tipo: string;
  readonly projeto: string;
  readonly raiz: string;
  readonly descricao: string;
  ler(metodo: string, url: string): Promise<Resposta>;
  gravar(writes: unknown[], permitidos: Set<string>): Promise<{ readonly status: number; readonly json: unknown }>;
}

export interface Dependencias {
  readonly abrirDestino: (ambiente: Ambiente) => Promise<DestinoDaVersaoMinima>;
  /** A versão do `package.json`: a mais nova que um aparelho pode ter. */
  readonly versaoDoRepositorio: string;
  readonly log: (linha: string) => void;
  readonly agora: () => Date;
}

const recusar = (mensagem: string): never => {
  throw new Error(mensagem);
};

function lerOpcoes(argumentos: string[]) {
  const { values } = parseArgs({
    args: argumentos,
    options: {
      env: { type: 'string' },
      para: { type: 'string' },
      'backup-antes': { type: 'string' },
      confirmar: { type: 'string' },
    },
  });
  const ambiente = AMBIENTES.find((a) => a === values.env) ?? recusar('Informe --env emulator, hml ou prod.');
  const { para } = values;
  if (para !== undefined && para !== 'nenhuma' && !FORMATO.test(para))
    recusar(`--para ${para}: use x.y.z, como 2.1.0, ou "nenhuma".`);
  return { ambiente, para, backupAntes: values['backup-antes'], confirmar: values.confirmar };
}

const mostrar = (campo: Campo | undefined): string =>
  typeof campo?.['stringValue'] === 'string' ? campo['stringValue'] : 'nenhuma';

export async function versaoMinima(argumentos: string[], deps: Dependencias): Promise<number> {
  const { log } = deps;
  const { ambiente, para, backupAntes, confirmar } = lerOpcoes(argumentos);
  if (para && para !== 'nenhuma' && (compararVersoes(para, deps.versaoDoRepositorio) ?? 1) > 0)
    recusar(`A versão ${para} é maior que a do package.json (${deps.versaoDoRepositorio}): nenhum aparelho a teria.`);

  const destino = await deps.abrirDestino(ambiente);
  const { status, json } = await destino.ler('GET', `${destino.raiz}/documents/${DOCUMENTO}`);
  const campos = json?.fields;
  const updateTime = json?.updateTime;
  if (status !== 200 || !campos || !updateTime)
    return recusar(`Não consegui ler ${DOCUMENTO} em ${destino.descricao} (HTTP ${status}).`);
  const atual = mostrar(campos['versaoMinimaApp']);
  log(`Destino: ${destino.descricao}`);
  log(`Versão mínima de agora: ${atual}`);
  if (para === undefined) return 0;
  if (para === atual) {
    log('Já é essa: nada a gravar.');
    return 0;
  }

  const backup = ambiente === 'prod' ? conferirBackupAntes(backupAntes, recusar) : null;
  // O horário fica fora do código: ele muda entre a simulação e a gravação, e o `updateTime` já prende o documento.
  const novos: Record<string, Campo> = {
    ...campos,
    versaoMinimaApp: para === 'nenhuma' ? { nullValue: null } : { stringValue: para },
    versao: { integerValue: String(Number(campos['versao']?.['integerValue'] ?? 0) + 1) },
  };
  const { atualizadoEm: _horario, ...semHorario } = novos;
  const codigo = codigoDeConfirmacao({
    destino: `${destino.tipo}:${destino.raiz}`,
    origem: 'ops:versao-minima',
    backupAntes: backup,
    plano: {
      soNoDestino: [],
      operacoes: [{ caminho: DOCUMENTO, acao: 'sobrescrever', updateTime, fields: semHorario }],
    },
  });
  log(`Versão mínima nova: ${para}`);
  if (backup) log(`Backup de segurança: ${backup}`);
  if (para === 'nenhuma') log('Nenhum aparelho vai ser bloqueado pela versão.');
  else log(`Com internet, os aparelhos abaixo da ${para} param em "Atualize o app". Ela já precisa estar publicada.`);
  log(`Código de confirmação: ${codigo}`);
  if (!confirmar) {
    log(`Simulação: nada foi gravado. Para gravar, repita com --confirmar ${codigo}.`);
    return 0;
  }
  if (confirmar.toUpperCase() !== codigo)
    recusar(`O código ${confirmar} não confere com o desta simulação (${codigo}). Nada foi gravado.`);

  const escritas = escritasDoPlano(
    {
      soNoDestino: [],
      operacoes: [
        {
          caminho: DOCUMENTO,
          acao: 'sobrescrever',
          updateTime,
          fields: { ...novos, atualizadoEm: { timestampValue: deps.agora().toISOString() } },
        },
      ],
    },
    destino.projeto,
  );
  const gravacao = await destino.gravar(escritas, new Set([nomeNoProjeto(destino.projeto, DOCUMENTO)]));
  if (gravacao.status !== 200)
    recusar(`O Firestore recusou a gravação (HTTP ${gravacao.status}). Nada foi gravado: simule de novo.`);
  log(`Gravado: a versão mínima passou de ${atual} para ${para}.`);
  return 0;
}

const ABRIR: Readonly<Record<Ambiente, () => Promise<DestinoDaVersaoMinima>>> = {
  emulator: () => abrirDestinoNoEmulador() as Promise<DestinoDaVersaoMinima>,
  hml: () => abrirDestinoNaHomologacao(RAIZ_DO_REPOSITORIO) as Promise<DestinoDaVersaoMinima>,
  prod: () => abrirDestinoNaProducao(RAIZ_DO_REPOSITORIO) as Promise<DestinoDaVersaoMinima>,
};

export const principal = (argumentos: string[]): Promise<number> =>
  versaoMinima(argumentos, {
    abrirDestino: (ambiente) => ABRIR[ambiente](),
    versaoDoRepositorio: String(
      JSON.parse(fs.readFileSync(path.join(RAIZ_DO_REPOSITORIO, 'package.json'), 'utf8')).version,
    ),
    log: (linha) => console.log(linha),
    agora: () => new Date(),
  });
