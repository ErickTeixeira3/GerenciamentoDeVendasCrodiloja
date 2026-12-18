// `npm run migrate -- …` (F6-T04; plano §6.2): executor das migrações M001–M014 e M016.
//
// Uso (na raiz do repositório):
//   npm run migrate -- --empresa <id> [--env emulator|hml|prod] [--migracoes M001,M002…]
//                      [--origem-semente <pasta> | --origem-backup <pasta>] [--contagem <arquivo.json>]
//                      [--apply] [--verify] [--confirmar <código>] [--backup-antes <pasta>]
//   npm run migrate -- --empresa <id> --desfazer <pasta da execução> [--env …] [--confirmar <código>] [--backup-antes …]
//
// - Simula por padrão: o que seria criado, sobrescrito, mantido ou igual, por migração, e o código de confirmação.
// - `--apply` grava. Na homologação e na produção, só com `--confirmar <código da simulação>`; na produção, também
//   com `--backup-antes` (backup completo de no máximo 60 minutos, a mesma trava do `ops:restaurar`) e a confirmação
//   do usuário (AGENTS.md §6). A semente nunca vai para a produção.
// - `--verify` confere o destino (esquema v2, contagens, vendas uma a uma, invariantes). Com `--apply`, o resultado
//   vai para `Migracoes/{id}`.
// - `--desfazer` apaga o que a execução criou e restaura o que ela sobrescreveu, sempre com `--confirmar`.
// - Origem padrão: a raiz do próprio ambiente. Na tela aparecem só ids e contagens.
import fs from 'node:fs';
import { parseArgs } from 'node:util';
import { abrirBackup } from '../ops/lib/backup-local.mjs';
import { abrirDestinoNaHomologacao, abrirDestinoNaProducao, abrirDestinoNoEmulador } from '../ops/lib/destinos.mjs';
import { RAIZ_DO_REPOSITORIO } from '../ops/lib/pastas.mjs';
import { conferirBackupAntes } from '../ops/lib/travaDaProducao.mjs';
import { gravarClaimsNoEmulador, lerContasDaNuvem, lerContasDoEmulador } from './lib/auth';
import { criarContexto, type ContagemFisica, type DadosDaRaiz } from './lib/contexto';
import { desfazerExecucao } from './lib/desfazerExecucao';
import type { Ambiente } from './lib/desfazer';
import { configDaEmpresa } from './lib/empresas';
import { ehRecusa, executarMigracoes, type Destino } from './lib/executor';
import { fotoDoProdutoV1, prepararFotos, type FotosPreparadas } from './lib/fotos';
import { abrirGeradorNoChromium } from './lib/miniaturaNoChromium';
import { colecoesDaRaiz, raizDaSemente, raizDoAmbiente, raizDoBackup } from './lib/origem';
import { instante } from './lib/valores';
import { MIGRACOES, TODAS_AS_MIGRACOES, migracaoPorId } from './migracoes/index';

const AMBIENTES: readonly Ambiente[] = ['emulator', 'hml', 'prod'];
const PROJETO_PRODUCAO = 'crodiloja-599eb';

class Recusa extends Error {}
const recusar = (mensagem: string): never => {
  throw new Recusa(mensagem);
};

/** A contagem física da F6-T03: `{ contadaEm, itens: [{ produtoId, depositoId, quantidade }] }`. */
function lerContagem(arquivo: string): ContagemFisica {
  const bruto = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  if (typeof bruto?.contadaEm !== 'string' || !Array.isArray(bruto.itens)) recusar(`Contagem inválida: ${arquivo}.`);
  return { contadaEm: instante(bruto.contadaEm), itens: bruto.itens };
}

export async function abrirDestino(ambiente: Ambiente): Promise<Destino> {
  if (ambiente === 'emulator') return (await abrirDestinoNoEmulador()) as Destino;
  if (ambiente === 'hml') return (await abrirDestinoNaHomologacao(RAIZ_DO_REPOSITORIO)) as Destino;
  return (await abrirDestinoNaProducao(RAIZ_DO_REPOSITORIO)) as Destino;
}

export async function principal(argumentos: string[]): Promise<number> {
  try {
    return await migrar(argumentos);
  } catch (erro) {
    console.error(erro instanceof Recusa || ehRecusa(erro) ? erro.message : `Erro: ${(erro as Error).message}`);
    return 1;
  }
}

