// `audit:invariantes` (F6-T04; plano §5.3; DoD-02 e DoD-03): as invariantes de uma empresa num instantâneo (backup
// local ou emulador, D-78). Erros quebram uma invariante; avisos são as referências órfãs (item 9), que o relatório
// mostra sem reprovar. Os itens 1 a 3 ficam em `invariantesDeVenda.ts`; as referências fora das vendas, em
// `referencias.ts`.
import { resolverPermissoes, type PapelDaEmpresa, type PapelDaLoja } from '@plataforma/acesso/acesso';
import { caminhoDaVersao, caminhosDaEmpresa, classificarCaminho } from '../../modelo/caminhosV2';
import { TODOS_OS_ESQUEMAS } from '../../modelo/manifestos';
import { mesmoDocumento, type Documento } from '../../migrations/lib/valores';
import { calcularResumos, calcularUsoAtual, calcularUsoDosMeses, lojasDaEmpresa, resumoComparavel } from './contadores';
import { filhos, type Instantaneo } from './instantaneo';
import {
  conferirDepositoExcluido,
  conferirEstoques,
  conferirOrigemDaLoja,
  conferirReferenciasDaVenda,
  conferirVenda,
  type Achados,
  type ColecoesDaEmpresa,
} from './invariantesDeVenda';
import { conferirDoProduto, conferirMovimento, conferirPrecosDaRegra, conferirPromocao } from './referencias';
import { LIMITE_DO_DOCUMENTO, tamanhoNoFirestore } from './tamanho';

export interface ResultadoDasInvariantes extends Achados {
  /** Quantos itens cada invariante conferiu. */
  readonly conferidos: Record<string, number>;
}

/** Os campos de controle de um contador, fora da comparação com o recálculo. */
const CONTROLE_DO_CONTADOR = new Set(['atualizadoEm', 'ultimaOperacao', 'schemaVersao']);
const semControle = (d: Documento | undefined): Documento =>
  Object.fromEntries(Object.entries(d ?? {}).filter(([k]) => !CONTROLE_DO_CONTADOR.has(k)));
const ativo = (d: Documento): boolean => d['excluido'] !== true;
const ids = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

