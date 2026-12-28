// Registros do domínio montados na raiz de composição (F14-T02.b; AF-29; D-63, D-73; plano §4.8). Cada módulo dá só
// a fábrica com as próprias entradas (`criar…V1`); o `app/` cria os registros uma vez, abre-os às extensões (os
// módulos acima do dono e o teste de extensibilidade, D-73), confere os contratos e os congela. O domínio os recebe
// por parâmetro: nenhum módulo guarda um registro congelado próprio, que deixaria de fora o que uma extensão registrou.
import { criarTiposDeProdutoV1, type TipoDeProduto } from '@modulos/catalogo/publico/dominio';
import {
  criarPoliticasDeLoteV1,
  criarTiposDeMovimentoV1,
  type PoliticaDeSaidaDeLote,
  type TipoDeMovimento,
} from '@modulos/estoque/publico/dominio';
import { criarFormasV1, type FormaDePagamento } from '@modulos/pagamentos/publico/dominio';
import { criarElosDePrecoV1, type EloDePreco } from '@modulos/precificacao/publico/dominio';
import { criarEstrategiasV1, type EstrategiaDePromocao } from '@modulos/promocoes/publico/dominio';
import {
  conferirContratoDeRelatorios,
  criarRegistroDeRelatorios,
  type DefinicaoDeRelatorio,
} from '@modulos/relatorios/publico/dominio';
import {
  criarCanaisV1,
  criarMotoresV2,
  criarStatusDaVendaV1,
  type CanalDeVenda,
  type MotorDeCheckout,
  type StatusDaVenda,
} from '@modulos/vendas/publico/dominio';
import type { AcaoDef } from '@plataforma/acesso/acesso';
import type { Registro } from '@plataforma/registros/registro';

/**
 * Os registros do domínio (plano §4.8, tabela dos pontos de extensão), um por ponto, com o nome do que guardam. As
 * etapas da cascata ficam fora: cada motor do checkout tem a composição congelada (D-73), e uma etapa nova entra num
 * motor novo.
 */
export interface RegistrosDoDominio {
  readonly tiposDeProduto: Registro<TipoDeProduto>;
  readonly politicasDeLote: Registro<PoliticaDeSaidaDeLote>;
  readonly tiposDeMovimento: Registro<TipoDeMovimento>;
  readonly formasDePagamento: Registro<FormaDePagamento>;
  readonly elosDePreco: Registro<EloDePreco>;
  readonly estrategiasDePromocao: Registro<EstrategiaDePromocao>;
  readonly motoresDeCheckout: Registro<MotorDeCheckout>;
  readonly statusDaVenda: Registro<StatusDaVenda>;
  readonly canaisDeVenda: Registro<CanalDeVenda>;
  readonly relatorios: Registro<DefinicaoDeRelatorio>;
}

/** Os registros abertos, com as entradas dos módulos donos; a extensão registra nos mesmos objetos antes de congelar. */
export function criarRegistrosDoDominio(): RegistrosDoDominio {
  return {
    tiposDeProduto: criarTiposDeProdutoV1(),
    politicasDeLote: criarPoliticasDeLoteV1(),
    tiposDeMovimento: criarTiposDeMovimentoV1(),
    formasDePagamento: criarFormasV1(),
    elosDePreco: criarElosDePrecoV1(),
    estrategiasDePromocao: criarEstrategiasV1(),
    motoresDeCheckout: criarMotoresV2(),
    statusDaVenda: criarStatusDaVendaV1(),
    canaisDeVenda: criarCanaisV1(),
    relatorios: criarRegistroDeRelatorios(),
  };
}

/**
 * Confere e congela os registros. Erro na montagem: relatório fora do contrato, ou relatório ou tipo de movimento com
 * uma ação que não foi declarada (a tela pergunta "pode?" por ela, D-47).
 */
export function congelarRegistrosDoDominio(
  registros: RegistrosDoDominio,
  acoes: Registro<AcaoDef>,
): RegistrosDoDominio {
  const problemas = [
    ...conferirContratoDeRelatorios(registros.relatorios),
    ...registros.relatorios
      .entradas()
      .filter(([, r]) => !acoes.tem(r.permissao))
      .map(([id, r]) => `${id}: permissão "${r.permissao}" não é uma ação declarada`),
    ...registros.tiposDeMovimento
      .entradas()
      .filter(([, m]) => m.acao !== null && !acoes.tem(m.acao))
      .map(([id, m]) => `movimento ${id}: ação "${m.acao}" não declarada`),
  ];
  if (problemas.length > 0) throw new Error(`Registros do domínio com problema: ${problemas.join('; ')}`);
  for (const registro of Object.values(registros) as Registro<unknown>[]) registro.congelar();
  return registros;
}