async function migrar(argumentos: string[]): Promise<number> {
  const { values: op } = parseArgs({
    args: argumentos,
    options: {
      env: { type: 'string', default: 'emulator' },
      empresa: { type: 'string' },
      migracoes: { type: 'string' },
      'origem-semente': { type: 'string' },
      'origem-backup': { type: 'string' },
      contagem: { type: 'string' },
      apply: { type: 'boolean', default: false },
      verify: { type: 'boolean', default: false },
      confirmar: { type: 'string' },
      'backup-antes': { type: 'string' },
      desfazer: { type: 'string' },
    },
  });

  // 1. Parâmetros e arquivos, antes de qualquer acesso à rede.
  const ambiente = op.env as Ambiente;
  if (!AMBIENTES.includes(ambiente)) recusar('--env aceita "emulator", "hml" ou "prod".');
  if (!op.empresa) recusar('Informe a empresa: --empresa <empresaId>.');
  // D-35: na homologação, os dados de teste continuam ativos (a M014 não exclui nada e a M008 não zera o depósito).
  const configurada = configDaEmpresa(op.empresa);
  const empresa = ambiente === 'hml' ? { ...configurada, dadosDeTeste: { origens: [], depositos: [] } } : configurada;
  if (op['origem-semente'] && op['origem-backup']) recusar('Use --origem-semente ou --origem-backup, um dos dois.');
  if (op['origem-semente'] && ambiente === 'prod') recusar('A semente nunca vai para a produção.');
  if (op.desfazer && (op.apply || op.verify || op.migracoes))
    recusar('--desfazer não se combina com --apply, --verify nem --migracoes.');
  const migracoes = op.migracoes
    ? TODAS_AS_MIGRACOES.filter((m) =>
        op
          .migracoes!.split(',')
          .map((s) => migracaoPorId(s.trim().toUpperCase()).id)
          .includes(m.id),
      )
    : [...MIGRACOES];
  let origem: DadosDaRaiz | null = null;
  if (op['origem-semente']) origem = raizDaSemente(op['origem-semente']);
  if (op['origem-backup']) {
    if (ambiente === 'prod' && abrirBackup(op['origem-backup']).resumo.projeto !== PROJETO_PRODUCAO)
      recusar('Na produção, o --origem-backup precisa ser um backup da produção.');
    origem = raizDoBackup(op['origem-backup']);
  }
  const contagem = op.contagem ? lerContagem(op.contagem) : null;
  const backupAntes = ambiente === 'prod' ? conferirBackupAntes(op['backup-antes'], recusar) : null;

  // 2. Destino.
  const destino = await abrirDestino(ambiente);
  if (op.desfazer) return desfazerExecucao({ destino, pasta: op.desfazer, backupAntes, confirmar: op.confirmar });

  // 3. Raiz: a do próprio ambiente, se não veio de um arquivo.
  const raiz =
    origem ??
    (await raizDoAmbiente(
      destino.ler,
      destino.raiz,
      colecoesDaRaiz(empresa.empresaId, empresa.lojaId),
      () => (ambiente === 'emulator' ? lerContasDoEmulador() : lerContasDaNuvem(destino.ler, destino.projeto)),
      destino.descricao,
    ));

  // 4. Fotos (M006/M007): as miniaturas, no Chromium do Playwright, só se alguma foto existe.
  let fotos: FotosPreparadas = { porProduto: new Map(), avisos: [] };
  const produtos = raiz.colecoes.get('Produtos') ?? [];
  if (migracoes.some((m) => ['M006', 'M007', 'M016'].includes(m.id)) && produtos.some((p) => fotoDoProdutoV1(p))) {
    const gerador = await abrirGeradorNoChromium();
    try {
      fotos = await prepararFotos(produtos, gerador.gerar);
    } finally {
      await gerador.fechar();
    }
  }

  const ctx = criarContexto(raiz, empresa, { contagem, fotos });
  const claimsAtuais = new Map(raiz.contas.map((c) => [c.uid, c.claims]));
  return executarMigracoes({
    ambiente,
    destino,
    ctx,
    migracoes,
    backupAntes,
    aplicar: op.apply,
    verificar: op.verify,
    confirmar: op.confirmar,
    ...(ambiente === 'emulator' ? { gravarClaims: (claims) => gravarClaimsNoEmulador(claims, claimsAtuais) } : {}),
  });
}
