// Permissões por ação (F2-T11; D-47, D-57, D-71; plano §5.5; E-19 e E-24 preparados).
//
// O código pergunta "pode fazer esta ação?" (`pode`), nunca "qual é o papel?". Cada ação pertence a um grupo de
// permissão; os papéis são só predefinições de grupos, e o membro guarda os grupos resolvidos (`permissoes`), que as
// regras do Firestore conferem sem leitura a mais. Um papel personalizado (E-19) é só outro conjunto de grupos.
// Desde a F4-T08.c, cada módulo declara as próprias ações no `modulo.dados.ts`, e o `app/modulos.ts` monta o registro
// (`montarAcoes`), que a sessão recebe; aqui ficam o mecanismo, os grupos e as ações da plataforma.
import { conferirContrato, criarRegistro, type Registro } from '@plataforma/registros/registro';

/** Onde o grupo vale: na empresa toda ou numa loja. O admin da plataforma vem da claim, fora dos grupos. */
export type Escopo = 'empresa' | 'loja';

export interface GrupoDePermissao {
  readonly escopo: Escopo;
  readonly descricao: string;
}

export interface AcaoDef {
  readonly grupo: string;
  /** Reservado (E-24): aplicado quando o Identity Platform for ligado. */
  readonly exigeSegundoFator?: boolean;
}

export function criarGruposV1(): Registro<GrupoDePermissao> {
  return criarRegistro<GrupoDePermissao>('acesso.grupos')
    .registrar('assinatura.ver', { escopo: 'empresa', descricao: 'Ver o plano e o uso da empresa' })
    .registrar('lojas.gerir', { escopo: 'empresa', descricao: 'Criar e encerrar lojas, dentro do limite' })
    .registrar('equipe.empresa', { escopo: 'empresa', descricao: 'Equipe: titular e gerentes da empresa' })
    .registrar('equipe.lojas', { escopo: 'empresa', descricao: 'Equipe: gerentes de loja e vendedores' })
    .registrar('catalogo.gerir', { escopo: 'empresa', descricao: 'Catálogo, promoções, depósitos e lotes' })
    .registrar('auditoria.empresa', { escopo: 'empresa', descricao: 'Auditoria e exportação da empresa' })
    .registrar('equipe.vendedores', { escopo: 'loja', descricao: 'Equipe: vendedores da loja' })
    .registrar('custo.ver', { escopo: 'loja', descricao: 'Ver custo e lucro' })
    .registrar('loja.configurar', {
      escopo: 'loja',
      descricao: 'Origens, edições, regras de preço, formas de pagamento, perfil e tema da loja',
    })
    .registrar('pdv.vender', { escopo: 'loja', descricao: 'Entrar, escolher a origem e vender no PDV' })
    .registrar('desconto.manual', { escopo: 'loja', descricao: 'Desconto manual e desligar descontos automáticos' })
    .registrar('vendas.ver', { escopo: 'loja', descricao: 'Ver o histórico de vendas' })
    .registrar('vendas.alterar', { escopo: 'loja', descricao: 'Editar ou cancelar qualquer venda da loja' })
    .registrar('estoque.movimentar', { escopo: 'loja', descricao: 'Ajustar, definir, repor e transferir estoque' })
    .registrar('auditoria.loja', { escopo: 'loja', descricao: 'Auditoria e exportação da loja' });
}

export const GRUPOS = criarGruposV1().congelar();

/** Ações declaradas por um dono (a plataforma ou um módulo, no `modulo.dados.ts`): id da ação → definição. */
export type DeclaracaoDeAcoes = Readonly<Record<string, AcaoDef>>;

/**
 * As ações da própria plataforma (matriz do §5.5; F4-T08.c): assinatura, lojas, equipe, auditoria, perfil, tema e
 * custo. As outras são declaradas pelos módulos donos e montadas em `app/modulos.ts` (D-62, D-72).
 */
export const ACOES_DA_PLATAFORMA: DeclaracaoDeAcoes = {
  'assinatura.ver': { grupo: 'assinatura.ver' },
  'loja.criar': { grupo: 'lojas.gerir' },
  'loja.encerrar': { grupo: 'lojas.gerir' },
  'equipe.gerirEmpresa': { grupo: 'equipe.empresa' },
  'equipe.gerirLojas': { grupo: 'equipe.lojas' },
  'equipe.gerirVendedores': { grupo: 'equipe.vendedores' },
  'custo.ver': { grupo: 'custo.ver' },
  'loja.perfil': { grupo: 'loja.configurar' },
  'loja.tema': { grupo: 'loja.configurar' },
  'auditoria.verEmpresa': { grupo: 'auditoria.empresa' },
  'auditoria.exportarEmpresa': { grupo: 'auditoria.empresa' },
  'auditoria.verLoja': { grupo: 'auditoria.loja' },
  'auditoria.exportarLoja': { grupo: 'auditoria.loja' },
};

