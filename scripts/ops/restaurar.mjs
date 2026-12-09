// Restauração seletiva do Firestore a partir de um backup (F0-T03, plano §3.4, DoD-05).
//
// Uso (na raiz do repositório):
//   npm run ops:restaurar -- (--backup <pasta> | --semente <pasta>) (--tudo | --colecao <caminho>[,<caminho>…] [--ids <id>[,<id>…]])
//                            [--destino emulador|hml|producao] [--backup-antes <pasta>] [--confirmar <código>]
//
// - Sem --confirmar, só simula: mostra o que seria criado, sobrescrito ou mantido e o código de confirmação.
// - Com --confirmar, simula de novo. Se o código mudou (destino, origem ou parâmetros), não grava nada.
// - Grava em lotes atômicos, com pré-condição em cada documento, e depois relê o destino para conferir.
// - Nunca apaga: documentos que só existem no destino ficam como estão.
// - Origem: um backup da produção (`backup:prod`) ou uma semente anonimizada (`seed:gerar`, R-0019). A semente
//   nunca vai para a produção. As referências entre documentos passam a apontar para o projeto de destino.
// - Destino padrão: o emulador das variáveis CRODILOJA_EMU_*. A homologação (`hml`, F0-T08) usa o mesmo
//   caminho de escrita da produção, num projeto sem dados reais. Na produção, exige --backup-antes com um
//   backup completo de no máximo 60 minutos e só roda com a confirmação do usuário (AGENTS.md §6).
// - Na tela aparecem só ids e contagens, nunca o conteúdo dos documentos.
import { parseArgs } from 'node:util';
import { abrirBackup } from './lib/backup-local.mjs';
import { abrirSemente } from '../seed/lib/arquivos.mjs';
import { abrirDestinoNaHomologacao, abrirDestinoNaProducao, abrirDestinoNoEmulador } from './lib/destinos.mjs';
import {
  caminhoNaUrl,
  caminhoRelativo,
  colecaoDe,
  idParaExibir,
  nomeNoProjeto,
  referenciasNoProjeto,
} from './lib/documentos.mjs';
import { LIMITE_DO_LOTE } from './lib/escrita.mjs';
import { PROJETO_PRODUCAO } from './lib/leitura.mjs';
import { RAIZ_DO_REPOSITORIO } from './lib/pastas.mjs';
import { codigoDeConfirmacao, emLotes, escritasDoPlano, planejar, resumirPorColecao } from './lib/restauracao.mjs';

const VALIDADE_DO_BACKUP_ANTES_MIN = 60;
const ERROS_DE_PRE_CONDICAO = new Set(['FAILED_PRECONDITION', 'ALREADY_EXISTS', 'NOT_FOUND']);

