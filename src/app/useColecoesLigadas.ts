// Um listener por coleção enquanto a sessão está aberta (F4-T01.c; antes em `App.tsx`, movido para o gate na
// F4-T06.a). M8 (F1-T08): um erro de listener vira um aviso fixo na tela, um por tipo de erro na sessão.
import { useEffect } from 'react';

import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import type { ComposicaoDaSessao } from './composicao';

export function useColecoesLigadas(sessao: ComposicaoDaSessao | null): void {
  useEffect(() => {
    if (!sessao) return;
    const errosAvisados = new Set<string>();
    const desligar = sessao.ligarColecoes((nome, error) => {
      const codigo = (error as { code?: string } | null)?.code || 'erro-desconhecido';
      if (errosAvisados.has(codigo)) return;
      errosAvisados.add(codigo);
      toast.error(t('shell.sincronia.falha', { colecao: nome, codigo }), 0);
    });
    return () => {
      desligar();
    };
  }, [sessao]);
}
