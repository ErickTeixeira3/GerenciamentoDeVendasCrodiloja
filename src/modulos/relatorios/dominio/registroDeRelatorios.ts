// Registro de relatórios (F9-T02, E-14; D-63, D-73; plano §4.8).
import { conferirContrato, criarRegistro, type ExigeRecurso, type Registro } from '@plataforma/registros/registro';

export interface DefinicaoDeRelatorio extends ExigeRecurso {
  readonly id: string;
  readonly titulo: string;
  readonly escopo: 'loja' | 'empresa';
  readonly permissao: string;
  readonly fonte: 'resumos' | 'vendas';
}

export const RELATORIOS_PADRAO: readonly DefinicaoDeRelatorio[] = [
  {
    id: 'relatorios.kpisPeriodo',
    titulo: 'Indicadores do período',
    escopo: 'loja',
    permissao: 'venda.verHistorico',
    fonte: 'resumos',
  },
  {
    id: 'relatorios.rankingCategoriasPdv',
    titulo: 'Ranking de categorias do PDV',
    escopo: 'loja',
    permissao: 'venda.registrar',
    fonte: 'resumos',
  },
];

export const REGRAS_DO_CONTRATO_DE_RELATORIO: readonly ((
  chave: string,
  entrada: DefinicaoDeRelatorio,
) => string | null)[] = [
  (chave, e) => (chave !== e.id ? `id "${e.id}" difere da chave` : null),
  (_chave, e) => (!e.titulo.trim() ? 'título vazio' : null),
  (_chave, e) => (!e.permissao.trim() ? 'permissão vazia' : null),
];

export function conferirContratoDeRelatorios(registro: Registro<DefinicaoDeRelatorio>): string[] {
  return conferirContrato(registro, REGRAS_DO_CONTRATO_DE_RELATORIO);
}

export function criarRegistroDeRelatorios(
  iniciais: readonly DefinicaoDeRelatorio[] = RELATORIOS_PADRAO,
): Registro<DefinicaoDeRelatorio> {
  const registro = criarRegistro<DefinicaoDeRelatorio>('relatorios');
  for (const r of iniciais) registro.registrar(r.id, r);
  return registro;
}
