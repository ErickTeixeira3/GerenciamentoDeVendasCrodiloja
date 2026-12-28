// Regras de aplicação de empresa, lojas e assinatura (F8-T09, F8-T12; D-56, D-59, D-67, D-74).
import { resolverPermissoes } from '@plataforma/acesso/acesso';
import { FORMATO_DOS_DADOS } from '@plataforma/dominio/formatoDosDados';
import {
  PLANO_INTERNO,
  resolverAssinatura,
  type Limites,
  type PlanoDef,
  type Recursos,
} from '@plataforma/assinatura/assinatura';
import { chaveDaColecao, type DeclaracaoDeColecao } from '@plataforma/registros/colecoes';
import {
  documentosIniciais,
  type ContextoDeInicializacao,
  type DocumentoInicial,
  type EscopoDeInicializacao,
  type Inicializador,
} from '@plataforma/registros/inicializadores';
import type { Registro } from '@plataforma/registros/registro';

export {
  chaveDaColecao,
  documentosIniciais,
  PLANO_INTERNO,
  resolverPermissoes,
  type ContextoDeInicializacao,
  type DeclaracaoDeColecao,
  type DocumentoInicial,
  type EscopoDeInicializacao,
  type Inicializador,
  type Limites,
  type PlanoDef,
  type Recursos,
  type Registro,
};

export type SituacaoDaEmpresaValor = 'ativa' | 'em_teste' | 'suspensa' | 'encerrada';
export type SituacaoDaLojaValor = 'ativa' | 'encerrada';

export interface AssinaturaDaEmpresa {
  readonly planoId: string;
  readonly planoVersao: number;
  readonly limites: Limites;
  readonly recursos: Recursos;
  readonly testeAte: Date | null;
  readonly desde: Date;
}

export interface EmpresaResumo {
  readonly id: string;
  readonly nome: string;
  readonly documento: string | null;
  readonly situacao: SituacaoDaEmpresaValor | string;
  readonly titularUid: string;
  readonly situacaoLojas: Readonly<Record<string, SituacaoDaLojaValor | string>>;
  readonly assinatura: AssinaturaDaEmpresa;
  readonly versao: number;
}

export interface LojaResumo {
  readonly id: string;
  readonly nome: string;
  readonly situacao: SituacaoDaLojaValor | string;
  readonly fusoHorario: string;
  readonly versao: number;
}

export interface UsoDaEmpresa {
  readonly lojas: number;
  readonly produtos: number;
  readonly depositos: number;
  readonly membros: number;
  readonly fotos: number;
  readonly vendasMes: number;
  readonly mesReferencia: string;
}

export interface EntradaDeNovaEmpresa {
  readonly empresaId: string;
  readonly nome: string;
  readonly documento?: string | null;
  readonly situacao?: 'ativa' | 'em_teste';
  readonly titularUid: string;
  readonly titularNome: string;
  readonly lojaId?: string;
  readonly nomeDaLoja: string;
  readonly fusoHorario?: string;
}

export interface EntradaDeNovaLoja {
  readonly lojaId?: string;
  readonly nome: string;
  readonly fusoHorario?: string;
}

export const FUSO_BRASIL_PADRAO = 'America/Sao_Paulo';
export const DIAS_ALERTA_VALIDADE_PADRAO = 30;

export function montarDadosNovaEmpresa(
  entrada: EntradaDeNovaEmpresa,
  planoId: string,
  plano: PlanoDef,
  planoVersao: number,
  agora: Date,
) {
  const lojaId = entrada.lojaId?.trim() || 'principal';
  const assinaturaResolvida = resolverAssinatura(planoId, planoVersao, plano, agora);
  const situacao: SituacaoDaEmpresaValor = entrada.situacao ?? (plano.testeDias > 0 ? 'em_teste' : 'ativa');
  return {
    lojaId,
    dados: {
      nome: entrada.nome.trim().slice(0, 120),
      documento: entrada.documento?.trim() ? entrada.documento.trim().slice(0, 20) : null,
      situacao,
      assinatura: {
        planoId: assinaturaResolvida.planoId,
        planoVersao: assinaturaResolvida.planoVersao,
        limites: { ...assinaturaResolvida.limites },
        recursos: { ...assinaturaResolvida.recursos },
        testeAte: situacao === 'em_teste' ? assinaturaResolvida.testeAte : null,
        desde: assinaturaResolvida.desde,
      },
      titularUid: entrada.titularUid.trim(),
      situacaoLojas: { [lojaId]: 'ativa' as const },
      formatoDosDados: FORMATO_DOS_DADOS,
    },
  };
}

export function montarDadosNovaLoja(entrada: EntradaDeNovaLoja) {
  return {
    nome: entrada.nome.trim().slice(0, 120),
    situacao: 'ativa' as const,
    localizacao: {
      pais: 'BR',
      moeda: 'BRL',
      idioma: 'pt-BR',
      fusoHorario: entrada.fusoHorario?.trim() || FUSO_BRASIL_PADRAO,
    },
    marca: { logo: null, tema: 'padrao' },
  };
}

export function montarUsoInicial() {
  return { lojas: 0, produtos: 0, depositos: 0, membros: 0, fotos: 0 };
}

export function podeEncerrarLoja(situacaoLojas: Readonly<Record<string, string>>, lojaId: string): boolean {
  if (situacaoLojas[lojaId] !== 'ativa') return false;
  return Object.entries(situacaoLojas).filter(([, s]) => s === 'ativa').length > 1;
}

export function aplicarPlanoNaAssinatura(
  planoId: string,
  plano: PlanoDef,
  planoVersao: number,
  agora: Date,
  testeAteAtual: Date | null,
) {
  const resolvida = resolverAssinatura(planoId, planoVersao, plano, agora);
  return {
    planoId: resolvida.planoId,
    planoVersao: resolvida.planoVersao,
    limites: { ...resolvida.limites },
    recursos: { ...resolvida.recursos },
    testeAte: plano.testeDias > 0 ? (testeAteAtual ?? resolvida.testeAte) : null,
    desde: agora,
  };
}
