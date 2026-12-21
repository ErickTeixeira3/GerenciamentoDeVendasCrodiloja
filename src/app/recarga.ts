// Carga sob demanda com uma recarga (F4-T04): depois de um deploy, os arquivos da versão anterior saem do Hosting, e
// uma aba aberta com a versão antiga falha ao carregar uma parte do app. Recarregar uma vez traz o `index.html` novo.
// Uma vez por versão: se a parte falhar de novo na mesma versão, ou sem rede (recarregar deixaria o app sem tela), o
// erro segue para o `ErrorBoundary`. A recarga vale só para a carga que a pessoa pediu (abrir uma tela): o
// pré-carregamento em segundo plano nunca recarrega a página, que pode estar no meio de uma venda (F11-T08, AF-11).
import { VERSAO_GRAVADA } from '@plataforma/config/versao';

/** Guarda, na aba, a versão do app que já recarregou por uma carga que falhou. */
export const CHAVE_DA_RECARGA = 'crodiloja_recarga_por_carga';

export interface AmbienteDaRecarga {
  readonly versao: string;
  aba(): Pick<Storage, 'getItem' | 'setItem'>;
  online(): boolean;
  recarregar(): void;
}

const NAVEGADOR: AmbienteDaRecarga = {
  versao: VERSAO_GRAVADA,
  aba: () => sessionStorage,
  online: () => navigator.onLine,
  recarregar: () => location.reload(),
};

/** A mesma carga, que recarrega a página uma vez por versão quando falha com rede. */
export function comRecarga<T>(carregar: () => Promise<T>, ambiente: AmbienteDaRecarga = NAVEGADOR): () => Promise<T> {
  return () =>
    carregar().catch((erro: unknown) => {
      const aba = ambiente.aba();
      if (!ambiente.online() || aba.getItem(CHAVE_DA_RECARGA) === ambiente.versao) throw erro;
      aba.setItem(CHAVE_DA_RECARGA, ambiente.versao);
      ambiente.recarregar();
      // A página vai recarregar: a carga não termina.
      return new Promise<T>(() => undefined);
    });
}

/** Uma parte do app carregada sob demanda: `abrir` (a tela que a pessoa abre) e `precarregar` (em segundo plano). */
export interface CargaSobDemanda<T> {
  /** Com a recarga (`comRecarga`): o arquivo que sumiu depois de um deploy traz o `index.html` novo. */
  readonly abrir: () => Promise<T>;
  /** Sem a recarga, e sem erro: se falhar, a parte é baixada de novo quando for aberta (AF-11). */
  readonly precarregar: () => void;
}

export function cargaSobDemanda<T>(carregar: () => Promise<T>, ambiente?: AmbienteDaRecarga): CargaSobDemanda<T> {
  return {
    abrir: comRecarga(carregar, ambiente),
    precarregar: () => void carregar().catch(() => undefined),
  };
}
