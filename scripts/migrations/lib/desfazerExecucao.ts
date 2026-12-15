// `--desfazer <pasta>` (F6-T04; plano §6.2): apaga o que uma execução criou e restaura o que ela sobrescreveu, pelo
// arquivo `desfazer.json`, só nos documentos que continuam como a migração os deixou. Sempre simula primeiro e só
// grava com `--confirmar <código>`, em qualquer ambiente. Depois marca os `Migracoes/{id}` da execução como
// `desfeita` (versão nova). A trava da escrita é a `exigirEscritaDoDesfazer` (`scripts/ops/lib/escrita.mjs`).
import crypto from 'node:crypto';
import { caminhoNaUrl, jsonCanonico } from '../../ops/lib/documentos.mjs';
import { exigirEscritaDoDesfazer } from '../../ops/lib/escrita.mjs';
import { emLotes } from '../../ops/lib/restauracao.mjs';
import { ATOR_DA_MIGRACAO } from './comuns';
import { lerArquivoDoDesfazer, planejarDesfazer } from './desfazer';
import { LIMITE_DO_LOTE_DA_MIGRACAO, type Destino } from './executor';
import { codificarCampos, decodificarCampos, instante, type CamposRest } from './valores';

export async function desfazerExecucao(p: {
  readonly destino: Destino;
  readonly pasta: string;
  readonly backupAntes: string | null;
  readonly confirmar?: string | undefined;
  readonly agora?: () => Date;
  readonly log?: (linha: string) => void;
}): Promise<number> {
  const log = p.log ?? ((l: string) => console.log(l));
  const { destino } = p;
  const arquivo = lerArquivoDoDesfazer(p.pasta);
  const alvo = `${destino.tipo}:${destino.raiz}`;
  if (arquivo.destino !== alvo) throw new Error(`O arquivo de desfazer é de ${arquivo.destino}, não de ${alvo}.`);
  const nome = (caminho: string) => `projects/${destino.projeto}/databases/(default)/documents/${caminho}`;
  const ler = async (caminho: string) => {
    const r = await destino.ler('GET', `${destino.raiz}/documents/${caminhoNaUrl(caminho)}`);
    if (r.status === 404) return null;
    if (r.status !== 200) throw new Error(`A leitura de ${caminho} falhou: HTTP ${r.status}.`);
    return r.json as { fields?: CamposRest; updateTime: string };
  };

  const atuais = new Map<string, string>();
  for (const item of arquivo.itens) {
    const d = await ler(item.caminho);
    if (d) atuais.set(item.caminho, d.updateTime);
  }
  const registros = new Map<string, { fields?: CamposRest; updateTime: string }>();
  for (const caminho of arquivo.registros) {
    const d = await ler(caminho);
    if (d) registros.set(caminho, d);
  }
  const { escritas, mudaram } = planejarDesfazer(arquivo, atuais, nome);
  const codigo = crypto
    .createHash('sha256')
    .update(
      jsonCanonico({
        alvo,
        execucao: arquivo.execucao,
        backupAntes: p.backupAntes,
        escritas: escritas.map((e) => e.escrita),
        mudaram,
        registros: [...registros].map(([c, d]) => [c, d.updateTime]),
      }),
    )
    .digest('hex')
    .slice(0, 8)
    .toUpperCase();
  const apagar = escritas.filter((e) => 'delete' in e.escrita).length;
  log(`Desfazer a execução ${arquivo.execucao} (${arquivo.migracoes.join(', ')}) em ${destino.descricao}`);
  log(
    `- apagar ${apagar} | restaurar ${escritas.length - apagar} | mudaram depois da migração, ficam ${mudaram.length}`,
  );
  for (const c of mudaram.slice(0, 10)) log(`    fica: ${c}`);
  log(`Código de confirmação: ${codigo}`);
  if (!p.confirmar) {
    log(`\nSimulação: nada foi alterado. Para desfazer, repita com --confirmar ${codigo}.`);
    return 0;
  }
  if (p.confirmar.toUpperCase() !== codigo)
    throw new Error(`O código ${p.confirmar} não confere com o desta simulação (${codigo}). Nada foi alterado.`);

  const permitidos = new Set(escritas.map((e) => nome(e.caminho)));
  const lotes = emLotes(
    escritas.map((e) => e.escrita),
    LIMITE_DO_LOTE_DA_MIGRACAO,
  );
  for (const [i, lote] of lotes.entries()) {
    const r = await destino.gravar(lote, permitidos, exigirEscritaDoDesfazer);
    if (r.status !== 200)
      throw new Error(
        `O lote ${i + 1} de ${lotes.length} foi recusado (HTTP ${r.status}); lotes aplicados antes: ${i}.`,
      );
    log(`Lote ${i + 1} de ${lotes.length}: ${lote.length} documento(s).`);
  }

  // Os registros da execução ficam, marcados como desfeitos (versão nova, sem apagar o histórico).
  const em = instante((p.agora ?? (() => new Date()))());
  const marcas = [...registros].map(([caminho, d]) => {
    const dados = decodificarCampos(d.fields);
    const versao = typeof dados['versao'] === 'number' ? dados['versao'] + 1 : 2;
    return {
      update: {
        name: nome(caminho),
        fields: codificarCampos({
          ...dados,
          status: 'desfeita',
          versao,
          atualizadoEm: em,
          atualizadoPorUid: ATOR_DA_MIGRACAO,
        }),
      },
      currentDocument: { updateTime: d.updateTime },
    };
  });
  if (marcas.length) {
    const r = await destino.gravar(marcas, new Set(marcas.map((m) => m.update.name)));
    if (r.status !== 200) throw new Error(`Os registros da execução não foram marcados: HTTP ${r.status}.`);
  }
  log(`Desfeita: ${escritas.length} documento(s); ${marcas.length} registro(s) em Migracoes marcados como "desfeita".`);
  return 0;
}
