// Exportação da empresa ou da loja (F8-T10; F14-T05, AF-31; F15-T02.b, AF-36, AF-56): todas as coleções declaradas do
// escopo, com o próprio documento da empresa (ou da loja) e as `Versoes` das entidades versionadas. Lê só do servidor:
// o cache do aparelho não tem tudo. Uma leitura que falha volta com o motivo e a coleção, e nada sai incompleto.
import { exigirExistente, falha, resultadoDe, sucesso, type Result } from '@plataforma/dominio/erros';
import { empresaDoDocumento } from '@plataforma/infra/empresaGravada';
import type { FonteDeDados } from '@plataforma/infra/fonteDeDados';
import type { Leitor } from '@plataforma/infra/leitura';
import type { ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';

import type { RepositorioDaEmpresa } from '../aplicacao/empresa';
import { chaveDaColecao, type DeclaracaoDeColecao } from '../aplicacao/empresaRegras';
import {
  chaveDasVersoes,
  colecoesParaExportar,
  gerarPlanilhasDoPacote,
  type ColecaoExportada,
  type DocumentoExportado,
  type EscopoDaExportacao,
  type PacoteDeExportacao,
} from '../dominio/exportacao';
import type { ChavesDaEmpresa } from './criadorDeEmpresaV2';

/** Quantas versões são lidas ao mesmo tempo. */
const VERSOES_POR_VEZ = 50;

async function documentosDe(leitor: Leitor, d: DeclaracaoDeColecao): Promise<readonly DocumentoExportado[]> {
  const chave = chaveDaColecao(d);
  if (!d.documento) return leitor.consultarColecao(chave, []);
  const dados = await leitor.lerDoServidor({ colecao: chave });
  return dados ? [{ id: d.documento, dados }] : [];
}

/** `Versoes/1` até a versão atual de cada documento (D-75), com o id `<id>/<versão>`. */
async function versoesDe(
  leitor: Leitor,
  d: DeclaracaoDeColecao,
  documentos: readonly DocumentoExportado[],
): Promise<readonly DocumentoExportado[]> {
  const colecao = chaveDaColecao(d);
  const alvos = documentos.flatMap(({ id, dados }) =>
    Array.from({ length: Number(dados['versao']) || 0 }, (_, i) => ({ id, versao: i + 1 })),
  );
  const lidas: DocumentoExportado[] = [];
  for (let i = 0; i < alvos.length; i += VERSOES_POR_VEZ) {
    const parte = alvos.slice(i, i + VERSOES_POR_VEZ).map(async ({ id, versao }) => {
      const dados = await leitor.lerDoServidor({ colecao, ...(d.documento ? {} : { id }), versao });
      return dados ? [{ id: `${id}/${versao}`, dados }] : [];
    });
    lidas.push(...(await Promise.all(parte)).flat());
  }
  return lidas;
}

export function criarExportacaoV2(
  ctx: Pick<ContextoDoRepositorioV2, 'leitor' | 'empresaId' | 'lojaId' | 'relogio'>,
  deps: {
    readonly fonteDeDados: FonteDeDados;
    readonly chaves: ChavesDaEmpresa;
    readonly declaracoes: readonly DeclaracaoDeColecao[];
  },
): Pick<RepositorioDaEmpresa, 'exportarJson' | 'exportarPlanilhas'> {
  const { chaves, declaracoes } = deps;

  /** Os documentos declarados um a um (`Uso/atual`, D-73) saem na declaração deles, e não de novo na lista. */
  const semOsDeclarados = (d: DeclaracaoDeColecao, documentos: readonly DocumentoExportado[]) =>
    d.documento
      ? documentos
      : documentos.filter(
          ({ id }) => !declaracoes.some((o) => o.escopo === d.escopo && o.nome === d.nome && o.documento === id),
        );

  /** Lê, uma a uma, as coleções dadas; a que falha volta com a coleção e a loja no erro. */
  async function lerColecoes(
    leitor: Leitor,
    colecoes: readonly DeclaracaoDeColecao[],
    lojaId: string | null,
  ): Promise<Result<readonly ColecaoExportada[]>> {
    const saida: ColecaoExportada[] = [];
    for (const d of colecoes) {
      const chave = chaveDaColecao(d);
      const lida = await resultadoDe(
        (async () => {
          const documentos = semOsDeclarados(d, await documentosDe(leitor, d));
          return { documentos, versoes: d.versionada ? await versoesDe(leitor, d, documentos) : null };
        })(),
      );
      if (!lida.ok) return falha({ ...lida.erro, detalhes: { ...lida.erro.detalhes, colecao: chave, lojaId } });
      const { documentos, versoes } = lida.valor;
      saida.push({ chave, lojaId, documentos });
      if (versoes) saida.push({ chave: chaveDasVersoes(chave), lojaId, documentos: versoes });
    }
    return sucesso(saida);
  }

  /** Um documento só, com a coleção no erro. */
  async function lerUm(chave: string, id: string, lojaId: string | null): Promise<Result<ColecaoExportada>> {
    const lido = exigirExistente(await resultadoDe(ctx.leitor.lerDoServidor({ colecao: chave, id })));
    if (!lido.ok) return falha({ ...lido.erro, detalhes: { ...lido.erro.detalhes, colecao: chave, lojaId } });
    return sucesso({ chave, lojaId, documentos: [{ id, dados: lido.valor }] });
  }

  async function exportarJson(escopo: EscopoDaExportacao): Promise<Result<PacoteDeExportacao>> {
    const alvo = colecoesParaExportar(declaracoes, escopo);
    const daLoja = alvo.filter((d) => d.escopo === 'loja');
    const raiz = await (escopo === 'empresa'
      ? lerUm(chaves.empresas, ctx.empresaId, null)
      : lerUm(chaves.lojas, ctx.lojaId, ctx.lojaId));
    if (!raiz.ok) return raiz;
    const colecoes: ColecaoExportada[] = [raiz.valor];

    let lojaIds: readonly string[] = [ctx.lojaId];
    if (escopo === 'empresa') {
      const daEmpresa = await lerColecoes(
        ctx.leitor,
        alvo.filter((d) => d.escopo === 'empresa'),
        null,
      );
      if (!daEmpresa.ok) return daEmpresa;
      colecoes.push(...daEmpresa.valor);
      // As lojas que existem e as que a empresa cita: nenhuma fica de fora por uma cópia desatualizada.
      const lojas = daEmpresa.valor.find((c) => c.chave === chaves.lojas)?.documentos ?? [];
      const empresa = raiz.valor.documentos[0]?.dados ?? {};
      const citadas = Object.keys(empresaDoDocumento(ctx.empresaId, empresa).situacaoLojas);
      lojaIds = [...new Set([...lojas.map((l) => l.id), ...citadas])].sort();
    }
    for (const lojaId of lojaIds) {
      const leitor =
        lojaId === ctx.lojaId ? ctx.leitor : deps.fonteDeDados.abrirSessao({ empresaId: ctx.empresaId, lojaId }).leitor;
      const lida = await lerColecoes(leitor, daLoja, lojaId);
      if (!lida.ok) return lida;
      colecoes.push(...lida.valor);
    }
    return sucesso({
      versao: 1,
      exportadoEm: ctx.relogio.agora().toISOString(),
      escopo,
      empresaId: ctx.empresaId,
      lojaId: escopo === 'loja' ? ctx.lojaId : null,
      colecoes,
    });
  }

  return {
    exportarJson,
    async exportarPlanilhas(escopo) {
      const pacote = await exportarJson(escopo);
      return pacote.ok ? sucesso(gerarPlanilhasDoPacote(pacote.valor)) : pacote;
    },
  };
}
