// `--verify` das migrações (F6-T04; plano §6.2): depois de gravar, relê o destino e confere que cada documento gerado
// está lá, igual (ou editado depois, com `versao` maior), que passa no esquema Zod v2, que as contagens da raiz e da
// empresa batem (também recontadas no destino), que as vendas migradas são iguais, uma a uma, às da raiz e às do
// `checkout@1` (M012), e as invariantes do §5.3. Função pura sobre o instantâneo relido.
import { auditarEsquemas } from '../../audit/lib/esquemas';
import { filhos, type Instantaneo } from '../../audit/lib/instantaneo';
import { auditarInvariantes } from '../../audit/lib/invariantes';
import { conferirVendasMigradas, type DiferencaDeVenda } from './checkoutLegado';
import type { ResultadoDaMigracao } from './comuns';
import type { ContextoDaMigracao } from './contexto';
import type { DocGerado } from './plano';
import { mesmoDocumento, type Documento } from './valores';

export interface ResultadoDaVerificacao {
  readonly ok: boolean;
  readonly errosDeEsquema: readonly string[];
  /** Documentos gerados ausentes ou diferentes no destino. */
  readonly diferentes: readonly string[];
  readonly contagens: readonly { rotulo: string; raiz: number; empresa: number; noDestino: number | null }[];
  readonly vendas: { readonly conferidas: number; readonly diferencas: readonly DiferencaDeVenda[] } | null;
  readonly errosDeInvariantes: readonly string[];
  readonly avisosDeInvariantes: readonly string[];
}

const versaoDe = (d: Documento | undefined): number => (typeof d?.['versao'] === 'number' ? d['versao'] : 0);

export function verificarMigracoes(p: {
  readonly ctx: ContextoDaMigracao;
  readonly resultados: readonly { readonly id: string; readonly resultado: ResultadoDaMigracao }[];
  readonly gerados: ReadonlyMap<string, DocGerado>;
  readonly depois: Instantaneo;
}): ResultadoDaVerificacao {
  const { ctx, depois } = p;
  const { empresaId } = ctx.empresa;
  const diferentes: string[] = [];
  for (const [caminho, g] of p.gerados) {
    const atual = depois.get(caminho);
    if (!atual) diferentes.push(`${caminho}: ausente`);
    else if (!mesmoDocumento(atual, g.dados) && versaoDe(atual) <= versaoDe(g.dados))
      diferentes.push(`${caminho}: diferente`);
  }
  const contagens = p.resultados.flatMap(({ resultado }) =>
    (resultado.contagens ?? []).map((c) => ({
      rotulo: c.rotulo,
      raiz: c.raiz,
      empresa: c.empresa,
      noDestino: c.colecao ? filhos(depois, c.colecao).length : null,
    })),
  );
  const vendas = p.resultados.some((r) => r.id === 'M012')
    ? conferirVendasMigradas(ctx, new Map(filhos(depois, ctx.v2.colecao('loja/Vendas')).map((v) => [v.id, v.dados])))
    : null;
  const esquema = auditarEsquemas(depois, empresaId);
  const invariantes = auditarInvariantes(depois, empresaId);
  const contagensOk = contagens.every(
    (c) => c.raiz === c.empresa && (c.noDestino === null || c.noDestino === c.empresa),
  );
  return {
    ok:
      !esquema.erros.length &&
      !diferentes.length &&
      contagensOk &&
      !(vendas?.diferencas.length ?? 0) &&
      !invariantes.erros.length,
    errosDeEsquema: esquema.erros,
    diferentes,
    contagens,
    vendas,
    errosDeInvariantes: invariantes.erros,
    avisosDeInvariantes: invariantes.avisos,
  };
}
