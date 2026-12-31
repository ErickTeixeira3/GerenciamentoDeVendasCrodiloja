// Portas do módulo de empresa e lojas (F8-T09, F8-T10, F8-T12).
import type { PlanoDef } from '@plataforma/assinatura/assinatura';
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import type { Result } from '@plataforma/dominio/erros';

import type { EmpresaResumo, EntradaDeNovaEmpresa, EntradaDeNovaLoja, LojaResumo, UsoDaEmpresa } from './empresaRegras';
import type { ExportadorDePlanilha } from './planilhas';

export interface DadosDaEmpresaParaTela {
  readonly empresa: EmpresaResumo;
  readonly lojas: readonly LojaResumo[];
  /** `null` quando a conta não pode ler o uso: só quem vê o plano o lê (`assinatura.ver`, F14-T05). */
  readonly uso: UsoDaEmpresa | null;
}

/** O documento da empresa e o que se lê dele: a edição grava sobre o documento lido. */
export interface EmpresaLida {
  readonly documento: Dados;
  readonly empresa: EmpresaResumo;
}

export interface LojaLida {
  readonly documento: Dados;
  readonly loja: LojaResumo;
}

export interface RepositorioDaEmpresa extends ExportadorDePlanilha {
  carregar(): Promise<Result<DadosDaEmpresaParaTela>>;
  /** O id para uma loja nova; com ele, repetir `criarLoja` depois de uma falha termina a mesma loja (F11-T07.b). */
  novoIdDeLoja(): string;
  criarLoja(entrada: EntradaDeNovaLoja): Promise<Result<LojaResumo>>;
  encerrarLoja(lojaId: string): Promise<Result<void>>;
}

export interface CriadorDeEmpresa {
  /** Mesmo caso de uso para script, painel do admin e futuro cadastro sozinho (E-17). */
  criarEmpresa(
    entrada: EntradaDeNovaEmpresa,
    planoId: string,
    plano: PlanoDef,
    planoVersao: number,
  ): Promise<Result<{ empresaId: string; lojaId: string }>>;
}