class Recusa extends Error {}
const recusar = (mensagem) => {
  throw new Recusa(mensagem);
};
const lista = (texto) =>
  (texto ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
const exibir = (caminhos) =>
  caminhos.length ? ` (${caminhos.slice(0, 10).map(idParaExibir).join(', ')}${caminhos.length > 10 ? '…' : ''})` : '';

/** Uma semente (R-0019) com a mesma interface de um backup aberto por `abrirBackup`. */
function origemDaSemente(pasta) {
  const { manifesto, documentos } = abrirSemente(pasta);
  const colecoes = Object.keys(manifesto.contagens).sort();
  return {
    pasta,
    sha256: manifesto.sha256['firestore.json'],
    resumo: { projeto: 'semente', inicio: manifesto.geradaEm, falhas: [] },
    consultouSubcolecoes: true,
    colecoes,
    documentos: (colecao) =>
      documentos
        .filter((d) => colecaoDe(d.caminho) === colecao)
        .map((d) => ({ name: nomeNoProjeto('semente', d.caminho), fields: d.fields })),
  };
}

async function principal() {
  const { values: op } = parseArgs({
    options: {
      backup: { type: 'string' },
      semente: { type: 'string' },
      tudo: { type: 'boolean', default: false },
      colecao: { type: 'string' },
      ids: { type: 'string' },
      destino: { type: 'string', default: 'emulador' },
      'backup-antes': { type: 'string' },
      confirmar: { type: 'string' },
    },
  });

  // 1. Parâmetros e backups, antes de qualquer acesso à rede.
  if (Boolean(op.backup) === Boolean(op.semente))
    recusar('Informe a origem: --backup <pasta> ou --semente <pasta>, uma das duas.');
  if (op.tudo === Boolean(op.colecao))
    recusar('Use --tudo (restauração completa) ou --colecao <caminho>, um dos dois.');
  const ids = lista(op.ids);
  if (ids.length && (op.tudo || lista(op.colecao).length !== 1)) recusar('--ids só vale com uma única --colecao.');
  if (!['emulador', 'hml', 'producao'].includes(op.destino))
    recusar('--destino aceita "emulador", "hml" ou "producao".');
  if (op.semente && op.destino === 'producao') recusar('A semente nunca vai para a produção.');

  const origem = op.backup ? abrirBackup(op.backup) : origemDaSemente(op.semente);
  if (origem.resumo.falhas?.length)
    recusar(`O backup de origem teve ${origem.resumo.falhas.length} leitura(s) com falha e pode estar incompleto.`);
  const colecoes = op.tudo ? origem.colecoes : lista(op.colecao);
  const foraDoBackup = colecoes.filter((c) => !origem.colecoes.includes(c));
  if (foraDoBackup.length) recusar(`Coleções que não estão no backup: ${foraDoBackup.join(', ')}.`);

  let backupAntes = null;
  if (op.destino === 'producao') {
    if (origem.resumo.projeto !== PROJETO_PRODUCAO)
      recusar(`O backup de origem é do projeto ${origem.resumo.projeto}, não da produção.`);
    if (!op['backup-antes'])
      recusar('Na produção, informe --backup-antes <pasta>, com um backup completo feito agora (npm run backup:prod).');
    const antes = abrirBackup(op['backup-antes']);
    if (antes.resumo.projeto !== PROJETO_PRODUCAO || antes.resumo.falhas?.length)
      recusar('O --backup-antes precisa ser um backup completo da produção, sem falhas.');
    const idade = (Date.now() - Date.parse(antes.resumo.fim)) / 60000;
    if (!(idade >= 0 && idade <= VALIDADE_DO_BACKUP_ANTES_MIN)) {
      recusar(
        `O --backup-antes tem ${Math.round(idade)} minutos. Faça outro: o limite é ${VALIDADE_DO_BACKUP_ANTES_MIN}.`,
      );
    }
    backupAntes = `${antes.pasta} (manifesto ${antes.sha256.slice(0, 12)})`;
  }

  // 2. Documentos escolhidos do backup.
  const doBackup = [];
  for (const colecao of colecoes) {
    for (const documento of origem.documentos(colecao)) {
      const caminho = caminhoRelativo(documento.name);
      if (ids.length && !ids.includes(caminho.split('/').pop())) continue;
      doBackup.push({ caminho, fields: documento.fields ?? {} });
    }
  }
  const achados = new Set(doBackup.map((d) => d.caminho.split('/').pop()));
  const ausentes = ids.filter((id) => !achados.has(id));
  if (ausentes.length) recusar(`Ids que não estão no backup: ${ausentes.map(idParaExibir).join(', ')}.`);

  // 3. Estado atual do destino: a coleção inteira, ou só os ids pedidos.
  const destinos = {
    emulador: () => abrirDestinoNoEmulador(),
    hml: () => abrirDestinoNaHomologacao(RAIZ_DO_REPOSITORIO),
    producao: () => abrirDestinoNaProducao(RAIZ_DO_REPOSITORIO),
  };
  const destino = await destinos[/** @type {'emulador' | 'hml' | 'producao'} */ (op.destino)]();
  // Referências gravadas com o projeto de origem passam a apontar para o projeto de destino.
  for (const d of doBackup) d.fields = referenciasNoProjeto(d.fields, destino.projeto);
  async function lerColecao(colecao, atuais) {
    let pagina = '';
    do {
      const sufixo = pagina ? `&pageToken=${encodeURIComponent(pagina)}` : '';
      const r = await destino.ler('GET', `${destino.raiz}/documents/${caminhoNaUrl(colecao)}?pageSize=300${sufixo}`);
      if (r.status !== 200) recusar(`A leitura da coleção ${colecao} no destino falhou: HTTP ${r.status}.`);
      for (const d of r.json?.documents ?? [])
        atuais.set(caminhoRelativo(d.name), { fields: d.fields ?? {}, updateTime: d.updateTime });
      pagina = r.json?.nextPageToken ?? '';
    } while (pagina);
  }
  async function estadoDoDestino() {
    const atuais = new Map();
    if (!ids.length) {
      for (const colecao of colecoes) await lerColecao(colecao, atuais);
      return atuais;
    }
    for (const { caminho } of doBackup) {
      const r = await destino.ler('GET', `${destino.raiz}/documents/${caminhoNaUrl(caminho)}`);
      if (r.status === 200) atuais.set(caminho, { fields: r.json.fields ?? {}, updateTime: r.json.updateTime });
      else if (r.status !== 404) recusar(`A leitura de ${idParaExibir(caminho)} no destino falhou: HTTP ${r.status}.`);
    }
    return atuais;
  }

  // 4. Plano e código de confirmação.
  const plano = planejar(doBackup, await estadoDoDestino());
  const descricaoDaOrigem = `${origem.pasta} (manifesto ${origem.sha256.slice(0, 12)})`;
  const codigo = codigoDeConfirmacao({
    destino: `${destino.tipo}:${destino.raiz}`,
    origem: descricaoDaOrigem,
    backupAntes,
    plano,
  });
  console.log(
    `Origem: ${descricaoDaOrigem}, backup de ${origem.resumo.inicio}${origem.consultouSubcolecoes ? '' : ', sem consulta de subcoleções'}`,
  );
  console.log(`Destino: ${destino.descricao}`);
  if (backupAntes) console.log(`Backup de segurança: ${backupAntes}`);
  for (const [colecao, r] of resumirPorColecao(plano)) {
    console.log(
      `- ${colecao}: criar ${r.criar.length}${exibir(r.criar)} | sobrescrever ${r.sobrescrever.length}${exibir(r.sobrescrever)}` +
        ` | iguais ${r.igual.length} | só no destino, não mexidos ${r.soNoDestino.length}${exibir(r.soNoDestino)}`,
    );
  }
  const escritas = escritasDoPlano(plano, destino.projeto);
  console.log(
    `Total: ${escritas.length} documento(s) a gravar e ${plano.operacoes.length - escritas.length} igual(is). Código de confirmação: ${codigo}`,
  );

  if (!op.confirmar) {
    console.log(`\nSimulação: nada foi gravado. Para executar, repita o comando com --confirmar ${codigo}.`);
    if (destino.tipo === 'producao')
      console.log('Na produção, só com a confirmação do usuário para esta ação (AGENTS.md §6).');
    return;
  }
  if (op.confirmar.toUpperCase() !== codigo) {
    recusar(
      `\nO código ${op.confirmar} não confere com o desta simulação (${codigo}): o destino, a origem ou os parâmetros mudaram. Nada foi gravado.`,
    );
  }
  if (!escritas.length) {
    console.log('\nNada a gravar: o destino já está igual ao backup.');
    return;
  }

  // 5. Gravação em lotes atômicos: se um documento mudou depois da simulação, o lote inteiro é recusado.
  const permitidos = new Set(escritas.map((e) => e.update.name));
  const lotes = emLotes(escritas, LIMITE_DO_LOTE);
  for (const [i, lote] of lotes.entries()) {
    const r = await destino.gravar(lote, permitidos);
    if (r.status !== 200) {
      const status = r.json?.error?.status ?? '';
      const motivo = ERROS_DE_PRE_CONDICAO.has(status)
        ? 'um documento do lote mudou depois da simulação'
        : `HTTP ${r.status} ${status}`.trim();
      recusar(
        `\nO lote ${i + 1} de ${lotes.length} foi recusado (${motivo}), e nada dele foi gravado. Lotes gravados antes dele: ${i}. Rode a simulação de novo.`,
      );
    }
    console.log(`Lote ${i + 1} de ${lotes.length}: ${lote.length} documento(s) gravado(s).`);
  }

  // 6. Verificação: relê o destino e compara com o backup.
  const depois = planejar(doBackup, await estadoDoDestino());
  const diferentes = depois.operacoes.filter((o) => o.acao !== 'igual').map((o) => o.caminho);
  console.log(
    `Verificação: ${depois.operacoes.length - diferentes.length} de ${depois.operacoes.length} documento(s) iguais ao backup.`,
  );
  if (diferentes.length) recusar(`Ficaram diferentes do backup: ${diferentes.length}${exibir(diferentes)}.`);
  if (destino.tipo === 'producao')
    console.log('Registre a ação no REGISTRO (AGENTS.md §3, item 7), com o código, a origem e o backup de segurança.');
}

try {
  await principal();
} catch (erro) {
  console.error(erro instanceof Recusa ? erro.message : `Erro: ${erro.message}`);
  process.exit(1);
}