export function auditarInvariantes(instantaneo: Instantaneo, empresaId: string): ResultadoDasInvariantes {
  const a: ResultadoDasInvariantes = { erros: [], avisos: [], conferidos: {} };
  const contar = (item: string, quantos = 1) => (a.conferidos[item] = (a.conferidos[item] ?? 0) + quantos);
  const { v2 } = caminhosDaEmpresa(empresaId, 'x');
  const caminhoDaEmpresa = v2.documento('global/Empresas', empresaId);
  const empresa = instantaneo.get(caminhoDaEmpresa);
  if (!empresa) {
    a.erros.push(`${caminhoDaEmpresa}: a empresa não existe.`);
    return a;
  }
  const lojas = lojasDaEmpresa(instantaneo, empresaId);
  const lojaIds = new Set(lojas.map((l) => l.id));
  const mapa = (chave: string) => new Map(filhos(instantaneo, v2.colecao(chave)).map((d) => [d.id, d.dados]));
  const c: ColecoesDaEmpresa = {
    lojas: lojaIds,
    depositos: mapa('empresa/Depositos'),
    produtos: mapa('empresa/Produtos'),
    categorias: mapa('empresa/Categorias'),
    colecoes: mapa('empresa/Colecoes'),
    origensPorLoja: new Map(
      lojas.map((l) => [
        l.id,
        new Set(filhos(instantaneo, caminhosDaEmpresa(empresaId, l.id).v2.colecao('loja/Origens')).map((o) => o.id)),
      ]),
    ),
  };
  const lojasCitadas = (caminho: string, citadas: readonly string[]) => {
    contar('1. lojas citadas');
    const fora = citadas.filter((l) => !lojaIds.has(l));
    if (fora.length) a.erros.push(`${caminho}: cita loja(s) fora da empresa: ${fora.join(', ')} (isolamento).`);
  };

  // 1. Isolamento: lojas citadas por depósitos, produtos, promoções e membros.
  for (const [id, d] of c.depositos) lojasCitadas(`${v2.colecao('empresa/Depositos')}/${id}`, ids(d['lojaIds']));
  for (const [id, p] of c.produtos) {
    lojasCitadas(`${v2.colecao('empresa/Produtos')}/${id}`, ids(p['disponivelEm']));
    // 6. Todo produto tem pelo menos uma variante (D-51).
    contar('6. produtos com variante');
    if (!ids((p['variantes'] as Documento[] | undefined)?.map((v) => v['id'])).length)
      a.erros.push(`${v2.colecao('empresa/Produtos')}/${id}: produto sem variante.`);
    for (const [campo, chave] of [
      ['categoriaId', 'empresa/Categorias'],
      ['colecaoId', 'empresa/Colecoes'],
    ] as const) {
      const ref = p[campo];
      if (typeof ref === 'string' && !instantaneo.has(v2.documento(chave, ref)))
        a.avisos.push(`${v2.colecao('empresa/Produtos')}/${id}: ${campo} ${ref} órfão.`);
    }
  }
  for (const p of filhos(instantaneo, v2.colecao('empresa/Promocoes'))) {
    lojasCitadas(p.caminho, ids((p.dados['escopo'] as Documento | undefined)?.['lojaIds']));
    contar('9. promoções');
    conferirPromocao(p.caminho, p.dados, c, a);
  }
  for (const m of filhos(instantaneo, v2.colecao('empresa/MovimentosEstoque'))) {
    lojasCitadas(m.caminho, [String(m.dados['lojaId'])]);
    contar('9. movimentos');
    conferirMovimento(m.caminho, m.dados, c, a);
  }
  for (const chave of ['empresa/ProdutosCustos', 'empresa/FotosProdutos']) {
    for (const d of filhos(instantaneo, v2.colecao(chave))) {
      contar('9. custos e fotos');
      conferirDoProduto(d.caminho, d.id, d.dados, c, a);
    }
  }
  const membros = filhos(instantaneo, v2.colecao('empresa/Membros'));
  for (const m of membros) lojasCitadas(m.caminho, Object.keys((m.dados['lojas'] as Documento | undefined) ?? {}));

  // 2. Estoque.
  contar('2. depósitos', conferirEstoques(instantaneo, empresaId, v2.colecao('empresa/Estoques'), a));
  for (const [id, d] of c.depositos) {
    if (ativo(d)) continue;
    contar('2. depósitos excluídos');
    conferirDepositoExcluido(instantaneo, v2.documento('empresa/Estoques', id), a);
  }

  for (const loja of lojas) {
    const daLoja = caminhosDaEmpresa(empresaId, loja.id).v2;
    // 1 e 3. Vendas: as contas e as referências da loja.
    for (const v of filhos(instantaneo, daLoja.colecao('loja/Vendas'))) {
      contar('3. vendas');
      conferirVenda(v.caminho, v.dados, a);
      conferirReferenciasDaVenda(v.caminho, v.dados, loja.id, c, a);
    }
    // 4. Uma regra por origem: o id é o da origem, da mesma loja.
    for (const r of filhos(instantaneo, daLoja.colecao('loja/RegrasPreco'))) {
      contar('4. regras');
      conferirOrigemDaLoja(r.caminho, r.id, loja.id, c, a);
      conferirPrecosDaRegra(r.caminho, r.dados, c, a);
    }
    for (const e of filhos(instantaneo, daLoja.colecao('loja/Edicoes')))
      conferirOrigemDaLoja(e.caminho, e.dados['origemId'], loja.id, c, a);
    for (const o of filhos(instantaneo, daLoja.colecao('loja/Origens'))) {
      const dep = o.dados['depositoId'];
      if (typeof dep === 'string' && !c.depositos.has(dep)) a.avisos.push(`${o.caminho}: depósito ${dep} órfão.`);
    }
    // 5. depositoPadraoId: um depósito não excluído que a loja usa.
    const caminhoDaConfig = daLoja.documento('loja/Configuracoes/estoque');
    const padrao = instantaneo.get(caminhoDaConfig)?.['depositoPadraoId'];
    contar('5. depósito padrão');
    const daLojaEAtivo = (d: Documento | undefined) => !!d && ativo(d) && ids(d['lojaIds']).includes(loja.id);
    // A loja nova começa sem depósito, com o padrão vazio (inicializador do estoque): é aviso até o primeiro.
    if (padrao === null && ![...c.depositos.values()].some(daLojaEAtivo))
      a.avisos.push(`${caminhoDaConfig}: a loja ainda não tem depósito.`);
    else if (!daLojaEAtivo(typeof padrao === 'string' ? c.depositos.get(padrao) : undefined))
      a.erros.push(`${caminhoDaConfig}: depositoPadraoId não aponta para um depósito ativo da loja.`);
    // 7. Resumos do dia, no fuso da loja.
    const resumos = calcularResumos(instantaneo, empresaId, loja);
    const gravados = filhos(instantaneo, daLoja.colecao('loja/Resumos'));
    for (const g of gravados) if (!resumos.has(g.id)) a.erros.push(`${g.caminho}: resumo de um dia sem vendas.`);
    for (const [dia, calc] of resumos) {
      contar('7. resumos');
      const caminho = daLoja.documento('loja/Resumos', dia);
      // Mapa ausente vale vazio e fatia zerada vale ausente (o contribuidor do lote, F6-T10.b).
      if (!mesmoDocumento(resumoComparavel(semControle(instantaneo.get(caminho))), resumoComparavel(calc)))
        a.erros.push(`${caminho}: ≠ soma das vendas do dia.`);
    }
    // 6. Toda loja ativa tem quem a administre.
    if (loja.situacao === 'ativa') {
      contar('6. lojas administradas');
      const administra = membros.some(
        (m) =>
          m.dados['ativo'] === true &&
          ativo(m.dados) &&
          (['titular', 'gerente'].includes(String(m.dados['papelEmpresa'])) ||
            (m.dados['lojas'] as Documento | undefined)?.[loja.id] === 'gerente'),
      );
      if (!administra) a.erros.push(`${daLoja.documento('empresa/Lojas', loja.id)}: loja ativa sem gerente.`);
    }
  }

  // 6. Equipe: um titular ativo, contas existentes; 7. permissões dos papéis.
  const titulares = membros.filter((m) => m.dados['papelEmpresa'] === 'titular' && m.dados['ativo'] === true);
  if (empresa['situacao'] === 'ativa') {
    contar('6. titular');
    if (titulares.length !== 1) a.erros.push(`${caminhoDaEmpresa}: ${titulares.length} titular(es) ativo(s).`);
    else if (titulares[0]?.id !== empresa['titularUid'])
      a.erros.push(`${caminhoDaEmpresa}: titularUid diferente do membro titular.`);
  }
  for (const m of membros) {
    contar('6. membros');
    if (!instantaneo.has(v2.documento('global/Usuarios', m.id)))
      a.erros.push(`${m.caminho}: o membro não tem conta (Usuarios/${m.id}).`);
    const esperadas = resolverPermissoes(
      (m.dados['papelEmpresa'] as PapelDaEmpresa | null) ?? null,
      (m.dados['lojas'] as Record<string, PapelDaLoja> | undefined) ?? {},
    );
    if (!mesmoDocumento(m.dados['permissoes'], esperadas))
      a.erros.push(`${m.caminho}: permissoes não correspondem aos papéis (D-71).`);
  }

  // 7. Uso e situação das lojas.
  contar('7. uso');
  const caminhoDoUso = v2.documento('empresa/Uso/atual');
  if (!mesmoDocumento(semControle(instantaneo.get(caminhoDoUso)), calcularUsoAtual(instantaneo, empresaId)))
    a.erros.push(`${caminhoDoUso}: ≠ contagem dos itens ativos.`);
  const meses = calcularUsoDosMeses(instantaneo, empresaId);
  for (const g of filhos(instantaneo, v2.colecao('empresa/Uso')))
    if (!meses.has(g.id) && Number(g.dados['vendas'] ?? 0) !== 0)
      a.erros.push(`${g.caminho}: vendas de um mês sem vendas.`);
  for (const [mes, vendas] of meses) {
    contar('7. uso dos meses');
    const caminho = v2.documento('empresa/Uso', mes);
    if (instantaneo.get(caminho)?.['vendas'] !== vendas) a.erros.push(`${caminho}: vendas ≠ ${vendas}.`);
  }
  const situacao = Object.fromEntries(lojas.map((l) => [l.id, l.situacao]));
  contar('7. situação das lojas');
  if (!mesmoDocumento(empresa['situacaoLojas'], situacao))
    a.erros.push(`${caminhoDaEmpresa}: situacaoLojas ≠ situação de cada loja.`);

  // 8. Toda versão de uma entidade versionada tem o documento em Versoes; 10. tamanho.
  const prefixo = `${caminhoDaEmpresa}/`;
  for (const [caminho, dados] of instantaneo) {
    if (caminho !== caminhoDaEmpresa && !caminho.startsWith(prefixo)) continue;
    const classe = classificarCaminho(caminho);
    contar('10. tamanho');
    const bytes = tamanhoNoFirestore(caminho, dados);
    if (bytes > LIMITE_DO_DOCUMENTO) a.erros.push(`${caminho}: ${bytes} bytes, acima de ${LIMITE_DO_DOCUMENTO}.`);
    if (!classe || classe.versao !== null || !TODOS_OS_ESQUEMAS[classe.chave]?.esquemaDaVersao) continue;
    contar('8. entidades versionadas');
    const versao = typeof dados['versao'] === 'number' ? dados['versao'] : 0;
    for (let n = 1; n <= versao; n++)
      if (!instantaneo.has(caminhoDaVersao(caminho, n))) a.erros.push(`${caminho}: falta Versoes/${n}.`);
  }
  return a;
}
