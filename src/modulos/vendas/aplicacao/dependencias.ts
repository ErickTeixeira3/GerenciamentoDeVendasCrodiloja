// O que os casos de uso de vendas recebem da raiz de composição (F3-T04; D-62, D-72): portas, nunca a infra.
import type { DocumentosV1 } from '@plataforma/aplicacao/documentosV1';
import type { ContadorDeUso, Relogio } from '@plataforma/aplicacao/portas';
import type { UnidadeDeTrabalho } from '@plataforma/aplicacao/unidadeDeTrabalho';
import type { EventoDeDominio } from '@plataforma/dominio/eventos';
import type { AssinanteDeEvento } from '@plataforma/eventos/registros';
import type { Registro } from '@plataforma/registros/registro';
import type { ContribuidorDoLoteDeVenda } from './contribuidores';

export interface DependenciasDeVendas {
  readonly unidadeDeTrabalho: UnidadeDeTrabalho;
  readonly vendas: DocumentosV1;
  /** Os produtos do catálogo, onde o estoque v1 fica (`estoque` e `estoquePorDeposito`). */
  readonly produtos: DocumentosV1;
  readonly contribuidores: Registro<ContribuidorDoLoteDeVenda>;
  readonly assinantes: Registro<AssinanteDeEvento>;
  /** A falha de um assinante não desfaz a venda; o app a mostra no console. */
  readonly aoFalharAssinante: (erro: unknown, assinante: string, evento: EventoDeDominio) => void;
  /** A versão do app, gravada na venda registrada (F3-T07). */
  readonly appVersao: string;
  /** Conta a venda no uso do mês (`vendasMes`, D-59), no mesmo lote; a venda nunca é bloqueada pelo limite. */
  readonly contadorDeUso: ContadorDeUso;
  readonly relogio: Relogio;
}