/** Monta o registro das ações a partir das declarações; id repetido entre donos é erro na montagem. */
export function montarAcoes(...declaracoes: readonly DeclaracaoDeAcoes[]): Registro<AcaoDef> {
  const registro = criarRegistro<AcaoDef>('acesso.acoes');
  for (const declaracao of declaracoes)
    for (const [id, acao] of Object.entries(declaracao)) registro.registrar(id, acao);
  return registro;
}

const DA_LOJA = GRUPOS.entradas()
  .filter(([, g]) => g.escopo === 'loja')
  .map(([id]) => id);

/**
 * Papéis como predefinições de grupos (D-57, D-71). Os grupos de loja de um papel da empresa valem em todas as lojas
 * dela (o papel efetivo numa loja é o maior entre o da empresa e o da loja).
 */
export const PAPEIS_DA_EMPRESA: Readonly<Record<'titular' | 'gerente', readonly string[]>> = {
  titular: [
    'assinatura.ver',
    'lojas.gerir',
    'equipe.empresa',
    'equipe.lojas',
    'catalogo.gerir',
    'auditoria.empresa',
    ...DA_LOJA,
  ],
  gerente: ['assinatura.ver', 'equipe.lojas', 'catalogo.gerir', 'auditoria.empresa', ...DA_LOJA],
};

export const PAPEIS_DA_LOJA: Readonly<Record<'gerente' | 'vendedor', readonly string[]>> = {
  gerente: DA_LOJA,
  vendedor: ['pdv.vender', 'desconto.manual', 'vendas.ver', 'vendas.alterar', 'estoque.movimentar'],
};

export type PapelDaEmpresa = keyof typeof PAPEIS_DA_EMPRESA;
export type PapelDaLoja = keyof typeof PAPEIS_DA_LOJA;

/** Grupos resolvidos, como o membro guarda (`Membros/{uid}.permissoes`, plano §5.2). */
export interface Permissoes {
  /** Grupos na empresa toda; os de escopo loja aqui valem em todas as lojas. */
  readonly empresa: readonly string[];
  readonly lojas: Readonly<Record<string, readonly string[]>>;
}

export const SEM_PERMISSOES: Permissoes = { empresa: [], lojas: {} };

/** Grupos de um membro a partir dos papéis, para o caso de uso de equipe gravar (F6-T06). */
export function resolverPermissoes(
  papelEmpresa: PapelDaEmpresa | null,
  lojas: Readonly<Record<string, PapelDaLoja>>,
): Permissoes {
  const empresa = papelEmpresa ? [...PAPEIS_DA_EMPRESA[papelEmpresa]] : [];
  const porLoja: Record<string, string[]> = {};
  for (const [lojaId, papel] of Object.entries(lojas)) {
    porLoja[lojaId] = PAPEIS_DA_LOJA[papel].filter((g) => !empresa.includes(g));
  }
  return { empresa, lojas: porLoja };
}

/** Quem pergunta: o admin da plataforma (claim) ou um membro com os grupos resolvidos. */
export interface Ator {
  readonly admin: boolean;
  readonly permissoes: Permissoes;
}

/**
 * Pode fazer a ação? Ação de loja exige a loja (o grupo vale se estiver na empresa ou naquela loja); ação de empresa
 * só olha a empresa. Ação desconhecida é negada.
 */
export function pode(ator: Ator, acaoId: string, lojaId: string | undefined, acoes: Registro<AcaoDef>): boolean {
  if (ator.admin) return true;
  const acao = acoes.obter(acaoId);
  const grupo = acao ? GRUPOS.obter(acao.grupo) : undefined;
  if (!acao || !grupo) return false;
  if (ator.permissoes.empresa.includes(acao.grupo)) return true;
  return grupo.escopo === 'loja' && lojaId !== undefined && (ator.permissoes.lojas[lojaId] ?? []).includes(acao.grupo);
}

export const exigeSegundoFator = (acaoId: string, acoes: Registro<AcaoDef>): boolean =>
  acoes.obter(acaoId)?.exigeSegundoFator === true;

/** Contrato das ações: o grupo existe. Os módulos conferem as próprias ações com isto. */
export const conferirAcoes = (acoes: Registro<AcaoDef>): string[] =>
  conferirContrato(acoes, [(_, a) => (GRUPOS.tem(a.grupo) ? null : `grupo desconhecido (${a.grupo})`)]);
